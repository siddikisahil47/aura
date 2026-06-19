# Aura - AI Agent Project Backend

Project utilizing LangChain, LangGraph, and Deep Agents frameworks for advanced agentic workflows.

## Development Commands

Use `uv` for Python environment/dependency management and `langgraph-cli` for running/testing your agent.

### Environment & Tools Setup

- **Install dependencies:** `uv pip install -r requirements.txt` or `uv sync`
- **Install LangGraph CLI:** `uv tool install langgraph-cli` (or `uv pip install "langgraph-cli[inmem]"`)
- **Add dependency:** `uv add <package>`

### Run & Dev Commands

- **Start dev server (lightweight/local):** `langgraph dev`
- **Start dev server (Docker-based):** `langgraph up`
- **Run tests:** `uv run pytest`
- **Lint / Format code:** `uv run ruff check` or `uv run ruff format`

### Build & Deploy

- **Build Docker image:** `langgraph build -t aura-agent`
- **Deploy to LangSmith:** `langgraph deploy`

---

## Coding Conventions & Guidelines

- **Architecture:**
  - Follow the **StateGraph** design patterns using `langgraph` for stateful multi-actor systems.
  - Separate state definition, nodes, and edges into clean modules.
  - Implement human-in-the-loop validation using interrupts for critical/destructive tool calls.
- **Formatting & Style:**
  - Follow PEP 8 style guidelines.
  - Use `ruff` for linting and formatting.
  - Write explicit type hints for function signatures and docstrings for all node/tool definitions.
- **Error Handling:** Use robust try/except blocks inside tool functions and define fallback behavior for node execution failures.

---

## Standing Rules for AI Assistant

- **Skill Usage:** ALWAYS view the `SKILL.md` of any skill before implementing code corresponding to that framework. Refer to:
  - `/langgraph-fundamentals` for basic StateGraph architecture.
  - `/langgraph-persistence` for checkpointer and memory setups.
  - `/langgraph-human-in-the-loop` for manual approval patterns.
  - `/deep-agents-*` skills for constructing deep agentic harnesses, memory backends, and orchestration.
- **External Documentation:** When looking up specific API syntax or latest features of LangChain/LangGraph, use the `docs-langchain` MCP tools (`search_docs_by_lang_chain` or `query_docs_filesystem_docs_by_lang_chain`).
- **Safety:** Never execute command lines or write code that overrides security configurations or deletes files without explicit approval.





