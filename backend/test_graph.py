
import asyncio
from langchain_core.messages import HumanMessage
from aura.graph import graph

def test_graph_structure():
    print("Testing graph structure...")
    # Verify graph exists and has the compiled nodes
    assert graph is not None
    
    # In LangGraph, node names are keys in the graph.nodes
    nodes = list(graph.nodes.keys())
    print("Graph nodes:", nodes)
    assert "router" in nodes
    assert "chatbot" in nodes
    assert "browser_agent" in nodes
    print("✓ Graph structure check passed!")

async def test_general_chat():
    print("\nTesting general chat routing...")
    inputs = {
        "messages": [HumanMessage(content="Hello! Who are you?")]
    }
    
    config = {"configurable": {"thread_id": "test_thread"}}
    
    # Run the graph
    print("Invoking graph...")
    outputs = await graph.ainvoke(inputs, config)
    
    # Check messages
    messages = outputs["messages"]
    print(f"Graph execution returned {len(messages)} messages:")
    for msg in messages:
        print(f" - [{msg.type}]: {msg.content[:100]}...")
        
    # Check active_agent
    print("Active agent decision:", outputs.get("active_agent"))
    assert outputs.get("active_agent") == "chatbot"
    print("✓ General chat routing check passed!")

async def test_browser_agent():
    print("\nTesting browser routing...")
    from aura.graph import router_node
    from aura.state import AuraState
    
    state = AuraState(messages=[HumanMessage(content="Search Google for python langchain docs")])
    config = {"configurable": {"thread_id": "test_thread_browser"}}
    result = await router_node(state, config)
    print("Router active_agent decision:", result.get("active_agent"))
    assert result.get("active_agent") == "browser"
    print("✓ Browser routing check passed!")

async def main():
    test_graph_structure()
    try:
        await test_general_chat()
    except Exception as e:
        print("Error during general chat test:", e)
        
    try:
        await test_browser_agent()
    except Exception as e:
        print("Error during browser agent test:", e)

if __name__ == "__main__":
    asyncio.run(main())
