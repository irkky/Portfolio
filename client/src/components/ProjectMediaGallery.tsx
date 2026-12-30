import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight, Play, SplitSquareHorizontal, X, ZoomIn, ZoomOut } from "lucide-react";
import type { Project, ProjectMedia } from "@/data/projects";
import ProjectComparison from "./ProjectComparison";
import ProjectIllustration from "./ProjectIllustration";

type GalleryProps = {
  project: Project;
  items: ProjectMedia[];
  onClose: () => void;
};

function VideoSlide({ item, onError }: {
  item: Extract<ProjectMedia, { type: "video" }>;
  onError: () => void;
}) {
  const player = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  useLayoutEffect(() => {
    const video = player.current!;
    const pauseWhenHidden = () => { if (document.hidden) video.pause(); };
    document.addEventListener("visibilitychange", pauseWhenHidden);
    return () => {
      document.removeEventListener("visibilitychange", pauseWhenHidden);
      video.pause();
    };
  }, []);
  return <>
    <video ref={player} controls={started} tabIndex={started ? 0 : -1} playsInline muted preload="none" poster={item.poster}
      src={item.src} aria-label={item.caption} onError={onError} />
    {!started && <button type="button" className="media-play" aria-label="Play preview" onClick={() => {
      const video = player.current!;
      setStarted(true);
      video.focus();
      void video.play().catch(onError);
    }}><Play fill="currentColor" /></button>}
  </>;
}

function MediaSlide({ project, item, change }: {
  project: Project;
  item: ProjectMedia;
  change: (delta: number) => void;
}) {
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(1);
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const picture = !failed && item.type === "image";

  useLayoutEffect(() => {
    const el = viewport.current;
    if (el) {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
      el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
    }
  }, [zoom]);

  const start = (event: PointerEvent<HTMLDivElement>) => {
    // Reserve drag gestures on sliders and playing videos for their native controls.
    if (event.button !== 0 || !event.isPrimary ||
      (event.target as Element).closest(".media-compare, video[controls], button")) return;
    const el = event.currentTarget;
    el.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, left: el.scrollLeft, top: el.scrollTop };
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || zoom === 1 || !event.isPrimary) return;
    event.currentTarget.scrollLeft = drag.current.left + drag.current.x - event.clientX;
    event.currentTarget.scrollTop = drag.current.top + drag.current.y - event.clientY;
  };
  const end = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !event.isPrimary) return;
    const dx = event.clientX - drag.current.x;
    if (zoom === 1 && Math.abs(dx) > Math.max(48, Math.abs(event.clientY - drag.current.y))) {
      change(dx < 0 ? 1 : -1);
    }
    drag.current = null;
  };
  const onError = () => setFailed(true);

  return <>
    <div className="media-stage">
      <div ref={viewport} className={`media-viewport ${zoom > 1 ? "zoomed" : ""}`}
        tabIndex={zoom > 1 ? 0 : undefined} aria-label={zoom > 1 ? "Pan image with arrow keys" : undefined}
        onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={() => { drag.current = null; }}>
        {failed || item.type === "illustration" ? <ProjectIllustration project={project} />
          : item.type === "comparison" ? <ProjectComparison item={item} onError={onError}/>
          : item.type === "video" ? <VideoSlide item={item} onError={onError}/>
          : <img draggable={false} src={item.src} alt={item.caption} onError={onError}
              style={{ width: zoom * 100 + "%", height: zoom * 100 + "%" }} />}
      </div>
      {picture && <div className="media-zoom">
        <button type="button" aria-label="Zoom out" disabled={zoom === 1} onClick={() => setZoom(zoom - 0.5)}><ZoomOut/></button>
        <output>{zoom * 100}%</output>
        <button type="button" aria-label="Zoom in" disabled={zoom === 3} onClick={() => setZoom(zoom + 0.5)}><ZoomIn/></button>
      </div>}
    </div>
    <p className="media-caption" aria-live="polite">{failed ? "Media unavailable. Showing the workflow illustration." : item.caption}</p>
  </>;
}

function Thumbnail({ project, item }: { project: Project; item: ProjectMedia }) {
  const [failed, setFailed] = useState(false);
  if (failed || item.type === "illustration") return <ProjectIllustration project={project}/>;
  const src = item.type === "video" ? item.poster : item.type === "comparison" ? item.after : item.thumbnail || item.src;
  return <>
    <img src={src} alt="" loading="lazy" onError={() => setFailed(true)}/>
    {item.type === "video" && <Play/>}
    {item.type === "comparison" && <SplitSquareHorizontal/>}
  </>;
}

export default function ProjectMediaGallery({ project, items, onClose }: GalleryProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const change = (delta: number) => setIndex(i => (i + delta + items.length) % items.length);
  useLayoutEffect(() => {
    const el = dialog.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el.showModal();
    return () => {
      el.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  return <dialog ref={dialog} className="media-gallery" role="dialog" aria-label={`${project.title} gallery`}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onKeyDown={event => {
      if ((event.target as HTMLElement).matches("input, video, .zoomed")) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        change(event.key === "ArrowLeft" ? -1 : 1);
      }
    }}>
    <div className="media-header">
      <h2>{project.title}</h2>
      <span aria-live="polite">{items[index].type === "illustration" ? "Workflow" : items[index].type} · {index + 1} / {items.length}</span>
      <button type="button" aria-label="Close gallery" onClick={onClose}><X/></button>
    </div>
    <MediaSlide key={index} item={items[index]} project={project} change={change}/>
    {items.length > 1 && <div className="media-controls">
      <button type="button" aria-label="Previous media" onClick={() => change(-1)}><ChevronLeft/></button>
      <div className="media-thumbnails">
        {items.map((item, i) => <button type="button" key={i} aria-label={`Show ${item.type} ${i+1}`}
          aria-pressed={i===index} onClick={() => setIndex(i)}>
          <Thumbnail item={item} project={project}/>
        </button>)}
      </div>
      <button type="button" aria-label="Next media" onClick={() => change(1)}><ChevronRight/></button>
    </div>}
  </dialog>;
}
