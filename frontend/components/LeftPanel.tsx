"use client";

import { ThreadListPrimitive, ThreadListItemPrimitive } from "@assistant-ui/react";
import { PlusIcon, TrashIcon } from "lucide-react";

export function LeftPanel() {
  return (
    <div className="left-panel">
      <div className="panel-header">
        <span>Aura History</span>
      </div>
      
      <ThreadListPrimitive.Root style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
        <ThreadListPrimitive.New className="new-thread-btn">
          <PlusIcon size={14} />
          New Conversation
        </ThreadListPrimitive.New>
        
        <div className="threads-list">
          <ThreadListPrimitive.Items>
            {() => (
              <ThreadListItemPrimitive.Root className="thread-item">
                <ThreadListItemPrimitive.Trigger className="thread-item-content">
                  <span className="thread-title">
                    <ThreadListItemPrimitive.Title fallback="New Chat" />
                  </span>
                </ThreadListItemPrimitive.Trigger>
                
                <ThreadListItemPrimitive.Delete className="thread-delete-btn">
                  <TrashIcon size={12} />
                </ThreadListItemPrimitive.Delete>
              </ThreadListItemPrimitive.Root>
            )}
          </ThreadListPrimitive.Items>
        </div>
      </ThreadListPrimitive.Root>
    </div>
  );
}
