"use client";

import { useMemo } from "react";
import ReactFlow, {
  Background,
  Controls,
  type Node,
  type Edge,
  MarkerType,
  useNodesState,
  useEdgesState,
} from "reactflow";
import "reactflow/dist/style.css";
import { useCaseStore } from "@/stores/caseStore";
import { Network } from "lucide-react";

const TYPE_COLORS: Record<string, string> = {
  person: "#06b6d4",
  organization: "#8b5cf6",
  location: "#f59e0b",
  object: "#10b981",
  event: "#ef4444",
  document: "#6366f1",
  financial: "#f97316",
  vehicle: "#14b8a6",
  communication: "#ec4899",
  other: "#64748b",
};

const TYPE_ICONS: Record<string, string> = {
  person: "\u{1F464}",
  organization: "\u{1F3E2}",
  location: "\u{1F4CD}",
  object: "\u{1F4E6}",
  event: "\u{26A1}",
  document: "\u{1F4C4}",
  financial: "\u{1F4B0}",
  vehicle: "\u{1F697}",
  communication: "\u{1F4AC}",
  other: "\u{1F50D}",
};

const REL_COLORS: Record<string, string> = {
  suspect_of: "#ef4444",
  victim_of: "#f97316",
  conflicts_with: "#ef4444",
  communicated_with: "#8b5cf6",
  associated_with: "#06b6d4",
  employed_by: "#10b981",
  located_at: "#f59e0b",
  owns: "#14b8a6",
  alias_of: "#ec4899",
};

export default function KnowledgeGraph() {
  const { activeCase } = useCaseStore();
  const entities = activeCase?.entities ?? [];
  const relationships = activeCase?.relationships ?? [];

  const { initialNodes, initialEdges } = useMemo(() => {
    const cols = Math.max(3, Math.ceil(Math.sqrt(entities.length)));
    const spacing = 220;

    const nodes: Node[] = entities.map((e, i) => {
      const color = TYPE_COLORS[e.entity_type] ?? "#64748b";
      const icon = TYPE_ICONS[e.entity_type] ?? "\u{1F50D}";
      const col = i % cols;
      const row = Math.floor(i / cols);
      const jitterX = (Math.sin(i * 7.3) * 30);
      const jitterY = (Math.cos(i * 5.7) * 25);

      return {
        id: e.name,
        data: {
          label: (
            <div className="text-center min-w-[60px]">
              <div className="text-sm mb-0.5">{icon}</div>
              <div className="text-xs font-semibold leading-tight">{e.name}</div>
              <div className="text-[9px] opacity-50 capitalize mt-0.5">
                {e.entity_type}
              </div>
            </div>
          ),
        },
        position: {
          x: col * spacing + jitterX,
          y: row * (spacing * 0.7) + jitterY,
        },
        style: {
          background: `${color}15`,
          border: `2px solid ${color}`,
          borderRadius: "16px",
          padding: "10px 16px",
          color: "#e2e8f0",
          fontSize: "12px",
          boxShadow: `0 0 20px ${color}15`,
        },
      };
    });

    const edges: Edge[] = relationships.map((r, i) => {
      const relColor =
        REL_COLORS[r.relationship_type] ?? "#334155";
      const strength = r.strength ?? 1.0;
      const strokeWidth = 1 + strength * 2.5;

      return {
        id: `edge-${i}`,
        source: r.source_entity,
        target: r.target_entity,
        label: r.relationship_type.replace(/_/g, " "),
        labelStyle: {
          fontSize: 9,
          fill: "#94a3b8",
          fontWeight: 500,
        },
        labelBgStyle: {
          fill: "#0f1729",
          fillOpacity: 0.95,
          rx: 4,
          ry: 4,
        },
        labelBgPadding: [6, 3] as [number, number],
        style: {
          stroke: relColor,
          strokeWidth,
          opacity: 0.4 + strength * 0.6,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: relColor,
          width: 16,
          height: 16,
        },
        animated: strength >= 0.7,
      };
    });

    return { initialNodes: nodes, initialEdges: edges };
  }, [entities, relationships]);

  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  if (entities.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center h-full">
        <div className="text-center text-muted-foreground">
          <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-secondary/50 flex items-center justify-center">
            <Network className="w-10 h-10 opacity-20" />
          </div>
          <p className="text-sm font-medium text-foreground/60">
            No entities discovered yet
          </p>
          <p className="text-xs mt-2 opacity-50 max-w-[240px] mx-auto">
            Show evidence to PRISM or describe your case to start building the
            knowledge graph.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full relative">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
        proOptions={{ hideAttribution: true }}
        style={{ background: "#0a0e17" }}
        minZoom={0.3}
        maxZoom={2}
      >
        <Background color="#1e293b" gap={20} size={1} />
        <Controls
          style={{
            background: "#111827",
            border: "1px solid #1e293b",
            borderRadius: "8px",
          }}
        />
      </ReactFlow>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 glass rounded-lg p-3 max-w-xs">
        <p className="text-[10px] text-muted-foreground mb-2 font-medium uppercase tracking-wider">
          Entity Types
        </p>
        <div className="flex flex-wrap gap-x-3 gap-y-1.5">
          {Object.entries(TYPE_COLORS)
            .filter(([type]) =>
              entities.some((e) => e.entity_type === type),
            )
            .map(([type, color]) => (
              <div key={type} className="flex items-center gap-1.5">
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ background: color }}
                />
                <span className="text-[10px] text-muted-foreground capitalize">
                  {type}
                </span>
              </div>
            ))}
        </div>
        {relationships.length > 0 && (
          <>
            <div className="w-full h-px bg-border/50 my-2" />
            <p className="text-[9px] text-muted-foreground/60">
              Edge thickness = confidence &middot;{" "}
              {relationships.length} connections
            </p>
          </>
        )}
      </div>

      {/* Stats overlay */}
      <div className="absolute top-4 right-4 glass rounded-lg px-3 py-2">
        <div className="flex gap-3 text-[11px]">
          <span className="text-cyan-400 font-mono">
            {entities.length} nodes
          </span>
          <span className="text-teal-400 font-mono">
            {relationships.length} edges
          </span>
        </div>
      </div>
    </div>
  );
}
