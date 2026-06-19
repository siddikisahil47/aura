"use client";

import { useMemo, useState } from "react";
import { AssistantRuntimeProvider } from "@assistant-ui/react";
import {
  unstable_createLangGraphStream,
  useLangGraphRuntime,
  type LangChainMessage,
} from "@assistant-ui/react-langgraph";
import { createClient } from "@/lib/chatApi";
import { LeftPanel } from "./LeftPanel";
import { CenterPanel } from "./CenterPanel";
import { RightPanel } from "./RightPanel";

export default function AuraApp() {
  const client = useMemo(() => createClient(), []);
  
  // Tab state
  const [activeTab, setActiveTab] = useState<"browser" | "artifacts" | "code" | "files">("browser");
  
  // Live browser port & state
  const [browserWsPort, setBrowserWsPort] = useState<number | null>(null);
  const [browserActions, setBrowserActions] = useState<any[]>([]);
  const [currentUrl, setCurrentUrl] = useState<string>("about:blank");
  const [isBrowserRunning, setIsBrowserRunning] = useState<boolean>(false);
  
  // Custom thread list adapter
  const threadListAdapter = useMemo(() => ({
    async list() {
      const threads = await client.threads.search({ limit: 50 });
      return {
        threads: threads.map((t) => ({
          status: (t.metadata?.archived ? "archived" as const : "regular" as const),
          remoteId: t.thread_id,
          externalId: t.thread_id,
          title: (t.metadata as { title?: string } | undefined)?.title || `Thread ${t.thread_id.slice(0, 8)}`,
        })),
      };
    },
    async initialize() {
      const t = await client.threads.create();
      return { remoteId: t.thread_id, externalId: t.thread_id };
    },
    async delete(remoteId: string) {
      await client.threads.delete(remoteId);
    },
    async archive(remoteId: string) {
      await client.threads.update(remoteId, { metadata: { archived: true } });
    },
    async unarchive(remoteId: string) {
      await client.threads.update(remoteId, { metadata: { archived: false } });
    },
    async rename(remoteId: string, title: string) {
      await client.threads.update(remoteId, { metadata: { title } });
    },
    async fetch(remoteId: string) {
      const t = await client.threads.get(remoteId);
      return {
        status: (t.metadata?.archived ? "archived" as const : "regular" as const),
        remoteId: t.thread_id,
        externalId: t.thread_id,
        title: (t.metadata as { title?: string } | undefined)?.title || `Thread ${t.thread_id.slice(0, 8)}`,
      };
    },
    async generateTitle(remoteId: string) {
      return new ReadableStream({
        start(c) {
          c.close();
        }
      }) as any;
    }
  }), [client]);

  const ASSISTANT_ID = process.env["NEXT_PUBLIC_LANGGRAPH_ASSISTANT_ID"] || "aura";

  const stream = useMemo(
    () =>
      unstable_createLangGraphStream({
        client,
        assistantId: ASSISTANT_ID,
        streamMode: ["messages", "custom"],
      }),
    [client, ASSISTANT_ID]
  );

  const runtime = useLangGraphRuntime({
    unstable_allowCancellation: true,
    stream,
    unstable_threadListAdapter: threadListAdapter,
    eventHandlers: {
      onCustomEvent: (event: any) => {
        if (event.type === "browser_stream_ready") {
          setBrowserWsPort(event.ws_port);
        } else if (event.type === "browser_action") {
          const action = event.action;
          setBrowserActions((prev) => [...prev, action]);
          
          if (action.status === "running") {
            setIsBrowserRunning(true);
            if (action.args && action.args.url) {
              setCurrentUrl(action.args.url);
            }
          } else if (action.status === "completed") {
            setIsBrowserRunning(false);
          }
        }
      },
      onError: (err) => {
        console.error("Graph execution error:", err);
      }
    },
    load: async (externalId) => {
      const state = await client.threads.getState<any>(externalId);
      
      // Sync browser port
      if (state.values && state.values.browser_ws_port) {
        setBrowserWsPort(state.values.browser_ws_port);
      } else {
        setBrowserWsPort(null);
      }
      
      // Sync actions logs
      if (state.values && state.values.browser_action_log) {
        setBrowserActions(state.values.browser_action_log);
      } else {
        setBrowserActions([]);
      }
      
      const rawMessages = state.values?.messages || [];
      const sanitizedMessages = rawMessages.map((msg: any, index: number) => {
        if ((msg.type === "tool" || msg.role === "tool") && (!msg.name || msg.name === null)) {
          for (let i = index - 1; i >= 0; i--) {
            const prevMsg = rawMessages[i];
            if (prevMsg.tool_calls && Array.isArray(prevMsg.tool_calls)) {
              const matchedCall = prevMsg.tool_calls.find((tc: any) => tc.id === msg.tool_call_id);
              if (matchedCall) {
                return {
                  ...msg,
                  name: matchedCall.name
                };
              }
            }
          }
        }
        return msg;
      });
      
      return {
        messages: sanitizedMessages,
        interrupts: state.tasks?.[0]?.interrupts || [],
      };
    }
  });

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <div className="app-layout">
        <LeftPanel />
        <CenterPanel />
        <RightPanel
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          browserWsPort={browserWsPort}
          browserActions={browserActions}
          currentUrl={currentUrl}
          isBrowserRunning={isBrowserRunning}
        />
      </div>
    </AssistantRuntimeProvider>
  );
}
