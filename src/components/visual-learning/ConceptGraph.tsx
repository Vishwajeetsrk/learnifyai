import { useCallback, useEffect, useMemo } from "react";
import {
  ReactFlow,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  MiniMap,
  MarkerType,
  type Node,
  type Edge,
  type NodeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Loader2,
  Brain,
  RotateCcw,
  Crosshair,
  ClipboardList,
  Lightbulb,
  BookOpen,
  Rocket,
  Pin,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface ConceptGraphProps {
  nodes: any[];
  edges: any[];
  loading?: boolean;
  onRegenerate?: () => void;
}

const TYPE_COLORS: Record<string, string> = {
  core: "#347A3D",
  prerequisite: "#245F30",
  example: "#10b981",
  definition: "#FF8A45",
  application: "#0ea5e9",
};

const ICON_SIZE = "h-4 w-4";
const TYPE_ICONS: Record<string, React.ReactNode> = {
  core: <Crosshair className={ICON_SIZE} />,
  prerequisite: <ClipboardList className={ICON_SIZE} />,
  example: <Lightbulb className={ICON_SIZE} />,
  definition: <BookOpen className={ICON_SIZE} />,
  application: <Rocket className={ICON_SIZE} />,
};

function ConceptNode({ data }: { data: any }) {
  const color = TYPE_COLORS[data.type] || "#426448";
  return (
    <div
      className="px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-xl border-2 shadow-md backdrop-blur-sm bg-card/95 transition-transform hover:scale-[1.02]"
      style={{
        borderColor: color,
        boxShadow: `0 6px 20px -10px ${color}66`,
        minWidth: 140,
        maxWidth: 220,
      }}
    >
      <div className="flex items-center gap-2 mb-1">
        <span
          className="h-5 w-5 rounded-md flex items-center justify-center shrink-0"
          style={{ background: `${color}1A`, color }}
        >
          {TYPE_ICONS[data.type] || <Pin className={ICON_SIZE} />}
        </span>
        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color }}>
          {data.type}
        </span>
      </div>
      <div className="text-xs sm:text-sm font-bold text-foreground leading-snug">{data.label}</div>
      {data.description && (
        <div className="text-[10px] text-muted-foreground mt-1 leading-snug">
          {data.description}
        </div>
      )}
      <div className="flex gap-1 mt-2" aria-label={`Concept depth ${data.difficulty || 1} of 5`}>
        {Array.from({ length: 5 }, (_, i) => (
          <div
            key={i}
            className="w-1.5 h-1.5 rounded-full"
            style={{
              background: i < (data.difficulty || 1) ? color : "currentColor",
              opacity: i < (data.difficulty || 1) ? 1 : 0.18,
            }}
          />
        ))}
      </div>
    </div>
  );
}

const nodeTypes: NodeTypes = { conceptNode: ConceptNode };

export function ConceptGraph({
  nodes: rawNodes,
  edges: rawEdges,
  loading,
  onRegenerate,
}: ConceptGraphProps) {
  const initialNodes: Node[] = useMemo(
    () =>
      rawNodes.map((n: any, i: number) => ({
        id: n.id,
        type: "conceptNode",
        position: {
          x: 60 + (i % 3) * 230,
          y: 50 + Math.floor(i / 3) * 180,
        },
        data: {
          label: n.label,
          type: n.type,
          description: n.description,
          difficulty: n.difficulty,
        },
      })),
    [rawNodes],
  );

  const initialEdges: Edge[] = useMemo(
    () =>
      rawEdges.map((e: any, i: number) => ({
        id: `e-${i}`,
        source: e.from,
        target: e.to,
        label: e.label,
        animated: true,
        style: { stroke: "#347A3D", strokeWidth: 1.75 },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#347A3D" },
        labelStyle: { fontSize: 10, fontWeight: 600, fill: "#347A3D" },
        labelBgStyle: { fill: "rgba(255,252,248,0.88)" },
      })),
    [rawEdges],
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground gap-2 rounded-xl border border-border/60 bg-muted/20">
        <Loader2 className="h-5 w-5 animate-spin text-[#347A3D]" />
        <span className="text-sm font-medium">Generating concept map...</span>
      </div>
    );
  }

  if (!rawNodes.length) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-muted-foreground gap-3 rounded-xl border border-dashed border-border/70 bg-muted/15 p-4 text-center">
        <Brain className="h-10 w-10 text-[#347A3D]/40" />
        <span className="text-sm font-medium">No concept map generated yet</span>
        {onRegenerate && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRegenerate}
            className="border-[#347A3D]/40 text-[#347A3D] hover:bg-[#347A3D]/10 cursor-pointer"
          >
            Generate Concept Map
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="relative rounded-xl border border-[#DDE8DC] dark:border-border overflow-hidden bg-background/80 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-border/60 bg-muted/30">
        <span className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#347A3D]" />
          {rawNodes.length} concepts &middot; {rawEdges.length} relationships
        </span>
        <div className="flex items-center gap-2 flex-wrap">
          {Object.entries(TYPE_COLORS).map(([kind, clr]) => (
            <span key={kind} className="hidden sm:inline-flex items-center gap-1 text-[10px] capitalize text-muted-foreground font-medium">
              <span className="h-2 w-2 rounded-full" style={{ background: clr }} />
              {kind}
            </span>
          ))}
          {onRegenerate && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground cursor-pointer"
              onClick={onRegenerate}
              title="Regenerate Concept Map"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          )}
        </div>
      </div>
      <div className="h-[300px] sm:h-[400px] w-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          fitView
          attributionPosition="bottom-left"
        >
          <Controls className="!bg-card !border-border !rounded-lg !text-foreground" />
          <Background color="#94a3b8" gap={20} size={1} />
          <MiniMap
            className="hidden sm:block !border-border !rounded-lg !bg-card/90"
            nodeColor="#347A3D"
            maskColor="rgba(23, 68, 34, 0.14)"
          />
        </ReactFlow>
      </div>
    </div>
  );
}
