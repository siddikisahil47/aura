from typing import Annotated, Sequence, TypedDict, Optional, List
from langgraph.graph.message import add_messages
from langchain_core.messages import BaseMessage

def append_list(old_list: Optional[List[dict]], new_list: Optional[List[dict]]) -> List[dict]:
    """Reducer to append new items to the list instead of overwriting."""
    if old_list is None:
        old_list = []
    if new_list is None:
        new_list = []
    return old_list + new_list

class AuraState(TypedDict):
    """Core state for the Aura orchestrator graph."""
    messages: Annotated[Sequence[BaseMessage], add_messages]
    thread_id: Optional[str]
    active_agent: Optional[str]
    browser_ws_port: Optional[int]
    browser_action_log: Annotated[List[dict], append_list]
    artifacts: Annotated[List[dict], append_list]
