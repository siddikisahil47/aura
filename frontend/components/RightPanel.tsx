"use client";

import { useState, useEffect, useRef } from "react";
import { 
  GlobeIcon, 
  TerminalIcon, 
  CodeIcon, 
  FileTextIcon, 
  LayersIcon, 
  Loader2Icon 
} from "lucide-react";

interface RightPanelProps {
  activeTab: "browser" | "artifacts" | "code" | "files";
  setActiveTab: (tab: "browser" | "artifacts" | "code" | "files") => void;
  browserWsPort: number | null;
  browserActions: any[];
  currentUrl: string;
  isBrowserRunning: boolean;
}

export function RightPanel({
  activeTab,
  setActiveTab,
  browserWsPort,
  browserActions,
  currentUrl,
  isBrowserRunning
}: RightPanelProps) {
  const [frameUrl, setFrameUrl] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const actionLogsEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll action logs
  useEffect(() => {
    if (actionLogsEndRef.current) {
      actionLogsEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [browserActions]);

  // WebSocket Live View Connection
  useEffect(() => {
    if (!browserWsPort) {
      setFrameUrl(null);
      setWsConnected(false);
      return;
    }

    const wsUrl = `ws://localhost:${browserWsPort}`;
    console.log("Connecting to browser live stream:", wsUrl);
    
    let socket: WebSocket;
    let objectUrlToCleanup: string | null = null;
    
    try {
      socket = new WebSocket(wsUrl);
      socket.binaryType = "blob";
      
      socket.onopen = () => {
        console.log("Browser stream WebSocket opened");
        setWsConnected(true);
      };
      
      socket.onmessage = (event) => {
        if (event.data instanceof Blob) {
          const url = URL.createObjectURL(event.data);
          setFrameUrl(url);
          
          if (objectUrlToCleanup) {
            URL.revokeObjectURL(objectUrlToCleanup);
          }
          objectUrlToCleanup = url;
        } else if (typeof event.data === "string") {
          try {
            const data = JSON.parse(event.data);
            if (data.image) {
              setFrameUrl(`data:image/jpeg;base64,${data.image}`);
            } else if (data.frame) {
              setFrameUrl(`data:image/jpeg;base64,${data.frame}`);
            } else if (data.data?.image) {
              setFrameUrl(`data:image/jpeg;base64,${data.data.image}`);
            }
          } catch {
            if (event.data.startsWith("data:image")) {
              setFrameUrl(event.data);
            } else {
              setFrameUrl(`data:image/jpeg;base64,${event.data}`);
            }
          }
        }
      };
      
      socket.onerror = (err) => {
        console.error("Browser stream WebSocket error:", err);
      };
      
      socket.onclose = () => {
        console.log("Browser stream WebSocket closed");
        setWsConnected(false);
      };
    } catch (e) {
      console.error("Failed to create browser stream WebSocket:", e);
      setWsConnected(false);
    }
    
    return () => {
      if (socket) {
        socket.close();
      }
      if (objectUrlToCleanup) {
        URL.revokeObjectURL(objectUrlToCleanup);
      }
    };
  }, [browserWsPort]);

  const activeAction = browserActions[browserActions.length - 1];
  const isExecuting = isBrowserRunning || (activeAction && activeAction.status === "running");

  return (
    <div className="right-panel">
      <div className="right-panel-tabs">
        <button 
          className={`tab-btn ${activeTab === "browser" ? "active" : ""}`}
          onClick={() => setActiveTab("browser")}
        >
          Browser Live
        </button>
        <button 
          className={`tab-btn ${activeTab === "artifacts" ? "active" : ""}`}
          onClick={() => setActiveTab("artifacts")}
        >
          Artifacts
        </button>
        <button 
          className={`tab-btn ${activeTab === "code" ? "active" : ""}`}
          onClick={() => setActiveTab("code")}
        >
          Code
        </button>
        <button 
          className={`tab-btn ${activeTab === "files" ? "active" : ""}`}
          onClick={() => setActiveTab("files")}
        >
          Files
        </button>
      </div>

      <div className="tab-content">
        {activeTab === "browser" && (
          <div className="browser-preview-container">
            {/* Address Bar */}
            <div className="browser-address-bar">
              <div className={`browser-address-dot ${wsConnected ? "active" : ""}`} />
              <div className="browser-address-input">
                {currentUrl || "about:blank"}
              </div>
            </div>

            {/* Frame Wrapper */}
            <div className="browser-live-frame-wrapper">
              {frameUrl ? (
                <img 
                  src={frameUrl} 
                  alt="Live Browser Session" 
                  className="browser-live-image"
                />
              ) : (
                <div className="browser-empty-state">
                  <GlobeIcon size={24} style={{ color: "var(--text-dim)" }} />
                  <span>No active browser stream</span>
                  <span style={{ fontSize: "10px", color: "var(--text-dim)", maxWidth: "200px" }}>
                    Start a query that requires searching or automation to view execution live.
                  </span>
                </div>
              )}

              {/* Status Overlay */}
              {isExecuting && activeAction && (
                <div className="browser-status-overlay">
                  <Loader2Icon size={12} className="animate-spin text-accent" style={{ animation: "spin 1s linear infinite" }} />
                  <span>{activeAction.description}</span>
                </div>
              )}
            </div>

            {/* Actions Log */}
            <div className="browser-action-logs">
              <div style={{ fontSize: "9px", textTransform: "uppercase", color: "var(--text-dim)", fontWeight: 700, letterSpacing: "0.5px", marginBottom: "4px" }}>
                Browser Exec Logs
              </div>
              {browserActions.length === 0 ? (
                <div style={{ fontSize: "10px", color: "var(--text-dim)", fontFamily: "var(--font-mono)" }}>
                  No actions taken yet
                </div>
              ) : (
                browserActions.map((act, index) => (
                  <div key={index} className="action-log-entry">
                    <span className="time">[{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}]</span>
                    <span className="text">
                      {act.description} ({act.status})
                    </span>
                  </div>
                ))
              )}
              <div ref={actionLogsEndRef} />
            </div>
          </div>
        )}

        {activeTab === "artifacts" && (
          <div className="fallback-tab-content">
            <LayersIcon size={24} className="fallback-tab-icon" />
            <span className="fallback-tab-title">Artifacts Vault</span>
            <span>Documents, diagrams, and HTML mockups created by the agent will appear here.</span>
          </div>
        )}

        {activeTab === "code" && (
          <div className="fallback-tab-content">
            <CodeIcon size={24} className="fallback-tab-icon" />
            <span className="fallback-tab-title">Code Console</span>
            <span>Generated code blocks and files with syntax highlighting will be displayed here.</span>
          </div>
        )}

        {activeTab === "files" && (
          <div className="fallback-tab-content">
            <FileTextIcon size={24} className="fallback-tab-icon" />
            <span className="fallback-tab-title">Project Workspace</span>
            <span>The project workspace folder structure and active files will be rendered here.</span>
          </div>
        )}
      </div>
    </div>
  );
}
