import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { sectionActivationLine } from "@/lib/portfolioSections";
import "./ScrollNavigation.css";

type Section = { id: string; label: string; element: HTMLElement };
const progressSpring = { stiffness: 220, damping: 36, mass: 0.45 };

export default function ScrollNavigation({ contentRef }: { contentRef: RefObject<HTMLElement> }) {
  const [sections, setSections] = useState<Section[]>([]);
  const [active, setActive] = useState("");
  const [percent, setPercent] = useState(0);
  const activeRef = useRef("");
  const layout = useRef({ starts: [] as { id: string; top: number }[], maxScroll: 0, activationLine: 0 });
  const { scrollY, scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, progressSpring);
  const reducedMotion = useReducedMotion();
  const progress = reducedMotion ? scrollYProgress : smoothProgress;

  function updateActive(y: number) {
    const { starts, maxScroll, activationLine } = layout.current;
    const atEnd = maxScroll > 0 && y >= maxScroll - 2;
    const next = (atEnd ? starts.at(-1) : starts.findLast(section => section.top <= y + activationLine))?.id
      ?? starts[0]?.id ?? "";
    if (next === activeRef.current) return;
    activeRef.current = next;
    setActive(next);
  }

  useMotionValueEvent(scrollY, "change", updateActive);
  useMotionValueEvent(scrollYProgress, "change", value => setPercent(Math.round(value * 100)));

  useLayoutEffect(() => {
    const main = contentRef.current;
    if (!main) return;
    const targets = Array.from(main.querySelectorAll<HTMLElement>("[data-scroll-section][id]")).map(element => ({
      id: element.id,
      label: element.dataset.scrollSection || element.getAttribute("aria-label") || element.id,
      element,
    }));
    if (!targets.length) return;
    setSections(targets);

    function measure(initial = false) {
      const y = window.scrollY;
      const viewportHeight = window.innerHeight;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - viewportHeight);
      layout.current = {
        starts: targets.map(({ id, element }) => ({ id, top: element.getBoundingClientRect().top + y })),
        maxScroll,
        activationLine: sectionActivationLine(viewportHeight),
      };
      const ratio = maxScroll ? Math.min(1, Math.max(0, y / maxScroll)) : 0;
      scrollYProgress.set(ratio);
      if (initial) smoothProgress.jump(ratio);
      updateActive(y);
    }

    let frame = 0;
    function scheduleMeasure() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => measure());
    }

    measure(true);
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(scheduleMeasure) : undefined;
    observer?.observe(document.body);
    targets.forEach(({ element }) => observer?.observe(element));
    window.addEventListener("resize", scheduleMeasure, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", scheduleMeasure);
    };
  }, [contentRef, scrollYProgress, smoothProgress]);

  if (!sections.length) return null;
  const activeIndex = sections.findIndex(({ id }) => id === active);

  return (
    <div className="scroll-indicator">
      <div className="scroll-indicator-meter" role="progressbar" aria-label="Page scroll progress"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
        <span className="scroll-indicator-percent" aria-hidden="true">{percent}%</span>
        <div className="scroll-indicator-track" aria-hidden="true">
          <motion.div className="scroll-indicator-fill scroll-indicator-fill-vertical" style={{ scaleY: progress }} />
          <motion.div className="scroll-indicator-fill scroll-indicator-fill-horizontal" style={{ scaleX: progress }} />
        </div>
      </div>
      <nav className="scroll-indicator-nav" aria-label="On this page">
        {sections.map(({ id, label }, index) => (
          <a key={id} className="scroll-indicator-marker" href={`#${id}`} aria-label={label}
            aria-current={index === activeIndex ? "location" : undefined}
            data-reached={index <= activeIndex || undefined}>
            <span className="scroll-indicator-dot" aria-hidden="true" />
            <span className="scroll-indicator-tooltip" aria-hidden="true">{label}</span>
          </a>
        ))}
      </nav>
      <span className="scroll-indicator-caption" aria-hidden="true">Scroll</span>
    </div>
  );
}
