import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import ProjectArtwork from "@/components/ProjectArtwork";
import { projects, type Project } from "@/data/projects";
import { createPortal } from "react-dom";
import { ExternalLink, Github, X, ArrowUpRight, ChevronDown, ChevronUp, LayoutGrid, Orbit } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import AnimatedSection from "@/components/AnimatedSection";
import BlurText from "@/components/BlurText";
import { clearCardLight, trackCardLight } from "@/lib/cardLighting";
import "./Projects.css";

const filters = [
  { id: "all", label: "All Projects" },
  { id: "Web", label: "Web Apps" },
  { id: "GenAI", label: "GenAI" },
  { id: "Computer Vision", label: "Computer Vision" },
  { id: "3D & IoT", label: "3D & IoT" },
  { id: "Web Scraping", label: "Web Scraping" },
];

const INITIAL_PROJECT_COUNT = 6;
const ProjectConstellation = lazy(() => import("@/components/ProjectConstellation"));
const views = [
  { label: "Grid", icon: LayoutGrid },
  { label: "Constellation", icon: Orbit },
] as const;
const visibleCard = { opacity: 1, y: 0 };

export default function Projects() {
  const reducedMotion = useReducedMotion();
  const [activeFilter, setActiveFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [view, setView] = useState<"Grid" | "Constellation">("Grid");
  const [starId, setStarId] = useState<number | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstExtraCardRef = useRef<HTMLElement>(null);
  const focusExtraCard = useRef(false);

  useLayoutEffect(() => {
    if (expanded && focusExtraCard.current) {
      firstExtraCardRef.current?.focus();
      focusExtraCard.current = false;
    } else if (!expanded && document.activeElement === toggleRef.current) {
      toggleRef.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  }, [expanded]);


  useEffect(() => {
    if (!selectedProject) return;

    previouslyFocusedRef.current = document.activeElement as HTMLElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => closeButtonRef.current?.focus(), 0);

    function onKey(e: KeyboardEvent) {
      // A modal <dialog> owns focus and Escape until it returns to details.
      if (modalRef.current?.querySelector("dialog[open]")) return;
      if (e.key === "Escape") {
        setSelectedProject(null);
        return;
      }

      if (e.key !== "Tab" || !modalRef.current) return;
      const focusable = Array.from(
        modalRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocusedRef.current?.focus();
    };
  }, [selectedProject]);

  const handleProjectKeyDown = (event: React.KeyboardEvent<HTMLElement>, project: Project) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setSelectedProject(project);
    }
  };

  const filteredProjects = useMemo(() => projects.filter((project) => {
    const matchesFilter = activeFilter === "all" || project.category === activeFilter;
    const matchesSearch = [project.title, project.description, (project.technologies || []).join(" ")]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  }).sort((a, b) => Number(Boolean(b.slug)) - Number(Boolean(a.slug))), [activeFilter, search]);
  const visibleProjects = expanded ? filteredProjects : filteredProjects.slice(0, INITIAL_PROJECT_COUNT);
  const grid = view === "Grid";

  useEffect(() => {
    if (starId !== null && !filteredProjects.some(project => project.id === starId)) {
      setStarId(filteredProjects[0]?.id ?? null);
    }
  }, [starId, filteredProjects]);

  return (
    <div className="section-shell bg-background">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <BlurText as="h2" className="section-title text-foreground" text="Featured Projects" />
          <motion.div
            className="section-rule"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          />
          <motion.p
            className="text-base sm:text-lg text-body max-w-3xl mx-auto leading-relaxed"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            AI applications, interactive web experiences, and projects that connect browsers to hardware. Explore the work and the decisions behind it.
          </motion.p>
        </div>

        {/* Controls: search + filters */}
        <AnimatedSection delay={0.15}>
          <div className="flex flex-col xl:flex-row items-center xl:items-start xl:justify-between gap-4 mb-8">
            <div className="flex items-center gap-3 w-full max-w-lg xl:w-[17rem] xl:shrink-0">
              <label htmlFor="project-search" className="sr-only">
                Search projects
              </label>
              <div className="relative w-full">
                <input
                  id="project-search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setExpanded(false);
                  }}
                  placeholder="Search projects or technologies"
                  className="w-full rounded-xl border border-input bg-card px-4 py-3 placeholder:text-muted-foreground xl:text-sm"
                />
                <span role="status" aria-live="polite" className="block mt-2 text-xs text-muted-foreground">
                  {filteredProjects.length} found
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 justify-center xl:justify-end xl:pt-1">
              {filters.map((filter, idx) => {
                // small count badge for each filter
                const count = projects.filter((p) => filter.id === "all" || p.category === filter.id).length;
                const active = activeFilter === filter.id;
                return (
                  <motion.button
                    key={filter.id}
                    onClick={() => {
                      if (active) return;
                      setActiveFilter(filter.id);
                      setExpanded(false);
                    }}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.05 }}
                    className="filter-chip"
                    aria-pressed={active}
                  >
                    <span>{filter.label}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-card text-muted-foreground">{count}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </AnimatedSection>

        <div className="project-views" role="group" aria-label="Project view">
          {views.map(({ label, icon: Icon }) => (
            <button key={label} type="button" aria-pressed={view === label} onClick={() => setView(label)}>
              <Icon size={16} aria-hidden />{label}
            </button>
          ))}
        </div>

        {!grid && filteredProjects.length > 0 && (
          <Suspense fallback={<div className="case-panel text-center" role="status">Loading constellation…</div>}>
            <ProjectConstellation
              matches={filteredProjects}
              selectedId={starId}
              onSelect={setStarId}
              onOpen={setSelectedProject}
              paused={!!selectedProject}
            />
          </Suspense>
        )}

        {grid && <div id="project-grid" className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {visibleProjects.map((project, index) => (
            <div
              key={project.id}
              className="project-card-stage flex min-w-0"
              onPointerMove={(event) => trackCardLight(event, true)}
              onPointerLeave={clearCardLight}
              onPointerCancel={clearCardLight}
            >
              <motion.article
                ref={index === INITIAL_PROJECT_COUNT ? firstExtraCardRef : undefined}
                className="project-card bg-card rounded-xl overflow-hidden border border-border cursor-pointer relative flex w-full flex-col motion-reduce:!opacity-100 motion-reduce:!transform-none"
                tabIndex={0}
                role="button"
                aria-haspopup="dialog"
                aria-label={`View details for ${project.title}`}
                initial={reducedMotion ? false : index < INITIAL_PROJECT_COUNT ? { opacity: 0.82, y: 12 } : { opacity: 0.45, y: 16 }}
                whileInView={index < INITIAL_PROJECT_COUNT ? visibleCard : undefined}
                animate={index >= INITIAL_PROJECT_COUNT ? visibleCard : undefined}
                viewport={{ once: true }}
                transition={reducedMotion ? { duration: 0 } : {
                  duration: 0.3,
                  delay: index < INITIAL_PROJECT_COUNT ? Math.min(index, 3) * 0.045 : Math.min(index - INITIAL_PROJECT_COUNT, 8) * 0.045,
                }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedProject(project)}
                onKeyDown={(event) => handleProjectKeyDown(event, project)}
              >
                <ProjectArtwork project={project} paused={!!selectedProject} />

                <div className="p-5 sm:p-6 flex flex-col flex-1">
                  {project.slug && <span className="case-label mb-3">Featured case study</span>}
                  <h3 className="text-xl font-semibold text-foreground mb-2">{project.title}</h3>
                  <p className="text-sm text-body mb-3">{project.description}</p>

                  <div className="flex flex-wrap gap-2 mb-3">
                    {(project.technologies || []).slice(0, 3).map((tech: string) => (
                      <motion.span
                        key={tech}
                        className="px-2 py-1 rounded-full text-sm font-medium project-chip"
                        whileHover={{ scale: 1.08 }}
                        transition={{ type: "spring", stiffness: 300, damping: 20 }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {tech}
                      </motion.span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 mt-auto pt-4 border-t border-border">
                    <span className="text-xs text-muted-foreground">{project.category}</span>
                    <div className="flex items-center gap-3">
                      {project.demoUrl && (
                        <a
                          href={project.demoUrl}
                          onClick={(e) => e.stopPropagation()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-link font-medium flex items-center gap-2"
                        >
                          <ExternalLink size={14} />
                          {project.demoLabel}
                        </a>
                      )}
                      {project.githubUrl && (
                        <a
                          href={project.githubUrl}
                          onClick={(e) => e.stopPropagation()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-muted-foreground hover:text-foreground flex items-center gap-2"
                        >
                          <Github size={14} />
                          Source
                        </a>
                      )}
                    </div>
                  </div>
                  {project.slug && <Link href={`/projects/${project.slug}`} onClick={e => e.stopPropagation()} className="project-button project-button-primary mt-5">Read case study <ArrowUpRight size={16} aria-hidden="true" /></Link>}
                </div>
              </motion.article>
            </div>
          ))}
        </div>}

        {grid && filteredProjects.length > INITIAL_PROJECT_COUNT && (
          <div className="mt-8 flex justify-center">
            <button
              ref={toggleRef}
              type="button"
              aria-expanded={expanded}
              aria-controls="project-grid"
              onClick={(event) => {
                focusExtraCard.current = !expanded && event.detail === 0;
                setExpanded(!expanded);
              }}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              {expanded ? "Show Less" : "Show More Projects"}
              {expanded ? <ChevronUp size={16} aria-hidden /> : <ChevronDown size={16} aria-hidden />}
            </button>
          </div>
        )}

        {filteredProjects.length === 0 && <div className="case-panel text-center my-8" role="status">
          <h3 className="text-xl mb-2">No projects found</h3>
          <p className="text-muted-foreground mb-5">Try another technology or reset your filters.</p>
          <button className="project-button" onClick={() => { setSearch(""); setActiveFilter("all"); }}>Clear search and filters</button>
        </div>}

        {/* Modal */}
        {createPortal(<AnimatePresence>
          {selectedProject && (
            <motion.div
              className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div
                className="absolute inset-0 bg-overlay"
                onClick={() => setSelectedProject(null)}
                aria-hidden
              />

              <motion.div
                ref={modalRef}
                className="relative max-w-3xl w-full max-h-[calc(100dvh-3rem)] overflow-y-auto overscroll-contain bg-popover rounded-2xl shadow-2xl border border-border"
                role="dialog"
                aria-modal="true"
                aria-labelledby="project-dialog-title"
                initial={{ scale: 0.95, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0 }}
              >
                <div className="flex justify-between items-start p-4">
                  <div>
                    <h3 id="project-dialog-title" className="text-xl font-bold">{selectedProject.title}</h3>
                    <p className="text-sm text-muted-foreground">{selectedProject.category}</p>
                  </div>
                  <button
                    ref={closeButtonRef}
                    type="button"
                    onClick={() => setSelectedProject(null)}
                    className="rounded-full p-3 hover:bg-muted"
                    aria-label="Close project details"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-4 p-4">
                  <div className="overflow-hidden rounded-xl"><ProjectArtwork project={selectedProject} expandable /></div>
                  <div>
                    <p className="text-sm text-body mb-4">{selectedProject.description}</p>

                    <div className="mb-4">
                      <h4 className="text-sm font-semibold mb-2">Technologies</h4>
                      <div className="flex flex-wrap gap-2">
                        {(selectedProject.technologies || []).map((t: string) => (
                          <span key={t} className="px-3 py-1 rounded-full text-sm project-chip">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    {selectedProject.slug && <Link href={`/projects/${selectedProject.slug}`} onClick={() => setSelectedProject(null)} className="project-button project-button-primary mb-4">Read the full case study <ArrowUpRight size={16} /></Link>}
                    <div className="flex flex-wrap gap-3 mt-auto">
                      {selectedProject.demoUrl && (
                        <a
                          href={selectedProject.demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="project-button action-button"
                        >
                          <ExternalLink size={16} />
                          {selectedProject.demoLabel}
                        </a>
                      )}

                      {selectedProject.githubUrl && (
                        <a
                          href={selectedProject.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="project-button"
                        >
                          <Github size={16} />
                          View Code
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>, document.body)}
      </div>
    </div>
  );
}
