import json
import logging
from typing import Literal, Dict, Any
from langchain.chat_models import init_chat_model
from langchain_core.messages import SystemMessage, ToolMessage, AIMessage
from langchain_core.runnables import RunnableConfig
from langgraph.graph import StateGraph, START, END
from langgraph.config import get_stream_writer

from aura.state import AuraState
from aura.agents.browser.tools import get_browser_tools, get_stream_port
from aura.agents.browser.prompts import BROWSER_AGENT_SYSTEM_PROMPT
from aura.config import settings

logger = logging.getLogger(__name__)

# Initialize the Gemini model
# Note: Using gemini-3.1-flash-lite per user preference.
model = init_chat_model(
    model="gemini-3.1-flash-lite",
    model_provider="google_genai",
    api_key=settings.google_api_key,
)

async def initialize_browser_node(state: AuraState, config: RunnableConfig) -> Dict[str, Any]:
    """Node to ensure browser streaming is enabled and the browser is open."""
    update = {}
    port = state.get("browser_ws_port")
    
    # 1. Enable streaming and get port if not set
    if not port:
        logger.info("Enabling browser stream...")
        port = await get_stream_port()
        if port:
            update["browser_ws_port"] = port
            writer = get_stream_writer()
            if writer:
                writer({
                    "type": "browser_stream_ready",
                    "ws_port": port
                })
                
    # 2. Load tools to check browser state / open if needed
    tools = await get_browser_tools()
    tools_map = {t.name: t for t in tools}
    
    # Check if browser is open (we can run get_url or just run open)
    # To be safe, if we don't have messages or just started, we can trigger open
    has_open_call = any(
        isinstance(msg, AIMessage) and any(tc["name"] == "agent_browser_open" for tc in msg.tool_calls)
        for msg in state.get("messages", [])
    )
    
    if not has_open_call and len(state.get("messages", [])) <= 1:
        # Launch browser to about:blank if no open call has occurred
        open_tool = tools_map.get("agent_browser_open")
        if open_tool:
            logger.info("Opening browser (about:blank)...")
            await open_tool.ainvoke({"url": "about:blank"})
            
    return update

async def call_model_node(state: AuraState, config: RunnableConfig) -> Dict[str, Any]:
    """Node to invoke the LLM with browser tools."""
    tools = await get_browser_tools()
    bound_model = model.bind_tools(tools)
    
    # Prepend the system prompt to the messages
    messages = [SystemMessage(content=BROWSER_AGENT_SYSTEM_PROMPT)] + list(state["messages"])
    
    response = await bound_model.ainvoke(messages, config)
    return {"messages": [response]}

async def call_tools_node(state: AuraState, config: RunnableConfig) -> Dict[str, Any]:
    """Custom node to execute browser tools and stream action logs."""
    last_message = state["messages"][-1]
    if not isinstance(last_message, AIMessage) or not last_message.tool_calls:
        return {}
        
    tools = await get_browser_tools()
    tools_map = {t.name: t for t in tools}
    
    tool_messages = []
    actions_logged = []
    
    writer = get_stream_writer()
    
    for tool_call in last_message.tool_calls:
        tool_name = tool_call["name"]
        tool_args = tool_call["args"]
        tool_id = tool_call["id"]
        
        # Emit a browser action started event
        action_desc = f"Running {tool_name.replace('agent_browser_', '')}"
        if "url" in tool_args:
            action_desc += f" -> {tool_args['url']}"
        elif "selector" in tool_args:
            action_desc += f" on {tool_args['selector']}"
            
        action_log_entry = {
            "action": tool_name,
            "args": tool_args,
            "description": action_desc,
            "status": "running"
        }
        
        if writer:
            writer({
                "type": "browser_action",
                "action": action_log_entry
            })
            
        tool = tools_map.get(tool_name)
        if not tool:
            result = f"Error: Tool {tool_name} not found."
        else:
            try:
                result = await tool.ainvoke(tool_args, config)
            except Exception as e:
                result = f"Error executing tool: {str(e)}"
                
        # Emit completed event
        action_log_entry["status"] = "completed"
        if writer:
            writer({
                "type": "browser_action",
                "action": action_log_entry
            })
            
        actions_logged.append(action_log_entry)
        
        # If the result is a dict/list, format it as string for the message
        if not isinstance(result, str):
            result = json.dumps(result)
            
        tool_messages.append(ToolMessage(content=result, tool_call_id=tool_id))
        
    return {
        "messages": tool_messages,
        "browser_action_log": actions_logged
    }

def should_continue(state: AuraState) -> Literal["call_tools", "__end__"]:
    """Conditional edge to decide next node."""
    last_message = state["messages"][-1]
    if isinstance(last_message, AIMessage) and last_message.tool_calls:
        return "call_tools"
    return "__end__"

# Define the StateGraph
workflow = StateGraph(AuraState)

# Add nodes
workflow.add_node("initialize", initialize_browser_node)
workflow.add_node("call_model", call_model_node)
workflow.add_node("call_tools", call_tools_node)

# Add edges
workflow.add_edge(START, "initialize")
workflow.add_edge("initialize", "call_model")
workflow.add_conditional_edges(
    "call_model",
    should_continue,
    {
        "call_tools": "call_tools",
        "__end__": END
    }
)
workflow.add_edge("call_tools", "call_model")

# Compile the subgraph
browser_agent_graph = workflow.compile()
