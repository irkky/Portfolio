import { useReducedMotion } from "framer-motion";
import { useId, useLayoutEffect, useRef } from "react";
import { Link } from "wouter";
import { scrollToPosition } from "@/lib/utils";
import "./GooeyNav.css";

interface GooeyNavProps {
  items: { href: string; label: string }[];
  location: string;
  activeHref?: string;
}

const droplets = [
  { offset: -1, size: 15, delay: 0 },
  { offset: 1, size: 16, delay: 12 },
  { offset: -.7, size: 12, delay: 45 },
  { offset: .75, size: 12, delay: 62 },
  { offset: -.45, size: 15, delay: 90 },
  { offset: .5, size: 13, delay: 115 },
  { offset: -.22, size: 12, delay: 135 },
];

export default function GooeyNav({ items, location, activeHref }: GooeyNavProps) {
  const filterId = useId();
  const reducedMotion = useReducedMotion();
  const listRef = useRef<HTMLUListElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const previousHref = useRef<string>();
  const animations = useRef<Animation[]>([]);

  useLayoutEffect(() => () => {
    animations.current.forEach(animation => animation.cancel());
  }, []);

  useLayoutEffect(() => {
    const list = listRef.current;
    const layer = layerRef.current;
    const pill = pillRef.current;
    if (!list || !layer || !pill) return;

    const activeLink = list.querySelector<HTMLAnchorElement>('[aria-current="page"]');
    const lastHref = previousHref.current;
    previousHref.current = activeHref;
    let geometry = "";

    const positionPill = (animate: boolean) => {
      const target = activeLink?.getBoundingClientRect();
      const origin = layer.getBoundingClientRect();
      const nextGeometry = target
        ? [target.left - origin.left, target.top - origin.top, target.width, target.height].join(",")
        : "hidden";
      if (geometry === nextGeometry) return;
      geometry = nextGeometry;
      const current = pill.getBoundingClientRect();
      const wasVisible = !pill.hidden;
      animations.current.forEach(animation => animation.cancel());
      animations.current = [];

      if (!target?.width) {
        pill.hidden = true;
        return;
      }

      const left = target.left - origin.left;
      const top = target.top - origin.top;
      const to = `translate(${left}px, ${top}px)`;
      pill.hidden = false;
      pill.style.width = `${target.width}px`;
      pill.style.height = `${target.height}px`;
      pill.style.transform = to;

      if (!animate || !wasVisible || !current.width) return;

      const fromLeft = current.left - origin.left;
      const fromTop = current.top - origin.top;
      const from = `translate(${fromLeft}px, ${fromTop}px)`;
      const duration = 510;
      animations.current.push(pill.animate([
        { transform: `${from} scaleX(${current.width / target.width})`, offset: 0 },
        { transform: `translate(${fromLeft + (left - fromLeft) * .53}px, ${top}px) scale(1.14, .83)`, offset: .42 },
        { transform: `${to} scale(.96, 1.06)`, offset: .82 },
        { transform: to, offset: 1 },
      ], { duration, easing: "cubic-bezier(.4,.05,.28,1)" }));

      const startX = fromLeft + current.width / 2;
      const endX = left + target.width / 2;
      const centerY = top + target.height / 2;
      const spots = layer.querySelectorAll<HTMLElement>(".gooey-nav-droplet");
      spots.forEach((spot, index) => {
        const { offset, size, delay } = droplets[index];
        const point = (x: number, y: number, scale = 1) =>
          `translate(${x - size / 2}px, ${y - size / 2}px) scale(${scale})`;
        const distance = endX - startX;
        animations.current.push(spot.animate([
          { transform: point(startX + distance * .05, centerY + offset * 8, .6), opacity: 1 },
          { transform: point(startX + distance * .39, centerY + offset * 25), opacity: 1, offset: .38 },
          { transform: point(endX - distance * .13, centerY + offset * 16), opacity: 1, offset: .75 },
          { transform: point(endX, centerY + offset * 5, .35), opacity: 0 },
        ], { delay, duration, easing: "cubic-bezier(.3,.55,.35,1)" }));
      });
    };

    positionPill(Boolean(lastHref && lastHref !== activeHref && !reducedMotion));

    if (!activeLink) return;
    const layoutObserver = new ResizeObserver(() => positionPill(false));
    layoutObserver.observe(list);
    list.querySelectorAll("a").forEach(link => layoutObserver.observe(link));
    return () => layoutObserver.disconnect();
  }, [activeHref, reducedMotion]);

  return (
    <div className="gooey-nav">
      <svg className="gooey-nav-filter" aria-hidden="true" focusable="false">
        <defs>
          <filter id={filterId} x="-15%" y="-90%" width="130%" height="280%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="2.7" />
            <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" result="goo" />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>
      <div className="gooey-nav-layer" ref={layerRef} aria-hidden="true" style={{ filter: `url("#${filterId}")` }}>
        <span className="gooey-nav-pill" ref={pillRef} hidden />
        {droplets.map(({ size, delay }) => (
          <span className="gooey-nav-droplet" key={delay} style={{ width: size, height: size }} />
        ))}
      </div>
      <ul className="gooey-nav-links" ref={listRef}>
        {items.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={activeHref === href ? "page" : undefined}
              onClick={(event) => {
                if (location === href && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) {
                  scrollToPosition(0);
                }
              }}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
