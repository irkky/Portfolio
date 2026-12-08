import { useEffect, useRef, useState } from "react";

const timeZone = "Asia/Kolkata";
const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone, weekday: "long", day: "numeric", month: "short",
});
const yearFormat = new Intl.DateTimeFormat("en-GB", { timeZone, year: "numeric" });
const hourMarks = Array.from({ length: 12 }, (_, index) => index * 30);

export function bengaluruYear(date: Date) {
  return yearFormat.format(date);
}

export default function FooterClock({ onYearChange }: { onYearChange: (year: string) => void }) {
  const clockRef = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => new Date());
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
      setNow(instant);
      timer = window.setTimeout(update, 1000 - instant.getMilliseconds());
    };
    const observer = "IntersectionObserver" in window ? new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }) : null;

    observer?.observe(clock.closest("footer") ?? clock);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      observer?.disconnect();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const localTime = timeFormat.format(now);
  const [hours, minutes, seconds] = localTime.split(":").map(Number);
  return (
    <div className="signature-clock" ref={clockRef} role="group" aria-label="Bengaluru local time">
      <div className="signature-clock-face" aria-hidden="true">
        {hourMarks.map(angle => <span className="signature-clock-mark" key={angle} style={{ transform: `rotate(${angle}deg)` }} />)}
        <span className="signature-clock-hand signature-clock-hour" style={{ transform: `rotate(${(hours % 12) * 30 + minutes / 2 + seconds / 120}deg)` }} />
        <span className="signature-clock-hand signature-clock-minute" style={{ transform: `rotate(${minutes * 6 + seconds / 10}deg)` }} />
        <span className="signature-clock-hand signature-clock-second" style={{ transform: `rotate(${seconds * 6}deg)` }} />
        <span className="signature-clock-pin" />
      </div>
      <div className="signature-clock-reading">
        <p className="signature-clock-label">Local time</p>
        <time className="signature-clock-time" dateTime={now.toISOString()}>{localTime}</time>
      </div>
      <div className="signature-clock-details">
        <p className="signature-clock-location">Bengaluru, India</p>
        <p className="signature-clock-date">{dateFormat.format(now)}</p>
        <p className="signature-clock-zone">IST <span aria-hidden="true">·</span> UTC+05:30</p>
      </div>
    </div>
  );
}
