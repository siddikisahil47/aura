import logging
from typing import Literal, Dict, Any
from langchain.chat_models import init_chat_model
from langchain_core.messages import SystemMessage, AIMessage, HumanMessage
from langchain_core.runnables import RunnableConfig
from langgraph.graph import StateGraph, START, END

from aura.state import AuraState
from aura.agents.browser.graph import browser_agent_graph
from aura.config import settings

logger = logging.getLogger(__name__)

# Initialize LLM
model = init_chat_model(
    model="gemini-3.1-flash-lite",
    model_provider="google_genai",
    api_key=settings.google_api_key,
)

# Define Router Prompt
ROUTER_SYSTEM_PROMPT = """Analyze the user's request and determine the best agent to handle it.
You have two choices:
1. "browser": Choose this if the request requires browsing the web, searching for real-time/current information, visiting specific websites, performing browser automation, or clicking/typing on a web page.
2. "chatbot": Choose this for general chat, coding help, explanations, creative writing, or general knowledge that doesn't need live web search.

Respond with exactly one word: either "browser" or "chatbot". Do not write any other text or explanation."""

async def router_node(state: AuraState, config: RunnableConfig) -> Dict[str, Any]:
    """Node to classify the user's request and update the active agent in state."""
    last_user_msg = None
    for msg in reversed(state["messages"]):
        if msg.type in ("user", "human"):
            last_user_msg = msg.content
            break
            
    if not last_user_msg:
        return {"active_agent": "chatbot"}
        
    messages = [
        SystemMessage(content=ROUTER_SYSTEM_PROMPT),
        HumanMessage(content=f"User request: {last_user_msg}")
    ]
    
    response = await model.ainvoke(messages, config)
    content = response.content
    if isinstance(content, list):
        content = " ".join([c.get("text", "") if isinstance(c, dict) else str(c) for c in content])
    decision = str(content).strip().lower()
    
    # Fallback/validation
    if "browser" in decision:
        active_agent = "browser"
    else:
        active_agent = "chatbot"
        
    logger.info(f"Router decision: {active_agent} for query: '{last_user_msg}'")
    return {"active_agent": active_agent}

def route_decision(state: AuraState) -> Literal["browser_agent", "chatbot"]:
    """Conditional edge based on router node decision."""
    agent = state.get("active_agent")
    if agent == "browser":
        return "browser_agent"
    return "chatbot"

async def chatbot_node(state: AuraState, config: RunnableConfig) -> Dict[str, Any]:
    """Standard chatbot node for general queries."""
    system_prompt = SystemMessage(content="You are Aura, a helpful AI assistant. Answer the user's query directly.")
    messages = [system_prompt] + list(state["messages"])
    response = await model.ainvoke(messages, config)
    return {"messages": [response]}

# Define the Main Orchestrator Graph
workflow = StateGraph(AuraState)

# Add nodes
workflow.add_node("router", router_node)
workflow.add_node("browser_agent", browser_agent_graph)
workflow.add_node("chatbot", chatbot_node)

# Add edges
workflow.add_edge(START, "router")
workflow.add_conditional_edges(
    "router",
    route_decision,
    {
        "browser_agent": "browser_agent",
        "chatbot": "chatbot"
    }
)
workflow.add_edge("browser_agent", END)
workflow.add_edge("chatbot", END)

# Compile the main graph
graph = workflow.compile()
