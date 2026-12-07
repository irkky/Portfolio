/*! Line loop adapted from React Bits Logo Loop by David Haz. License: /licenses/react-bits-gooey-nav.txt. */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import "./LogoLoop.css";

interface LogoItem {
  name: string;
  mark: ReactNode;
}

interface LogoLoopProps {
  logos: LogoItem[];
  speed?: number;
}

export default function LogoLoop({ logos, speed = 28 }: LogoLoopProps) {
  const windowRef = useRef<HTMLDivElement>(null);
  const firstSet = useRef<HTMLUListElement>(null);
  const [distance, setDistance] = useState(0);
  const [copies, setCopies] = useState(2);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);

  useLayoutEffect(() => {
    const viewport = windowRef.current;
    const sequence = firstSet.current;
    if (!viewport || !sequence) return;

    const measure = () => {
      const length = sequence.getBoundingClientRect().width;
      if (length <= 0) return;
      setDistance(length);
      setCopies(Math.max(2, Math.ceil(viewport.clientWidth / length) + 1));
    };
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(sequence);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const viewport = windowRef.current;
    if (!viewport) return;

    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  const timing = {
    "--logo-loop-shift": `-${distance}px`,
    "--logo-loop-duration": `${distance / speed}s`,
  } as CSSProperties;

  return (
    <section className="logo-loop" aria-label="Technology logos">
      <div
        ref={windowRef}
        className="logo-loop-window"
        data-playing={visible && !paused && distance > 0}
        style={timing}
      >
        <div className="logo-loop-track">
          {Array.from({ length: copies }, (_, copy) => (
            <ul key={copy} ref={copy === 0 ? firstSet : undefined} className="logo-loop-set" aria-hidden={copy > 0 || undefined}>
              {logos.map(({ name, mark }) => (
                <li key={name} className="logo-loop-item">
                  {mark}
                  <span>{name}</span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      <button
        type="button"
        className="logo-loop-pause"
        aria-label="Pause logo animation"
        aria-pressed={paused}
        title={paused ? "Resume logo animation" : "Pause logo animation"}
        onClick={() => setPaused(current => !current)}
      >
        {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
      </button>
    </section>
  );
}
