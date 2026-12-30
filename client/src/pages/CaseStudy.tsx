import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useRoute } from "wouter";
import { ArrowLeft, ArrowUpRight, Play } from "lucide-react";
import PageTransition from "@/components/PageTransition";
import { SectionLink } from "@/components/SectionLink";
import { sectionHref } from "@/lib/portfolioSections";
import BlurText from "@/components/BlurText";
import ProjectArtwork from "@/components/ProjectArtwork";
import { projects } from "@/data/projects";
import { projectArchitectures } from "@/data/projectArchitectures";

const SystemArchitecture = lazy(() => import("@/components/SystemArchitecture"));

class ArchitectureBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return <p className="case-panel text-sm text-muted-foreground" role="status">The interactive diagram could not load. See the workflow summary below.</p>;
    return this.props.children;
  }
}

function ProjectArchitectureSection({ slug, title, repository, steps }: {
  slug: string;
  title: string;
  repository?: string;
  steps: string[];
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const [nearViewport, setNearViewport] = useState(false);
  const architecture = repository ? projectArchitectures[slug] : undefined;

  useEffect(() => {
    if (!sectionRef.current || !architecture) return;
    if (typeof IntersectionObserver === "undefined") {
      setNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNearViewport(true);
        observer.disconnect();
      }
    }, { rootMargin: "160px" });
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, [architecture]);

  const placeholder = <div className="case-panel min-h-[400px] grid place-items-center text-sm text-muted-foreground" role="status">Loading the architecture diagram…</div>;

  return (
    <section ref={sectionRef} id="architecture" data-scroll-section="System architecture" tabIndex={-1} className="mb-12 sm:mb-16" aria-labelledby="architecture-title">
      <BlurText as="h2" id="architecture-title" className="text-3xl font-semibold mb-7" text="System architecture" />
      {architecture && repository && (
        <ArchitectureBoundary>
          {nearViewport ? (
            <Suspense fallback={placeholder}>
              <SystemArchitecture architecture={architecture} title={title} repository={repository} />
            </Suspense>
          ) : <div className="min-h-[400px] rounded-2xl border border-border bg-card" aria-hidden="true" />}
        </ArchitectureBoundary>
      )}
      <details className="mt-4" open={architecture ? undefined : true}>
        <summary className="w-fit cursor-pointer rounded text-sm inline-link focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">Workflow summary</summary>
        <ol className="mt-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">{steps.map((step, index) => <li key={step} className="case-panel"><span className="text-body text-sm block mb-5">0{index + 1}</span><p className="font-medium">{step}</p></li>)}</ol>
      </details>
    </section>
  );
}

