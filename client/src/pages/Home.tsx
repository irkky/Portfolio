import { useEffect, type PointerEvent, type ReactNode } from "react";
import { resumeDownloadUrl } from "@/lib/resume";
import { sectionHref } from "@/lib/portfolioSections";
import { SectionLink } from "@/components/SectionLink";
import { ArrowDownToLine, ArrowRight, Code, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, useReducedMotion } from "framer-motion";
import BlurText from "@/components/BlurText";
import BlackHoleBackground from "@/components/BlackHoleBackground";
import { usePortfolioInitialization } from "@/components/PortfolioInitialization";
import "./Home.css";

function HeroCta({ children }: { children: ReactNode }) {
  function move(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const area = event.currentTarget;
    const bounds = area.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 10;
    const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 8;
    area.style.setProperty("--cta-shift-x", `${Math.max(-5, Math.min(5, x))}px`);
    area.style.setProperty("--cta-shift-y", `${Math.max(-4, Math.min(4, y))}px`);
  }

  function reset(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.style.removeProperty("--cta-shift-x");
    event.currentTarget.style.removeProperty("--cta-shift-y");
  }

  return (
    <div className="hero-cta-area" onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset}>
      {children}
    </div>
  );
}

export default function Home() {
  const reducedMotion = useReducedMotion();
  const { pending, onHeroPaint } = usePortfolioInitialization();
  const heroContent = pending && !reducedMotion ? { opacity: 0, y: 12 } : { opacity: 1, y: 0 };

  useEffect(() => {
    if (!onHeroPaint) return;
    // Let the hero layout paint before reporting the readiness milestone.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(onHeroPaint);
    });
    return () => cancelAnimationFrame(frame);
  }, [onHeroPaint]);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center bg-background py-16">
        <BlackHoleBackground />
        <div className="hero-content relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="max-w-3xl mx-auto">
            <BlurText
              as="h1"
              className="text-4xl sm:text-5xl lg:text-7xl font-bold text-foreground mb-6"
              text="Hi, I'm"
              paused={pending}
              accent={{ text: "Rishabh Kumar Kannaujiya", className: "text-primary" }}
            />
            <motion.h2
              className="text-xl sm:text-2xl lg:text-3xl text-muted-foreground mb-8 font-light"
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={heroContent}
              transition={{ duration: 0.32, delay: 0.12 }}
            >
              AI/ML Developer
            </motion.h2>
            <motion.p
              className="text-lg text-muted-foreground mb-12 max-w-2xl mx-auto leading-relaxed"
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={heroContent}
              transition={{ duration: 0.32, delay: 0.18 }}
            >
              Building AI-powered experiences that bridge the gap between innovation
              and real-world impact - one model, one application and one idea at a time.
            </motion.p>

            <motion.div
              className="flex flex-col sm:flex-row flex-wrap gap-4 justify-center items-center"
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={heroContent}
              transition={{ duration: 0.32, delay: 0.24 }}
            >
              <HeroCta>
                <Button asChild className="hero-cta px-8 rounded-lg font-semibold shadow-lg">
                  <SectionLink href={sectionHref("projects")}>
                    <Code size={20} aria-hidden="true" />
                    Explore Projects
                    <ArrowRight className="hero-cta-arrow" aria-hidden="true" />
                  </SectionLink>
                </Button>
              </HeroCta>
              <HeroCta>
                <Button asChild variant="outline" className="hero-cta border-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground px-8 rounded-lg font-semibold">
                  <SectionLink href={sectionHref("contact")}>
                    <Mail size={20} aria-hidden="true" />
                    Get in Touch
                    <ArrowRight className="hero-cta-arrow" aria-hidden="true" />
                  </SectionLink>
                </Button>
              </HeroCta>
              <HeroCta>
                <Button asChild variant="outline" className="hero-cta border-border text-foreground hover:border-primary hover:bg-muted hover:text-foreground px-8 rounded-lg font-semibold">
                  <a href={resumeDownloadUrl} download>
                    Download CV
                    <ArrowDownToLine className="hero-cta-arrow hero-cta-arrow-down" aria-hidden="true" />
                  </a>
                </Button>
              </HeroCta>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}
