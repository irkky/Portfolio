import { useState } from "react";
import { ChevronsLeftRight } from "lucide-react";
import type { ProjectMedia } from "@/data/projects";

export default function ProjectComparison({ item, onError }: {
  item: Extract<ProjectMedia, { type: "comparison" }>;
  onError: () => void;
}) {
  const [position, setPosition] = useState(50);
  return <div className="media-compare">
    <img src={item.after} alt="The subject against the replacement background" onError={onError}/>
    <img src={item.before} alt="The same photograph with its original background" onError={onError}
      style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}/>
    <span>Before</span><span>After</span>
    <div className="compare-handle" style={{ left: position + "%" }}><ChevronsLeftRight size={21}/></div>
    <input type="range" min="0" max="100" value={position} aria-label="Compare backgrounds"
      aria-valuetext={`${position}% original, ${100-position}% replacement`}
      onChange={event => setPosition(event.target.valueAsNumber)}/>
  </div>;
}
