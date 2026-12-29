import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ArrowUpRight, Lightbulb, MessageCircle, Rocket, Star, Users } from "lucide-react";
import { Link } from "wouter";
import AnimatedSection, { AnimatedStagger, StaggerItem } from "@/components/AnimatedSection";
import BlurText from "@/components/BlurText";
import LogoLoop from "@/components/LogoLoop";
import { projects } from "@/data/projects";
import { technologies, technologyCategories, type Technology, type TechnologyCategory } from "@/data/skills";
import { clearCardLight, trackCardLight } from "@/lib/cardLighting";
import "./Skills.css";

const softSkills = [
  {
    icon: MessageCircle,
    title: "Communication",
    description: "Articulate and effective interaction with team members and stakeholders.",
  },
  {
    icon: Lightbulb,
    title: "Problem Solving",
    description: "Combining analytical thinking with creativity to address complex AI/ML challenges.",
  },
  {
    icon: Users,
    title: "Team Collaboration",
    description: "Thrives in collaborative environments and demonstrates leadership in group projects.",
  },
  {
    icon: Rocket,
    title: "Leadership",
    description: "Held leadership positions such as Secretary of Jagriti Club and Treasurer of Photography & Fine Arts Club.",
  },
];


function TechnologyMark({ technology }: { technology: Technology }) {
  const Icon = technology.icon;
  const brand = technology.brand === true ? "var(--foreground)" : technology.brand;
  return (
    <span className="technology-mark" style={{ "--technology-brand": brand } as CSSProperties}>
      <Icon className="technology-mark-icon" aria-hidden="true" />
    </span>
  );
}

const logoItems = technologies.filter(technology => technology.brand).map(technology => ({
  name: technology.name,
  mark: <TechnologyMark technology={technology} />,
}));

const categories = ["All", ...technologyCategories] as const;
type Category = "All" | TechnologyCategory;

