import { memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowLeft } from "lucide-react";
import { projects, type Project } from "@/data/projects";
import { clusters, position, relatedProjects, type Point } from "@/lib/projectConstellation";
import ConstellationPreview from "./ConstellationPreview";
import "./ProjectConstellation.css";

interface Props {
  matches: Project[];
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  onOpen: (project: Project) => void;
  paused: boolean;
}

const compactQuery = "(max-width: 899px)";
const place = ([x, y]: Point): CSSProperties => ({ left: x + "%", top: y + "%" });
const compactTitle = (title: string) => title.split(" — ")[0];

// A seeded sky stays put when hovering or filtering. Only the dust layer moves.
const Sky = memo(function Sky() {
  let seed = 4909;
  const random = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
  return (
    <svg className="sky-dust" aria-hidden="true" width="100%" height="100%">
      {Array.from({ length: 400 }, (_, i) => (
        <circle key={i} cx={random() * 100 + "%"} cy={random() * 100 + "%"}
          r={.35 + random() ** 4 * 1.05} opacity={.12 + random() * .55}
          className={i % 9 === 0 ? "sky-twinkle" : undefined}
          style={{ animationDelay: -random() * 6 + "s" }} />
      ))}
    </svg>
  );
});

export default function ProjectConstellation({ matches, selectedId, onSelect, onOpen, paused }: Props) {
  const [compact, setCompact] = useState(() => matchMedia(compactQuery).matches);
  const [hidden, setHidden] = useState(document.hidden);
  const [hovered, setHovered] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const chart = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const focusTarget = useRef<string | null>(null);
  const inView = useInView(root);
  const reduced = useReducedMotion();
  const resting = reduced || paused || !inView || hidden;

  useEffect(() => {
    const query = matchMedia(compactQuery);
    const resize = () => setCompact(query.matches);
    const visibility = () => setHidden(document.hidden);
    query.addEventListener("change", resize);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      query.removeEventListener("change", resize);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  const groups = Object.keys(clusters).filter(category => matches.some(p => p.category === category));
  const selected = matches.find(p => p.id === selectedId) ?? matches[0];
  const overview = compact && groups.length > 1 && selectedId === null;
  const stars = compact ? matches.filter(p => p.category === selected.category) : matches;
  const active = stars.find(p => p.id === hovered) ?? selected;
  const links = relatedProjects(active, stars);
  const source = position(active, compact);
  const size = projects.filter(p => p.category === selected.category).length;
  const chartHeight = overview ? 340 : Math.max(238, Math.ceil(size / 2) * 104);

  useLayoutEffect(() => {
    if (!focusTarget.current) return;
    const button = chart.current?.querySelector<HTMLButtonElement>(focusTarget.current);
    focusTarget.current = null;
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [selected.id, overview]);

  const visit = (project: Project) => {
    setHovered(null);
    focusTarget.current = '[data-star="' + project.id + '"]';
    onSelect(project.id);
  };

  function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
    const origin = event.target as HTMLElement;
    const directions: Record<string, Point> = {
      ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    };
    if (!directions[event.key] || !origin.matches(".sky-node")) return;
    event.preventDefault();
    const [dx, dy] = directions[event.key];
    const targets = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(".sky-node"));
    const cost = (node: HTMLElement) => {
      const x = node.offsetLeft - origin.offsetLeft;
      const y = node.offsetTop - origin.offsetTop;
      const forward = x * dx + y * dy;
      return forward > 0 ? forward + 2 * Math.abs(x * dy - y * dx) : Infinity;
    };
    const next = targets.sort((a, b) => cost(a) - cost(b))[0];
    if (Number.isFinite(cost(next))) next.focus();
  }

  return (
    <div ref={root} className="project-constellation" data-resting={!!resting}>
      <div className="sky-toolbar">
        {overview ? <span>Choose a category to explore its projects</span> : <>
          {compact && groups.length > 1 ? (
            <button type="button" onClick={() => {
              focusTarget.current = '[data-cluster="' + selected.category + '"]';
              setHovered(null);
              onSelect(null);
            }} aria-label="Back to all constellations"><ArrowLeft size={16} aria-hidden /> {clusters[selected.category].label}</button>
          ) : <span>{compact ? clusters[selected.category].label : "Select a star to explore a project"}</span>}
          {!compact && <span className="sky-key"><i aria-hidden /> Case study <i aria-hidden /> Shared technology</span>}
          <button type="button" onClick={() => {
            preview.current?.focus({ preventScroll: true });
            preview.current?.scrollIntoView({ block: "nearest", behavior: reduced ? "instant" : "smooth" });
          }}>Preview <ArrowDown size={14} aria-hidden /></button>
        </>}
      </div>
      <div ref={chart} className="sky-chart" role="group" aria-label={overview ? "Project categories" : "Project stars"}
        onKeyDown={moveFocus}
        style={compact ? { height: chartHeight } : undefined}
        onPointerMove={event => {
          if (resting || compact || event.pointerType !== "mouse") return;
          const box = event.currentTarget.getBoundingClientRect();
          event.currentTarget.style.setProperty("--dust-x", (0.5 - (event.clientX - box.left) / box.width) * 12 + "px");
          event.currentTarget.style.setProperty("--dust-y", (0.5 - (event.clientY - box.top) / box.height) * 12 + "px");
        }}
        onPointerLeave={event => {
          event.currentTarget.style.removeProperty("--dust-x");
          event.currentTarget.style.removeProperty("--dust-y");
          setHovered(null);
        }}>
        <Sky />
        {overview ? groups.map(category => {
          const group = matches.filter(p => p.category === category);
          return (
            <button type="button" key={category} className="sky-node sky-cluster" data-cluster={category}
              style={place(clusters[category].mobile)} onClick={() => visit(group[0])}>
              <span className="sky-core" aria-hidden />
              <span className="sky-label">{clusters[category].label}
                <small>{group.length} {group.length === 1 ? "project" : "projects"}</small>
              </span>
            </button>
          );
        }) : <>
          <svg className="sky-links" width="100%" height="100%" aria-hidden="true">
            {links.map(({ project }) => {
              const [x, y] = position(project, compact);
              return <line key={active.id + "-" + project.id} x1={source[0] + "%"} y1={source[1] + "%"}
                x2={x + "%"} y2={y + "%"} pathLength={1} />;
            })}
          </svg>
          {!compact && groups.map(category => (
            <span key={category} aria-hidden className="sky-heading" style={place(clusters[category].heading)}>
              {clusters[category].label}
            </span>
          ))}
          {stars.map((project, index) => (
            <button key={project.id} type="button" className="sky-node" data-star={project.id}
              data-featured={!!project.slug} data-lit={project.id === active.id}
              data-linked={links.some(link => link.project.id === project.id)}
              style={{ ...place(position(project, compact)), animationDelay: index * 480 / stars.length + "ms" }}
              aria-label={project.title + ", " + project.category + (project.slug ? ", case study" : "")}
              aria-pressed={selected.id === project.id} aria-controls="sky-preview"
              onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(project.id); }}
              onPointerLeave={() => setHovered(null)}
              onFocus={event => { if (event.currentTarget.matches(":focus-visible")) setHovered(project.id); }}
              onBlur={() => setHovered(null)}
              onClick={() => onSelect(project.id)}>
              <span className="sky-core" aria-hidden />
              <span className="sky-label">{compactTitle(project.title)}</span>
            </button>
          ))}
        </>}
      </div>
      {!overview && <>
        <span className="sr-only" role="status">{selected.title} selected. Preview below the chart.</span>
        <div ref={preview} tabIndex={-1} className="sky-preview-slot">
          <ConstellationPreview key={selected.id} project={selected} matches={matches} onVisit={visit} onOpen={onOpen} />
        </div>
      </>}
    </div>
  );
}
