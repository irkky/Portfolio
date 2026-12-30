import { useEffect, useRef, useState } from "react";
import { Expand, Images, Play, SplitSquareHorizontal, Waypoints } from "lucide-react";
import type { Project } from "@/data/projects";
import ProjectIllustration, { projectMedia } from "./ProjectIllustration";
import ProjectMediaGallery from "./ProjectMediaGallery";
import "./ProjectMedia.css";

type Connection = EventTarget & { saveData?: boolean };

// Only one card can own playback, even when the grid moves under the cursor.
let stopPreview: (() => void) | undefined;

function HoverPreview({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const video = ref.current;
    const card = video?.closest<HTMLElement>(".project-card");
    if (!video || !card) return;
    const allowed = matchMedia("(min-width: 768px) and (hover: hover) and (pointer: fine) and (not (any-pointer: coarse)) and (prefers-reduced-motion: no-preference)");
    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    let timer: number | undefined;
    const stop = () => {
      clearTimeout(timer);
      if (stopPreview === stop) stopPreview = undefined;
      video.pause();
      video.classList.remove("playing");
    };
    const enter = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !allowed.matches || connection?.saveData) return;
      stopPreview?.();
      stopPreview = stop;
      timer = window.setTimeout(() => {
        if (document.hidden || !card.matches(":hover") || document.querySelector('[role="dialog"]')) return stop();
        if (!video.src) video.src = src;
        video.currentTime = 0;
        video.muted = true;
        void video.play().catch(stop);
      }, 350);
    };
    const monitor = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) stop(); });
    monitor.observe(video);
    card.addEventListener("pointerenter", enter);
    card.addEventListener("pointerleave", stop);
    card.addEventListener("pointercancel", stop);
    card.addEventListener("click", stop);
    document.addEventListener("visibilitychange", stop);
    allowed.addEventListener("change", stop);
    connection?.addEventListener("change", stop);
    return () => {
      stop();
      monitor.disconnect();
      card.removeEventListener("pointerenter", enter);
      card.removeEventListener("pointerleave", stop);
      card.removeEventListener("pointercancel", stop);
      card.removeEventListener("click", stop);
      document.removeEventListener("visibilitychange", stop);
      allowed.removeEventListener("change", stop);
      connection?.removeEventListener("change", stop);
    };
  }, [src]);

  return <>
    <video ref={ref} muted loop playsInline preload="none" aria-hidden="true" className="media-preview"
      onPlaying={event => { if (!event.currentTarget.paused) event.currentTarget.classList.add("playing"); }}
      onTimeUpdate={({ currentTarget }) => {
        if (bar.current && currentTarget.duration) bar.current.style.transform = `scaleX(${currentTarget.currentTime / currentTarget.duration})`;
      }} />
    <span ref={bar} className="media-progress" />
  </>;
}

export default function ProjectArtwork({ project, expandable = false, paused = false }: {
  project: Project; expandable?: boolean; paused?: boolean;
}) {
  const [failedImage, setFailedImage] = useState("");
  const [open, setOpen] = useState(false);
  const items = projectMedia(project);
  const video = items.find(item => item.type === "video");
  const comparison = items.some(item => item.type === "comparison");
  const hasPoster = project.image && project.image !== failedImage;
  const Badge = comparison ? SplitSquareHorizontal : video ? Play : hasPoster ? Images : Waypoints;
  const cover = <>
    {hasPoster ? <img src={project.image} alt={project.imageLabel || (items[0].type === "image" ? items[0].caption : project.title)}
      loading="lazy" decoding="async" onError={() => setFailedImage(project.image)} className="media-poster" />
      : <ProjectIllustration project={project} />}
    {!expandable && !paused && video && <HoverPreview src={video.src} />}
    <span className="media-badge"><Badge size={14} aria-hidden="true" />
      {comparison ? "Before & after" : video ? "Video preview" : hasPoster ? project.imageLabel || "Screenshot" : "Workflow illustration"}
    </span>
    <span className="media-count" aria-hidden="true">{expandable ? <Expand size={16}/> : <Images size={14}/>} {items.length > 1 && items.length}</span>
  </>;

  if (!expandable) return <div className="project-cover">{cover}</div>;
  return <>
    <button type="button" className="project-cover media-open" aria-label={`Open gallery for ${project.title}`} aria-haspopup="dialog"
      onClick={() => setOpen(true)}>{cover}</button>
    {open && <ProjectMediaGallery key={project.id} project={project} items={items} onClose={() => setOpen(false)} />}
  </>;
}
