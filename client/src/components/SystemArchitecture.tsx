import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, Blocks, BrainCircuit, Database, Layers3, Monitor, Server, Cpu } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { Background, Controls, Handle, MarkerType, Position, ReactFlow, type Edge, type Node, type NodeProps } from "@xyflow/react";
import { useIsMobile } from "@/hooks/use-mobile";
import type { ArchitectureComponent, ProjectArchitecture } from "@/data/projectArchitectures";
import "@xyflow/react/dist/style.css";
import "./SystemArchitecture.css";

const roleIcons = {
  interface: Monitor,
  service: Server,
  processing: Blocks,
  model: BrainCircuit,
  data: Database,
  output: Layers3,
  hardware: Cpu,
};

type TechnologyNode = Node<{
  component: ArchitectureComponent;
  active: boolean;
  visible: boolean;
  compact: boolean;
  select: (id: string) => void;
}, "technology">;

function TechnologyCard({ id, data }: NodeProps<TechnologyNode>) {
  const { component, active, compact, visible, select } = data;
  const Icon = roleIcons[component.role];
  return (
    <>
      <Handle type="target" position={compact ? Position.Top : Position.Left} isConnectable={false} />
      <button
        type="button"
        className="architecture-node nodrag nopan"
        data-role={component.role}
        data-related={visible}
        aria-pressed={active}
        onClick={() => select(id)}
      >
        <span className="architecture-icon"><Icon size={17} aria-hidden /></span>
        <span><strong>{component.name}</strong><small>{component.technology}</small></span>
      </button>
      <Handle type="source" position={compact ? Position.Bottom : Position.Right} isConnectable={false} />
    </>
  );
}

const nodeTypes = { technology: TechnologyCard };
const wideFit = { padding: "24px", maxZoom: 1 } as const;
const compactFit = { padding: { top: "16px", bottom: "68px", left: "10px", right: "10px" }, maxZoom: 1 } as const;
const edgeMarker = { type: MarkerType.ArrowClosed, width: 14, height: 14, color: "var(--architecture-arrow)" };

export default function SystemArchitecture({ architecture, repository, title }: {
  architecture: ProjectArchitecture;
  repository: string;
  title: string;
}) {
  const { components, connections, branch } = architecture;
  const [selected, setSelected] = useState(() => Object.keys(components)[0]);
  const compact = useIsMobile();
  const fitOptions = compact ? compactFit : wideFit;
  const reducedMotion = useReducedMotion();
  const component = components[selected];
  const adjacent = connections.filter(([from, to]) => from === selected || to === selected);
  const related = new Set([selected, ...adjacent.flatMap(([from, to]) => [from, to])]);
  const stageCount = 1 + Math.max(...Object.values(components).map(({ position }) => position[0]));
  const nodes: TechnologyNode[] = Object.entries(components).map(([id, item]) => {
    const [stage, lane] = item.position;
    return {
      id,
      type: "technology",
      position: compact ? { x: lane * 145, y: stage * 100 } : { x: stage * 226, y: lane * 122 },
      data: { component: item, active: id === selected, visible: related.has(id), compact, select: setSelected },
    };
  });
  const edges: Edge[] = connections.map(([source, target, label]) => ({
    id: `${source}-${target}`,
    source,
    target,
    ariaLabel: `${components[source].name} to ${components[target].name}. ${label}`,
    type: "default",
    animated: !reducedMotion && (source === selected || target === selected),
    markerEnd: edgeMarker,
  }));
  const Icon = roleIcons[component.role];

  return (
    <div className="architecture-explorer">
      <div className="architecture-toolbar">
        <p>Select a component to see how it fits into the system.</p>
      </div>
      <div className="architecture-canvas" style={compact ? { height: 100 * stageCount + 64 } : undefined}>
        <ReactFlow
          key={compact ? "vertical" : "horizontal"}
          aria-label={`${title} architecture diagram`}
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={fitOptions}
          minZoom={0.25}
          maxZoom={1.65}
          nodesDraggable={false}
          nodesConnectable={false}
          nodesFocusable={false}
          edgesFocusable={false}
          elementsSelectable={false}
          zoomOnScroll={false}
          zoomOnDoubleClick={false}
          preventScrolling={false}
        >
          <Background gap={20} size={1.25} />
          <Controls showInteractive={false} position="bottom-left" orientation="horizontal" fitViewOptions={fitOptions} />
        </ReactFlow>
      </div>
      <div className="architecture-inspector">
        <div className="architecture-detail">
          <div className="architecture-detail-heading" aria-live="polite" aria-atomic="true">
            <span className="architecture-icon" data-role={component.role}><Icon size={20} aria-hidden /></span>
            <div><h3>{component.name}</h3><p>{component.technology}</p></div>
          </div>
          <p className="architecture-description">{component.description}</p>
          <a href={`${repository}/blob/${branch}/${component.source}`} target="_blank" rel="noopener noreferrer">View implementation <ArrowUpRight size={14} aria-hidden /></a>
        </div>
        <div className="architecture-connections">
          <h4>Connections</h4>
          <ul>
            {adjacent.map(([from, to, label]) => (
              <li key={`${from}-${to}`}>
                <ArrowDownRight size={14} aria-hidden />
                <span><strong>{components[from].name} → {components[to].name}</strong><small>{label}</small></span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
