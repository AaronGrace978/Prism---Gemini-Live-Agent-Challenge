"use client";

import { useEffect } from "react";
import { useCaseStore } from "@/stores/caseStore";
import { api } from "@/lib/api";
import { Cpu, Mic, Video, Star, Zap, Brain } from "lucide-react";

const CATEGORY_ICONS: Record<string, typeof Cpu> = {
  live: Mic,
  general: Brain,
};

export default function ModelSelector() {
  const {
    availableModels,
    setAvailableModels,
    selectedModel,
    setSelectedModel,
    isConnected,
  } = useCaseStore();

  useEffect(() => {
    api.getModels().then((data) => {
      setAvailableModels(data.models);
      if (!selectedModel) setSelectedModel(data.default);
    }).catch(() => {});
  }, [setAvailableModels, setSelectedModel, selectedModel]);

  if (availableModels.length === 0) return null;

  return (
    <div className="p-3 border-b border-border/50">
      <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium mb-2 flex items-center gap-1.5">
        <Cpu className="w-3 h-3" />
        Model
      </label>
      <select
        value={selectedModel}
        onChange={(e) => setSelectedModel(e.target.value)}
        disabled={isConnected}
        className="w-full mt-1 px-3 py-2 rounded-lg bg-secondary text-foreground text-sm outline-none focus:ring-1 focus:ring-primary/50 disabled:opacity-40 cursor-pointer appearance-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`,
          backgroundRepeat: "no-repeat",
          backgroundPosition: "right 12px center",
        }}
      >
        {availableModels.map((m) => (
          <option key={m.id} value={m.id}>
            {m.recommended ? "★ " : ""}{m.name}
          </option>
        ))}
      </select>

      {/* Selected model info */}
      {availableModels.map((m) =>
        m.id === selectedModel ? (
          <div key={m.id} className="mt-2 flex flex-wrap gap-1.5">
            {m.supports_audio && (
              <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-green-500/10 text-green-400">
                <Mic className="w-2.5 h-2.5" /> Audio
              </span>
            )}
            {m.supports_video && (
              <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400">
                <Video className="w-2.5 h-2.5" /> Vision
              </span>
            )}
            {m.recommended && (
              <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-yellow-500/10 text-yellow-400">
                <Star className="w-2.5 h-2.5" /> Recommended
              </span>
            )}
            {m.category === "live" && (
              <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-400">
                <Zap className="w-2.5 h-2.5" /> Live API
              </span>
            )}
          </div>
        ) : null,
      )}

      {isConnected && (
        <p className="mt-1.5 text-[10px] text-muted-foreground/60">
          Disconnect to change model
        </p>
      )}
    </div>
  );
}
