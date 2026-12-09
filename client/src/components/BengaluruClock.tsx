import { useEffect, useRef, useState } from "react";
import "./BengaluruClock.css";

const timeZone = "Asia/Kolkata";
const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});
const yearFormat = new Intl.DateTimeFormat("en-GB", { timeZone, year: "numeric" });

export function bengaluruYear(date: Date) {
  return yearFormat.format(date);
}

function FlipDigit({ digit, previous }: { digit: string; previous?: string }) {
  const flipping = previous !== undefined && previous !== digit;
  return (
    <span className="nav-clock-digit" data-digit={digit}>
      <span className="nav-clock-glyph">{digit}</span>
      {flipping && (
        <span className="nav-clock-flaps" key={`${previous}-${digit}`}>
          <span className="nav-clock-half nav-clock-bottom"><span className="nav-clock-glyph">{previous}</span></span>
          <span className="nav-clock-half nav-clock-top nav-clock-top-fold"><span className="nav-clock-glyph">{previous}</span></span>
          <span className="nav-clock-half nav-clock-bottom nav-clock-bottom-fold"><span className="nav-clock-glyph">{digit}</span></span>
        </span>
      )}
    </span>
  );
}

export default function BengaluruClock({ onYearChange }: { onYearChange: (year: string) => void }) {
  const clockRef = useRef<HTMLDivElement>(null);
  const [{ now, previous }, setClock] = useState<{ now: Date; previous?: Date }>(() => ({ now: new Date() }));
  const year = bengaluruYear(now);

  useEffect(() => onYearChange(year), [year, onYearChange]);

  useEffect(() => {
    const clock = clockRef.current;
    if (!clock) return;
    let visible = !("IntersectionObserver" in window);
    let timer: number | undefined;

    const update = () => {
      window.clearTimeout(timer);
      if (!visible || document.hidden) return;
      const instant = new Date();
      setClock(state => {
        const secondsElapsed = Math.floor(instant.getTime() / 1000) - Math.floor(state.now.getTime() / 1000);
        return secondsElapsed === 0 ? state : { now: instant, previous: secondsElapsed === 1 ? state.now : undefined };
      });
      timer = window.setTimeout(update, 1000 - instant.getMilliseconds());
    };
    const observer = "IntersectionObserver" in window ? new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }) : null;

    observer?.observe(clock);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      observer?.disconnect();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const localTime = timeFormat.format(now);
  const previousTime = previous && timeFormat.format(previous);
  return (
    <div className="nav-clock" ref={clockRef}>
      <time className="nav-clock-time" dateTime={now.toISOString()}>
        <span className="sr-only">Bengaluru time {localTime}</span>
        <span className="nav-clock-display" aria-hidden="true">
          {localTime.split("").map((character, index) => character === ":"
            ? <span className="nav-clock-colon" key={index}>:</span>
            : <FlipDigit key={index} digit={character} previous={previousTime?.[index]} />)}
        </span>
      </time>
    </div>
  );
}