function TechnologyExplorer() {
  const [category, setCategory] = useState<Category>("All");
  const [selection, setSelection] = useState(technologies[0]);
  const choicesRef = useRef<HTMLDivElement>(null);

  const visible = technologies.filter(technology => category === "All" || technology.category === category);
  const selected = visible.includes(selection) ? selection : visible[0];
  const matchingTags = new Set((selected.projectTags ?? [selected.name]).map(name => name.toLowerCase()));
  const associatedProjects = projects.filter(project =>
    selected.projectIds?.includes(project.id) ||
    project.technologies.some(tag => matchingTags.has(tag.toLowerCase())),
  );

  function moveSelection(event: KeyboardEvent<HTMLDivElement>) {
    const current = visible.indexOf(selected);
    let next: number;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        next = (current + 1) % visible.length;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        next = (current + visible.length - 1) % visible.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = visible.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    setSelection(visible[next]);
    event.currentTarget.querySelectorAll("button")[next]?.focus();
  }

  return (
    <section aria-labelledby="technology-explorer-title" className="technology-explorer mb-16">
      <BlurText as="h3" id="technology-explorer-title" className="text-2xl font-semibold text-foreground" text="Technology Explorer" />
      <div className="technology-filters" role="group" aria-label="Technology categories">
        {categories.map(filter => (
          <button
            key={filter}
            type="button"
            className="filter-chip technology-filter"
            aria-pressed={category === filter}
            onClick={() => {
              setCategory(filter);
              if (filter !== "All" && selected.category !== filter) {
                setSelection(technologies.find(technology => technology.category === filter) ?? selected);
                choicesRef.current?.scrollTo({ left: 0, behavior: "instant" });
              }
            }}
          >
            {filter}
          </button>
        ))}
      </div>

      <div className="technology-layout">
        <div ref={choicesRef} className="technology-choices" role="group" aria-label="Choose a technology" onKeyDown={moveSelection}>
          {visible.map(technology => (
            <div key={technology.name} className="technology-choice" onPointerMove={trackCardLight} onPointerLeave={clearCardLight} onPointerCancel={clearCardLight}>
              <button
                type="button"
                className="technology-card"
                aria-controls="technology-detail"
                aria-pressed={technology.name === selected.name}
                tabIndex={technology.name === selected.name ? 0 : -1}
                onClick={() => setSelection(technology)}
              >
                <TechnologyMark technology={technology} />
                <span>{technology.name}</span>
              </button>
            </div>
          ))}
        </div>

        <aside id="technology-detail" className="technology-detail" aria-labelledby="technology-detail-title">
          <span className="sr-only" role="status">{selected.name} selected. {associatedProjects.length} associated projects.</span>
          <div key={selected.name} className="technology-detail-content">
            <div className="technology-detail-header">
              <TechnologyMark technology={selected} />
              <div>
                <p className="technology-detail-category">{selected.category}</p>
                <h4 id="technology-detail-title" className="text-2xl font-semibold text-foreground">{selected.name}</h4>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">{selected.description}</p>

            <div className="technology-detail-group">
              <h5 className="font-semibold text-sm text-foreground">Practical experience</h5>
              <p className="text-sm leading-relaxed text-muted-foreground">{selected.experience}</p>
              {selected.level && (
                <span className="technology-rating">
                  <Star size={13} aria-hidden="true" /> Self-assessed proficiency {selected.level}/5
                </span>
              )}
            </div>

            <div className="technology-detail-group">
              <h5 className="font-semibold text-sm text-foreground">Associated projects</h5>
              {associatedProjects.length > 0 ? (
                <ul className="technology-projects">
                  {associatedProjects.map(project => {
                    const label = <>{project.title}<ArrowUpRight size={15} aria-hidden="true" /></>;
                    const href = project.githubUrl ?? project.demoUrl;
                    return (
                      <li key={project.id}>
                        {project.slug ? (
                          <Link href={`/projects/${project.slug}`}>{label}</Link>
                        ) : href ? (
                          <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>
                        ) : (
                          <span>{project.title}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No matching project in the portfolio.</p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

export default function Skills() {
  return (
    <div className="reveal-boundary section-shell bg-background">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <BlurText as="h2" className="section-title text-foreground" text="Skills & Expertise" />
          <AnimatedSection variant="fadeUp">
            <div className="section-rule"></div>
            <p className="text-base sm:text-lg text-body max-w-3xl mx-auto leading-relaxed">
              Teaching machines to see, read, and think - so I can focus on the important stuff (like fixing bugs).
            </p>
          </AnimatedSection>
        </div>

        <div className="technology-strip mb-10">
          <LogoLoop logos={logoItems} />
        </div>
        <TechnologyExplorer />

        {/* Soft Skills */}
        <BlurText as="h3" className="text-2xl font-semibold text-foreground mb-8 text-center" text="Soft Skills" />
        <AnimatedSection variant="fadeUp" delay={0.5}>
          <AnimatedStagger className="grid md:grid-cols-2 lg:grid-cols-4 gap-6" staggerDelay={0.15}>
            {softSkills.map((skill) => {
              const Icon = skill.icon;
              return (
                <StaggerItem
                  key={skill.title}
                  variant="scale"
                  className={`skill-spotlight relative bg-card p-6 rounded-xl text-center hover:shadow-lg transition-all duration-300 border border-border motion-safe:hover:-translate-y-1`}
                  onPointerMove={trackCardLight}
                  onPointerLeave={clearCardLight}
                  onPointerCancel={clearCardLight}
                >
                  <Icon className={`text-icon mb-4 mx-auto`} size={32} />
                  <h4 className="font-semibold text-foreground mb-2">{skill.title}</h4>
                  <p className="text-sm text-muted-foreground">{skill.description}</p>
                </StaggerItem>
              );
            })}
          </AnimatedStagger>
        </AnimatedSection>
      </div>
    </div>
  );
}