// Project descriptions are grounded in the linked public repositories.
// Tradeoffs and takeaways explain the documented design; they are not personal quotes.
const studies: Record<string, {
  eyebrow: string; subtitle: string; context: string; status: string;
  problem: string; approach: string; steps: string[];
  tradeoff: string; takeaway: string; outcome: string; scope: string;
  stack: string[]; video?: string;
}> = {
  "twiggy-genie": {
    eyebrow: "Conversational AI",
    subtitle: "From “Mujhe dosa dikhao” to a confirmed order, even when the conversation switches languages.",
    context: "Food ordering in English, Hindi and Hinglish",
    status: "Live demo · Simulated checkout and delivery",
    problem: "After asking for a dosa, a diner might say “under ₹350” and then “the second one.” The assistant needs to remember the dish, apply the new budget and know which results the diner saw. Picking a dish should still leave room to check the bill.",
    approach: "Genie keeps track of the active search and the choices it showed. Groq helps interpret free-form requests. The assistant and external clients use the same 15 Model Context Protocol (MCP) tools to search the menu, edit the cart and review orders.",
    steps: ["Remember the dish and budget", "Compare matching menu items", "Review and confirm the current bill", "Follow the simulated delivery"],
    tradeoff: "Checkout takes an extra turn. The server ties approval to a specific cart version and bill. If the cart changes or the preview expires, the diner has to review the new total.",
    takeaway: "The model can help interpret “the second one.” The menu supplies the price, and the checkout service decides whether the diner has approved that exact order.",
    outcome: "Explore 3,000 dishes across six cities. Try “Mujhe dosa dikhao”, follow up with “under 350”, then ask which option is cheapest. Open “How Genie helped” to inspect the steps behind the reply.",
    scope: "The demo simulates orders, payments and delivery routes. Use test details.",
    stack: ["Next.js", "React", "TypeScript", "Groq", "MCP", "PostgreSQL"],
  },
  legalmate: {
    eyebrow: "01 / Document intelligence",
    subtitle: "From dense documents to a clearer review workflow.",
    context: "Group-04 · REC Bijnor",
    status: "Team project · Public frontend",
    problem: "Legal professionals need to find important entities and potential risks without losing the context of the original document.",
    approach: "LegalMate combines document upload, text extraction, entity recognition, and AI summaries in a React application. It was developed by Ajitesh Mishra, Ratan Yadav, and Rishabh Kumar Kannaujiya.",
    steps: ["React · PDF, DOCX or TXT upload", "Express · File handling and text extraction", "Mistral + Compromise · Summary and entities", "MongoDB · Document history"],
    tradeoff: "Separate extraction from interpretation: structured entities and generated summaries answer different review questions. A readable summary should remain connected to the source document.",
    takeaway: "The useful interface brings the document, extracted information, and interpretation together so a reviewer can compare them.",
    outcome: "A documented upload-to-summary workflow with a publicly accessible upload interface and document library.",
    scope: "The screenshots show the public frontend. They do not establish backend availability or analysis accuracy; generated interpretations still need human review.",
    stack: ["React", "Express", "MongoDB", "Mistral 8x7B", "Compromise NLP"],
  },
  "accident-detection": {
    eyebrow: "02 / Computer vision",
    subtitle: "Connecting image analysis to an alert workflow.",
    context: "Python · Service integration",
    status: "Prototype · Recorded demo",
    problem: "A traffic-monitoring concept needs more than an image classification: a suspected incident must connect to location information and an actionable notification.",
    approach: "The Python application uses Streamlit for image input, Gemini for accident analysis, Google Places for nearby hospitals, and Twilio for SMS. Detection, hospital lookup, and messaging have separate service modules.",
    steps: ["Streamlit · Image input", "Gemini · Accident analysis", "Google Places · Hospital lookup", "Twilio · SMS notification"],
    tradeoff: "Hosted services reduce the amount of infrastructure needed for a prototype, but network failures and model errors can affect the entire notification flow.",
    takeaway: "Detection quality and successful message delivery are separate engineering questions. Both need evaluation before a real-world alerting deployment.",
    outcome: "A documented image-to-alert prototype, with source code and a linked demonstration of the project.",
    scope: "No field-validation dataset or measured accuracy is published in this case study. This is a prototype, not a verified emergency-response system.",
    stack: ["Python", "Streamlit", "Gemini", "Google Places", "Twilio"],
  },
  "ai-blog-agent": {
    eyebrow: "03 / Agent workflows",
    subtitle: "Making the steps of AI-assisted writing visible.",
    context: "AI Agents Intensive · Capstone project",
    status: "Capstone · Recorded demo",
    problem: "Turning a topic into an article involves research, structure, drafting, revision, and presentation. A single generated response makes those stages difficult to inspect.",
    approach: "AI Blog Agent coordinates specialized agents with Google ADK and Gemini. The project provides Streamlit and command-line entry points, session context, structured logs, and an evaluation stage.",
    steps: ["Research · Gather context", "Outline and draft · Build the article", "Critique and SEO · Refine the output", "Evaluation · Inspect quality scores"],
    tradeoff: "Separating stages makes intermediate outputs inspectable, while adding model calls and context-management work. The documented truncation strategy bounds the text carried between stages.",
    takeaway: "An evaluation score helps diagnose a workflow; it is not a substitute for checking the article's sources and factual claims.",
    outcome: "A published capstone write-up, a recorded walkthrough, and a documented workflow with per-agent logging.",
    scope: "Quality scores are model-generated assessments. No independently verified speed or quality improvement is claimed here.",
    stack: ["Python", "Google ADK", "Gemini 2.5", "Streamlit"],
    video: "kQpODXEVUUI",
  },
  "india-through-time": {
    eyebrow: "Interactive history",
    subtitle: "Explore India’s history through a timeline, exhibits, and primary and secondary sources.",
    context: "Educational website",
    status: "Public timeline and chapter readers",
    problem: "A single chronological list can bury the context behind events, especially when several regions and developments overlap.",
    approach: "A shared event collection supports the animated timeline, searchable event navigation, and server-rendered chapter readers. Exhibits bring the dates together with photographs, captions, interpretation notes, and citations.",
    steps: ["Structured events and media", "Next.js · Chapters and readers", "GSAP · Scroll-driven transitions", "Search, filters, and event links"],
    tradeoff: "Scroll-driven scenes give the exhibits pacing and atmosphere. Search, stable event links, and chapter readers provide direct paths to the same material.",
    takeaway: "Separating historical records and sources from the animation lets the collection grow while keeping the evidence available in multiple reading modes.",
    outcome: "The public site offers an illustrated chronological journey and eight populated chapter readers.",
    scope: "The collection runs through 2025 and continues to expand. The chapter readers remain available with JavaScript disabled.",
    stack: ["Next.js", "React", "TypeScript", "GSAP"],
  },
  "parklab-3d": {
    eyebrow: "3D simulation",
    subtitle: "Practice precision parking with a keyboard or an ESP32 joystick.",
    context: "Classroom joystick project",
    status: "Public demo · Desktop only",
    problem: "A joystick exercise needs a way to show how steering, braking, and positioning affect the outcome.",
    approach: "Three.js renders a procedural parking lot and vehicle. Keyboard controls and the optional ESP32 joystick feed the same driving logic, with a chase camera, an overhead view, and a live dashboard.",
    steps: ["Keyboard or ESP32 input", "Steering and collision checks", "Three.js · Driving scene", "Parking validation and score"],
    tradeoff: "Keyboard input makes the simulator playable without hardware. The physical joystick adds hands-on control and depends on a compatible browser and Web Serial.",
    takeaway: "A shared control layer keeps inputs separate from the driving and scoring rules.",
    outcome: "The desktop demo offers three challenges covering a straight arrival, a cross-lot route, and reverse parking.",
    scope: "The simulator requires a desktop viewport and WebGL 2. USB joystick control is optional and requires Web Serial support.",
    stack: ["Three.js", "TypeScript", "Vite", "ESP32", "Web Serial"],
  },
  "article-forge": {
    eyebrow: "AI-assisted publishing",
    subtitle: "Draft, revise, and publish articles from one editorial workspace.",
    context: "Full-stack web application",
    status: "Public site · Optional Gemini integration",
    problem: "A writing tool needs an editing and publication workflow that lets draft content stay in the studio until it is ready to share.",
    approach: "The React studio supports manual and Gemini-assisted drafts, live Markdown preview, and publishing controls. Express exposes a separate public article API that only serves published entries.",
    steps: ["Manual draft or Gemini generation", "Markdown editing and preview", "Publish through the studio", "Read in the public library"],
    tradeoff: "In-memory storage lets the project run locally without external credentials. PostgreSQL is available for persistent storage, and AI generation depends on Gemini configuration.",
    takeaway: "Separate studio and public endpoints let publishing status control which articles appear in the public library.",
    outcome: "The public site includes a searchable article library, and the repository documents the full editorial workflow.",
    scope: "Gemini generation and persistent storage depend on deployment configuration.",
    stack: ["React", "TypeScript", "Express", "Gemini", "PostgreSQL"],
  },
};

