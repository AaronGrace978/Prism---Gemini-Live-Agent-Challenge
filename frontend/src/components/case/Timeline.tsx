"use client";

import { useCaseStore } from "@/stores/caseStore";
import { Clock, AlertTriangle, AlertCircle, Info, Zap } from "lucide-react";

const SIG_CONFIG: Record<string, { color: string; Icon: typeof Info }> = {
  critical: { color: "text-red-400 border-red-500/50 bg-red-500/10", Icon: AlertTriangle },
  high: { color: "text-orange-400 border-orange-500/50 bg-orange-500/10", Icon: AlertCircle },
  medium: { color: "text-yellow-400 border-yellow-500/50 bg-yellow-500/10", Icon: Zap },
  low: { color: "text-slate-400 border-slate-500/50 bg-slate-500/10", Icon: Info },
};

export default function Timeline() {
  const { activeCase } = useCaseStore();
  const events = activeCase?.timeline ?? [];

  if (events.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center h-full">
        <div className="text-center text-muted-foreground">
          <Clock className="w-16 h-16 mx-auto mb-3 opacity-20" />
          <p className="text-sm">No timeline events yet.</p>
          <p className="text-xs mt-1 opacity-60">
            PRISM will reconstruct the timeline as evidence is analysed.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
        <Clock className="w-5 h-5 text-primary" />
        Investigation Timeline
      </h3>

      <div className="relative">
        <div className="absolute left-[19px] top-0 bottom-0 w-px bg-border" />

        <div className="space-y-4">
          {events.map((event) => {
            const sig = SIG_CONFIG[event.significance] ?? SIG_CONFIG.medium;
            return (
              <div key={event.id} className="flex gap-4 relative">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border ${sig.color}`}
                >
                  <sig.Icon className="w-4 h-4" />
                </div>

                <div className="glass rounded-lg p-4 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono text-primary">
                      {event.timestamp}
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full capitalize ${sig.color}`}
                    >
                      {event.significance}
                    </span>
                  </div>
                  <p className="text-sm">{event.description}</p>
                  {event.entities_involved.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {event.entities_involved.map((name) => (
                        <span
                          key={name}
                          className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
