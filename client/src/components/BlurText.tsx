/*! Word reveal adapted from React Bits Blur Text by David Haz. License: /licenses/react-bits-gooey-nav.txt. */
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import "./BlurText.css";

interface BlurTextProps {
  as: "h1" | "h2" | "h3";
  text: string;
  className?: string;
  id?: string;
  paused?: boolean;
  accent?: { text: string; className: string };
}

export default function BlurText({ as: Heading, text, className, id, accent, paused = false }: BlurTextProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fullText = accent ? `${text} ${accent.text}` : text;

  useLayoutEffect(() => {
    const heading = headingRef.current;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!heading || preference.matches || !("IntersectionObserver" in window)) return;
    heading.dataset.blurText = "pending";
    if (paused) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting || preference.matches) return;
      heading.dataset.blurText = "revealing";
      observer.disconnect();
    }, { threshold: 0.2, rootMargin: "-64px 0px 0px" });

    function respectPreference() {
      if (!preference.matches || !heading) return;
      observer.disconnect();
      delete heading.dataset.blurText;
    }

    observer.observe(heading);
    preference.addEventListener("change", respectPreference);
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", respectPreference);
    };
  }, [paused]);

  let wordIndex = 0;
  const words = (value: string) => value.split(/(\s+)/).map((piece, index) =>
    piece.trim() ? (
      <span key={index} className="blur-text-word" style={{ "--blur-text-order": wordIndex++ } as CSSProperties}>
        {piece}
      </span>
    ) : piece
  );

  return (
    <Heading
      ref={headingRef}
      id={id}
      className={className}
      aria-label={fullText}
      onAnimationEnd={(event) => {
        const last = event.currentTarget.lastElementChild;
        if (event.target === (accent ? last?.lastElementChild : last) && event.animationName === "blur-text-reveal") {
          delete event.currentTarget.dataset.blurText;
        }
      }}
    >
      {words(text)}
      {accent && <> <span className={accent.className}>{words(accent.text)}</span></>}
    </Heading>
  );
}
