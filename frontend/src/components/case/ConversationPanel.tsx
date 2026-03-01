"use client";

import { useState, useRef, useEffect } from "react";
import { useCaseStore } from "@/stores/caseStore";
import { Send, User, Shield, Volume2 } from "lucide-react";

interface Props {
  socket: ReturnType<typeof import("@/hooks/usePrismSocket").usePrismSocket>;
}

export default function ConversationPanel({ socket }: Props) {
  const { transcript, isConnected, isProcessing, isSpeaking } = useCaseStore();
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript, isProcessing]);

  function handleSend() {
    const text = input.trim();
    if (!text || !isConnected) return;
    socket.sendText(text);
    setInput("");
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {transcript.length === 0 && !isProcessing && (
          <div className="text-center text-muted-foreground text-sm py-8">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Shield className="w-8 h-8 text-primary/40" />
            </div>
            <p className="font-medium text-foreground/70">Ready to investigate</p>
            <p className="text-xs mt-2 opacity-60 max-w-[240px] mx-auto leading-relaxed">
              Connect and start speaking to begin. Point your camera at evidence
              for real-time analysis.
            </p>
          </div>
        )}

        {transcript.map((entry) => (
          <div
            key={entry.id}
            className={`flex gap-2 ${entry.role === "user" ? "justify-end" : ""} animate-fade-in`}
          >
            {entry.role === "agent" && (
              <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                <Shield className="w-3 h-3 text-primary" />
              </div>
            )}
            <div
              className={`max-w-[85%] px-3 py-2 rounded-lg text-sm leading-relaxed ${
                entry.role === "user"
                  ? "bg-primary/20 text-foreground rounded-br-sm"
                  : "bg-secondary text-foreground rounded-bl-sm"
              }`}
            >
              {entry.text}
              <span className="block text-[9px] text-muted-foreground/50 mt-1">
                {entry.timestamp.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
            {entry.role === "user" && (
              <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center shrink-0 mt-0.5">
                <User className="w-3 h-3 text-muted-foreground" />
              </div>
            )}
          </div>
        ))}

        {/* Thinking indicator */}
        {isProcessing && !isSpeaking && (
          <div className="flex gap-2 animate-fade-in">
            <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center shrink-0 mt-0.5">
              <Shield className="w-3 h-3 text-primary" />
            </div>
            <div className="px-3 py-2.5 rounded-lg bg-secondary rounded-bl-sm">
              <div className="flex gap-1 items-center">
                <div className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "0s" }} />
                <div className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "0.15s" }} />
                <div className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "0.3s" }} />
              </div>
            </div>
          </div>
        )}

        {/* Speaking indicator in chat */}
        {isSpeaking && (
          <div className="flex gap-2 animate-fade-in">
            <div className="w-6 h-6 rounded-full bg-cyan-500/20 flex items-center justify-center shrink-0 mt-0.5">
              <Volume2 className="w-3 h-3 text-cyan-400" />
            </div>
            <div className="px-3 py-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 rounded-bl-sm">
              <div className="flex items-center gap-1.5">
                <div className="flex gap-0.5 items-end h-3.5">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="w-0.5 bg-cyan-400 rounded-full audio-bar"
                      style={{ animationDelay: `${i * 0.1}s` }}
                    />
                  ))}
                </div>
                <span className="text-[11px] text-cyan-400">Speaking...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Text input */}
      <div className="p-3 border-t border-border/50 shrink-0">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder={
              isConnected ? "Type a message..." : "Connect to start..."
            }
            disabled={!isConnected}
            className="flex-1 px-3 py-2 rounded-lg bg-secondary text-foreground placeholder:text-muted-foreground outline-none text-sm focus:ring-1 focus:ring-primary/50 disabled:opacity-40"
          />
          <button
            onClick={handleSend}
            disabled={!isConnected || !input.trim()}
            className="p-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition disabled:opacity-30"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