export default function CaseStudy() {
  const [, params] = useRoute("/projects/:slug");
  const project = projects.find(item => item.slug === params?.slug);
  const study = studies[params?.slug || ""];
  const [playingVideo, setPlayingVideo] = useState<string | null>(null);

  if (!project || !study) return <div className="max-w-6xl mx-auto px-6 py-24"><h1 className="text-3xl font-semibold mb-5">Case study not found</h1><SectionLink href={sectionHref("projects")} className="project-button">Back to projects</SectionLink></div>;

  return <PageTransition variant="fade">
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <SectionLink href={sectionHref("projects")} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-12"><ArrowLeft size={16} /> All projects</SectionLink>
      <header id="overview" data-scroll-section="Overview" tabIndex={-1} className="grid lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-16 items-center mb-12 sm:mb-20">
        <div>
          <p className="case-label mb-5">{study.eyebrow}</p>
          <BlurText key={project.slug} as="h1" className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-5" text={project.title} />
          <p className="text-xl sm:text-2xl text-muted-foreground leading-relaxed mb-7">{study.subtitle}</p>
          <p className="text-sm text-body mb-6">{study.status}</p>
          <div className="flex flex-wrap gap-3">
            {project.demoUrl && <a className="project-button project-button-primary" href={project.demoUrl} target="_blank" rel="noopener noreferrer">{project.demoLabel}<ArrowUpRight size={16} /></a>}
            <a className="project-button" href={project.githubUrl} target="_blank" rel="noopener noreferrer">Source code<ArrowUpRight size={16} /></a>
          </div>
        </div>
        <div className="rounded-2xl border border-border overflow-hidden"><ProjectArtwork key={project.id} project={project} expandable /></div>
      </header>

      <section id="project-context" data-scroll-section="Project context" aria-label="Project context" tabIndex={-1} className="border-y border-border py-6 grid sm:grid-cols-2 gap-5 mb-12">
        <div><p className="case-label mb-2">Project context</p><p>{study.context}</p></div>
        <div><p className="case-label mb-2">Built with</p><div className="flex flex-wrap gap-2">{study.stack.map(tech => <span key={tech} className="project-chip rounded-full px-3 py-1 text-xs">{tech}</span>)}</div></div>
      </section>

      <section id="implementation" data-scroll-section="Problem & implementation" aria-label="Problem and implementation" tabIndex={-1} className="grid md:grid-cols-2 gap-6 mb-12">
        <section className="case-panel"><p className="case-label mb-4">The problem</p><h2 className="text-2xl mb-4">What needed solving</h2><p className="text-body">{study.problem}</p></section>
        <section className="case-panel"><p className="case-label mb-4">The implementation</p><h2 className="text-2xl mb-4">How the project approaches it</h2><p className="text-body">{study.approach}</p></section>
      </section>

      <ProjectArchitectureSection key={params?.slug} slug={params?.slug || ""} title={project.title} repository={project.githubUrl} steps={study.steps} />

      {project.id === 1 && <section id="inside-the-application" data-scroll-section="Inside the application" aria-label="Inside the application" tabIndex={-1} className="mb-12"><p className="case-label mb-3">Inside the application</p><BlurText as="h2" className="text-3xl font-semibold mb-6" text="The document upload experience" /><figure className="rounded-2xl border border-border overflow-hidden"><a href="/project-media/legalmate-home.webp" target="_blank" rel="noopener noreferrer" aria-label="Open full LegalMate screenshot"><img src="/project-media/legalmate-home.webp" alt="LegalMate public interface with document upload and risk detection, entity recognition, and summary features" width={1440} height={960} loading="lazy" className="w-full" /></a><figcaption className="p-4 text-sm text-muted-foreground bg-card">Public frontend captured on 9 October 2026. No analysis result is simulated.</figcaption></figure></section>}

      {study.video && <section id="walkthrough" data-scroll-section="Recorded walkthrough" aria-label="Recorded walkthrough" tabIndex={-1} className="mb-12"><p className="case-label mb-3">Recorded walkthrough</p><BlurText as="h2" className="text-3xl font-semibold mb-6" text="See the project in action" /><div className="aspect-video rounded-2xl overflow-hidden border border-border bg-surface">{playingVideo === study.video ? <iframe className="w-full h-full" title="AI Blog Agent project walkthrough" src={`https://www.youtube-nocookie.com/embed/${study.video}?autoplay=1`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen /> : <button type="button" onClick={() => setPlayingVideo(study.video!)} className="relative w-full h-full flex flex-col justify-center items-center gap-3 text-white group"><img src="/project-media/blog-agent-video.jpg" alt="" width={480} height={360} className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:opacity-55 transition-opacity" /><Play size={42} className="relative" /><span className="relative text-lg sm:text-xl font-medium">Play AI Blog Agent walkthrough</span><span className="relative text-xs sm:text-sm">Loads the project video from YouTube</span></button>}</div><a href={`https://www.youtube.com/watch?v=${study.video}`} target="_blank" rel="noopener noreferrer" className="text-sm inline-link inline-block mt-3">Watch on YouTube ↗</a></section>}

      <section id="design-insights" data-scroll-section="Design insights" aria-label="Design insights" tabIndex={-1} className="grid md:grid-cols-2 gap-6 mb-12">
        <section className="case-panel"><p className="case-label mb-4">Engineering perspective</p><h2 className="text-2xl mb-4">The design tradeoff</h2><p className="text-body">{study.tradeoff}</p></section>
        <section className="case-panel"><p className="case-label mb-4">Takeaway</p><h2 className="text-2xl mb-4">What the design illustrates</h2><p className="text-body">{study.takeaway}</p></section>
      </section>

      <section id="outcome" data-scroll-section="Outcome & scope" aria-label="Outcome and scope" tabIndex={-1} className="case-panel bg-raised mb-12"><p className="case-label mb-4">Outcome & scope</p><h2 className="text-2xl mb-4">What you can explore</h2><p className="mb-4">{study.outcome}</p><p className="text-muted-foreground text-sm mb-5">{study.scope}</p><a href={`${project.githubUrl}#readme`} target="_blank" rel="noopener noreferrer" className="inline-link text-sm">Read the project documentation ↗</a></section>
      <nav id="other-case-studies" data-scroll-section="Other case studies" tabIndex={-1} aria-label="Other case studies" className="border-t border-border pt-8"><p className="case-label mb-5">Explore another project</p><div className="flex flex-wrap gap-3">{projects.filter(item => item.slug && item.id !== project.id).map(item => <Link className="project-button" key={item.id} href={`/projects/${item.slug}`}>{item.title}<ArrowUpRight size={16} /></Link>)}</div></nav>
    </div>
  </PageTransition>;
}
