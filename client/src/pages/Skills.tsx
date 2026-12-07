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
    color: "from-blue-50 to-blue-100 dark:from-blue-950/20 dark:to-blue-900/20",
    iconColor: "text-primary-custom",
  },
  {
    icon: Lightbulb,
    title: "Problem Solving",
    description: "Combining analytical thinking with creativity to address complex AI/ML challenges.",
    color: "from-green-50 to-green-100 dark:from-green-950/20 dark:to-green-900/20",
    iconColor: "text-accent-custom",
  },
  {
    icon: Users,
    title: "Team Collaboration",
    description: "Thrives in collaborative environments and demonstrates leadership in group projects.",
    color: "from-purple-50 to-purple-100 dark:from-purple-950/20 dark:to-purple-900/20",
    iconColor: "text-purple-600",
  },
  {
    icon: Rocket,
    title: "Leadership",
    description: "Held leadership positions such as Secretary of Jagriti Club and Treasurer of Photography & Fine Arts Club.",
    color: "from-orange-50 to-orange-100 dark:from-orange-950/20 dark:to-orange-900/20",
    iconColor: "text-orange-600",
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
            className="technology-filter"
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
    <div className="reveal-boundary py-16 bg-background transition-colors duration-300">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <BlurText as="h2" className="text-3xl md:text-4xl font-bold text-secondary-custom mb-4" text="Skills & Expertise" />
          <AnimatedSection variant="fadeUp">
            <div className="w-24 h-1 bg-primary-custom mx-auto mb-8"></div>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Teaching machines to see, read, and think - so I can focus on the important stuff (like fixing bugs).
            </p>
          </AnimatedSection>
        </div>

        <div className="technology-strip mb-10">
          <LogoLoop logos={logoItems} />
        </div>
        <TechnologyExplorer />

        {/* Soft Skills */}
        <BlurText as="h3" className="text-2xl font-semibold text-secondary-custom mb-8 text-center" text="Soft Skills" />
        <AnimatedSection variant="fadeUp" delay={0.5}>
          <AnimatedStagger className="grid md:grid-cols-2 lg:grid-cols-4 gap-6" staggerDelay={0.15}>
            {softSkills.map((skill) => {
              const Icon = skill.icon;
              return (
                <StaggerItem
                  key={skill.title}
                  variant="scale"
                  className={`skill-spotlight relative bg-gradient-to-br ${skill.color} p-6 rounded-xl text-center hover:shadow-lg dark:hover:shadow-gray-800/25 transition-all duration-300 border border-border/50 motion-safe:hover:-translate-y-1`}
                  onPointerMove={trackCardLight}
                  onPointerLeave={clearCardLight}
                  onPointerCancel={clearCardLight}
                >
                  <Icon className={`${skill.iconColor} mb-4 mx-auto`} size={32} />
                  <h4 className="font-semibold text-secondary-custom mb-2">{skill.title}</h4>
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
