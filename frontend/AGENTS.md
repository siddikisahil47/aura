# Aura - AI Agent Chat Interface Frontend

Aura is a web application designed to provide a premium AI agent chat experience, built using `assistant-ui` and the Agent User Interaction (AG-UI) protocol.

## Tech Stack & Architecture
- **Framework**: React / Next.js (TypeScript)
- **UI & Styling**: TailwindCSS (or custom HSL-based CSS) + vanilla CSS for custom micro-animations
- **Chat Interface**: `assistant-ui` primitives
- **Protocol**: Agent User Interaction Protocol (AG-UI)

## References & Documentation
- **assistant-ui Full LLM Docs**: https://www.assistant-ui.com/llms-full.txt
- **AG-UI Docs**: https://docs.ag-ui.com/llms.txt
- **langchain-react Docs**: https://reference.langchain.com/javascript/langchain-react

## assistant-ui Key Patterns & Architecture
- **Root Provider**: Wrap the chat interface in `AssistantRuntimeProvider` at the application root.
- **Thread Component**: Use the `Thread` component for full conversational views, or customize it using subcomponents (`Composer`, `Message`, `MessageList`).
- **Floating Chat**: Use `AssistantModal` for a floating triggerable widget.
- **State & Runtime**: Use the `useChatRuntime` hook paired with AI SDK transport or your custom backend runtime.
- **Tool UI**: Render custom components inline for agent tool executions by registering components in the runtime configuration.

## Developer CLI commands
- **Development**: `pnpm run dev`
- **Build**: `pnpm run build`
- **Lint**: `pnpm run lint`

## Code Conventions
- Use strict TypeScript mode.
- Prefer functional components with named exports (no default exports).
- Component filenames should be in `kebab-case` (e.g., `chat-window.tsx`).
- Variables and functions should use `camelCase`.
- Keep utility functions modular and document complex state flows.
- Always check for existing utility functions before writing new ones.
- When uncertain about a design decision or integration detail, ask the user.

