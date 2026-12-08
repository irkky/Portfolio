import { useEffect, useRef } from "react";

// Adapted from React Bits Text Pressure by David Haz (MIT + Commons Clause).
// Source: https://github.com/DavidHDev/react-bits/blob/main/src/ts-default/TextAnimations/TextPressure/TextPressure.tsx
// License: /licenses/react-bits-gooey-nav.txt
const text = "RISHABH.";

export default function SignatureTextPressure() {
  const wordmarkRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wordmark = wordmarkRef.current;
    if (!wordmark) return;
    const glyphs = Array.from(wordmark.querySelectorAll<HTMLElement>(".signature-glyph"));
    const pointerMedia = window.matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");
    let frame = 0;

    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      glyphs.forEach(glyph => glyph.style.removeProperty("--glyph-pressure"));
    }

    const onPointerMove = (event: PointerEvent) => {
      if (!pointerMedia.matches || event.pointerType !== "mouse") return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const radius = wordmark.clientWidth * 0.34;
        const pressure = glyphs.map(glyph => {
          const cell = glyph.parentElement?.getBoundingClientRect();
          if (!cell) return 0;
          const distance = Math.hypot(event.clientX - (cell.left + cell.width / 2), event.clientY - (cell.top + cell.height / 2));
          return Math.max(0, 1 - distance / Math.max(1, radius));
        });
        glyphs.forEach((glyph, index) => glyph.style.setProperty("--glyph-pressure", pressure[index].toFixed(3)));
        frame = 0;
      });
    };

    wordmark.addEventListener("pointermove", onPointerMove);
    wordmark.addEventListener("pointerleave", reset);
    wordmark.addEventListener("pointercancel", reset);
    pointerMedia.addEventListener("change", reset);
    return () => {
      wordmark.removeEventListener("pointermove", onPointerMove);
      wordmark.removeEventListener("pointerleave", reset);
      wordmark.removeEventListener("pointercancel", reset);
      pointerMedia.removeEventListener("change", reset);
      reset();
    };
  }, []);

  return (
    <div className="signature-wordmark" ref={wordmarkRef}>
      <p className="sr-only">{text}</p>
      <div className="signature-letter-grid" aria-hidden="true">
        {Array.from(text, (character, index) => (
          <span className="signature-letter-cell" key={index}><span className="signature-glyph">{character}</span></span>
        ))}
      </div>
    </div>
  );
}
