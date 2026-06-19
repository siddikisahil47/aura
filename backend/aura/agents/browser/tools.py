import json
import logging
from typing import List, Optional
from langchain_mcp_adapters.client import MultiServerMCPClient
from langchain_core.tools import BaseTool

logger = logging.getLogger(__name__)

# Config for agent-browser MCP
MCP_CONFIG = {
    "browser": {
        "transport": "stdio",
        "command": "agent-browser",
        "args": ["mcp", "--tools", "all"],
    }
}

async def get_browser_tools() -> List[BaseTool]:
    """Load all tools from the agent-browser MCP server."""
    client = MultiServerMCPClient(MCP_CONFIG)
    tools = await client.get_tools()
    return tools

async def get_stream_port() -> Optional[int]:
    """Enable browser streaming and return the active WebSocket port."""
    try:
        client = MultiServerMCPClient(MCP_CONFIG)
        tools = await client.get_tools()
        
        enable_tool = next((t for t in tools if "stream_enable" in t.name), None)
        status_tool = next((t for t in tools if "stream_status" in t.name), None)
        
        if enable_tool:
            await enable_tool.ainvoke({})
            
        if status_tool:
            status_res = await status_tool.ainvoke({})
            if status_res and isinstance(status_res, list) and len(status_res) > 0:
                text_content = status_res[0].get("text", "")
                data = json.loads(text_content)
                return data.get("data", {}).get("port")
    except Exception as e:
        logger.error(f"Failed to get browser stream port: {e}")
    return None
