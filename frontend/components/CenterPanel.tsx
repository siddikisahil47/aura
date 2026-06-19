"use client";

import {
  ThreadPrimitive,
  MessagePrimitive,
  ComposerPrimitive,
  AuiIf,
  SuggestionPrimitive,
} from "@assistant-ui/react";
import { SendIcon, TerminalIcon } from "lucide-react";

export function CenterPanel() {
  return (
    <div className="center-panel">
      <div className="chat-header">
        <div className="chat-title">
          <TerminalIcon size={14} style={{ color: "var(--accent)" }} />
          <span>AURA Chat Shell</span>
        </div>
      </div>

      <ThreadPrimitive.Root style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
        <ThreadPrimitive.Viewport className="chat-messages-container">
          {/* Welcome Screen */}
          <AuiIf condition={(s) => s.thread.isEmpty}>
            <div className="welcome-screen">
              <h1 className="welcome-logo">AURA</h1>
              <p className="welcome-subtitle">
                An agentic workspace. Type a prompt to search the web, automate tasks, or run the live browser agent.
              </p>
              
              <div className="suggestions-grid">
                <ThreadPrimitive.Suggestions>
                  {({ suggestion }) => (
                    <SuggestionPrimitive.Trigger className="suggestion-card">
                      {suggestion.prompt}
                    </SuggestionPrimitive.Trigger>
                  )}
                </ThreadPrimitive.Suggestions>
              </div>
            </div>
          </AuiIf>

          {/* Messages */}
          <ThreadPrimitive.Messages>
            {({ message }) => (
              <MessagePrimitive.Root className={`message-item ${message.role}`}>
                <div className="message-header">
                  {message.role === "user" ? "User" : "Aura Agent"}
                </div>
                <div className="message-bubble">
                  <MessagePrimitive.Parts />
                </div>
              </MessagePrimitive.Root>
            )}
          </ThreadPrimitive.Messages>
        </ThreadPrimitive.Viewport>

        {/* Composer */}
        <div className="chat-composer-container">
          <ComposerPrimitive.Root className="composer-input-wrapper">
            <ComposerPrimitive.Input
              className="composer-textarea"
              placeholder="Ask Aura to browse or chat..."
              rows={1}
              autoFocus
            />
            <div className="composer-actions">
              <AuiIf condition={(s) => s.thread.isRunning}>
                <span className="composer-status">Agent executing...</span>
              </AuiIf>
              <AuiIf condition={(s) => !s.thread.isRunning}>
                <span className="composer-status">Terminal Ready</span>
              </AuiIf>
              
              <ComposerPrimitive.Send className="composer-send-btn">
                <SendIcon size={12} />
              </ComposerPrimitive.Send>
            </div>
          </ComposerPrimitive.Root>
        </div>
      </ThreadPrimitive.Root>
    </div>
  );
}
