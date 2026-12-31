import { useState } from "react";
import { ArrowRight, ArrowUpRight, ChevronDown, ChevronUp } from "lucide-react";
import type { Project } from "@/data/projects";
import { clusters, relatedProjects } from "@/lib/projectConstellation";
import ProjectIllustration from "./ProjectIllustration";

interface Props {
  project: Project;
  matches: Project[];
  onVisit: (project: Project) => void;
  onOpen: (project: Project) => void;
}

export default function ConstellationPreview({ project, matches, onVisit, onOpen }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [failed, setFailed] = useState(false);
  const related = relatedProjects(project, matches);
  return (
    <section className="sky-preview" aria-labelledby="sky-preview-title" id="sky-preview">
      <div className="sky-cover">
        {project.image && !failed
          ? <img src={project.image} alt={project.imageLabel ?? project.title} onError={() => setFailed(true)} />
          : <ProjectIllustration project={project} />}
      </div>
      <div className="sky-summary">
        <p className="case-label">{clusters[project.category]?.label ?? project.category}</p>
        <h3 id="sky-preview-title">{project.title}</h3>
        <p className="text-sm text-body leading-relaxed">{project.description}</p>
        <ul className="flex flex-wrap gap-1.5 my-4" aria-label="Technologies">
          {project.technologies.map(tag => <li key={tag} className="project-chip rounded-full px-2 py-1 text-xs">{tag}</li>)}
        </ul>
        <button type="button" aria-haspopup="dialog" className="project-button project-button-primary" onClick={() => onOpen(project)}>
          View details <ArrowUpRight size={16} aria-hidden />
        </button>
      </div>
      <div className="sky-related">
        <h4 className="case-label">Related projects</h4>
        {!related.length && <p className="mt-3 text-sm text-muted-foreground">No other matching projects share this stack.</p>}
        <ul id="sky-neighbors">
          {(expanded ? related : related.slice(0, 3)).map(({ project: neighbor, shared }) => (
            <li key={neighbor.id}>
              <button type="button" onClick={() => onVisit(neighbor)}>
                <span>{neighbor.title}<small>{shared.join(" · ")}</small></span>
                <ArrowRight size={15} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        {related.length > 3 && (
          <button type="button" aria-expanded={expanded} aria-controls="sky-neighbors"
            className="inline-link inline-flex items-center gap-1 min-h-11 text-sm" onClick={() => setExpanded(!expanded)}>
            {expanded ? <>Show less <ChevronUp size={15} aria-hidden /></>
              : <>Show all {related.length} <ChevronDown size={15} aria-hidden /></>}
          </button>
        )}
      </div>
    </section>
  );
}
