"use client";

import { useMemo, useState, useCallback } from "react";
import { useCaseStore } from "@/stores/caseStore";
import { usePrismSocket } from "@/hooks/usePrismSocket";
import { useAudioPlayback } from "@/hooks/useAudioPlayback";
import ModelSelector from "./ModelSelector";
import LiveControls from "./LiveControls";
import ConversationPanel from "./ConversationPanel";
import KnowledgeGraph from "./KnowledgeGraph";
import Timeline from "./Timeline";
import EvidencePanel from "./EvidencePanel";
import ToastContainer from "./ToastContainer";
import {
  Shield,
  Network,
  Clock,
  FileText,
  ArrowLeft,
  Download,
  Loader2,
} from "lucide-react";
import { API_BASE } from "@/lib/utils";

export default function CaseBoard({ caseId }: { caseId: string }) {
  const { activeCase, activeTab, setActiveTab, isConnected, isSpeaking } =
    useCaseStore();

  const userId = useMemo(
    () => "investigator-" + Math.random().toString(36).slice(2, 8),
    [],
  );
  const sessionId = useMemo(() => `case-${caseId}-${Date.now()}`, [caseId]);

  const audioPlayback = useAudioPlayback();
  const socket = usePrismSocket(userId, sessionId, audioPlayback.playChunk);

  const [exporting, setExporting] = useState(false);

  const handleExport = useCallback(async () => {
    setExporting(true);
    try {
      const res = await fetch(`${API_BASE}/api/cases/${caseId}/report`);
      if (!res.ok) throw new Error("Failed to generate report");
      const data = await res.json();
      const blob = new Blob([data.report], { type: "text/markdown" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `PRISM-Report-${activeCase?.title?.replace(/\s+/g, "-") || caseId}.md`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      useCaseStore.getState().addToast("Failed to export report", "error");
    } finally {
      setExporting(false);
    }
  }, [caseId, activeCase?.title]);

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {/* Top bar */}
      <header className="border-b border-border/50 px-4 py-2 flex items-center justify-between shrink-0 bg-card/50 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <a
            href="/"
            className="p-1.5 rounded-lg hover:bg-secondary transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </a>
          <div className="flex items-center gap-2">
            <div className={`relative ${isSpeaking ? "speaking-glow" : ""}`}>
              <Shield className="w-5 h-5 text-primary" />
              {isSpeaking && (
                <div className="absolute -inset-1 rounded-full bg-primary/20 animate-ping" />
              )}
            </div>
            <span className="font-semibold text-sm">PRISM</span>
          </div>
          <div className="w-px h-5 bg-border" />
          <span className="text-sm text-muted-foreground truncate max-w-xs">
            {activeCase?.title}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Stats */}
          <div className="hidden sm:flex gap-1 text-xs">
            <span className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-mono">
              {activeCase?.entities.length ?? 0} entities
            </span>
            <span className="px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 font-mono">
              {activeCase?.relationships.length ?? 0} links
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 font-mono">
              {activeCase?.timeline.length ?? 0} events
            </span>
          </div>

          {/* Export */}
          <button
            onClick={handleExport}
            disabled={exporting || !activeCase}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-secondary hover:bg-secondary/80 transition disabled:opacity-30"
            title="Export investigation report"
          >
            {exporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            Report
          </button>

          {/* Connection status */}
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <div
              className={`w-2 h-2 rounded-full transition-colors ${
                isConnected
                  ? isSpeaking
                    ? "bg-cyan-400 pulse-glow"
                    : "bg-green-500"
                  : "bg-muted-foreground"
              }`}
            />
            {isConnected
              ? isSpeaking
                ? "Speaking"
                : "Live"
              : "Disconnected"}
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Live controls + conversation */}
        <div className="w-[380px] border-r border-border/50 flex flex-col shrink-0">
          <ModelSelector />
          <LiveControls socket={socket} audioPlayback={audioPlayback} />
          <ConversationPanel socket={socket} />
        </div>

        {/* Right: Analysis panels */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Tab bar */}
          <div className="border-b border-border/50 px-4 flex gap-1 shrink-0">
            {[
              { id: "graph" as const, label: "Knowledge Graph", icon: Network },
              { id: "timeline" as const, label: "Timeline", icon: Clock },
              { id: "evidence" as const, label: "Evidence", icon: FileText },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-sm border-b-2 transition ${
                  activeTab === tab.id
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
                {tab.id === "graph" && (activeCase?.entities.length ?? 0) > 0 && (
                  <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded-full bg-primary/20 text-primary">
                    {activeCase?.entities.length}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-auto relative">
            {activeTab === "graph" && <KnowledgeGraph />}
            {activeTab === "timeline" && <Timeline />}
            {activeTab === "evidence" && <EvidencePanel socket={socket} />}
          </div>
        </div>
      </div>

      <ToastContainer />
    </div>
  );
}
