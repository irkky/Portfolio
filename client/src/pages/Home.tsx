import { useRef, type PointerEvent, type ReactNode } from "react";
import { resumeDownloadUrl } from "@/lib/resume";
import { sectionHref } from "@/lib/portfolioSections";
import { scrollToPosition } from "@/lib/utils";
import { SectionLink } from "@/components/SectionLink";
import { ArrowDownToLine, ArrowRight, Code, Mail, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, useInView, useReducedMotion } from "framer-motion";
import AnimatedSection from "@/components/AnimatedSection";
import BlurText from "@/components/BlurText";
import SplashCursor from "@/components/SplashCursor";
import "./Home.css";

const stats = [
  { value: "15+", label: "Projects Completed" },
  { value: "1+", label: "Years Experience" },
  { value: "15+", label: "Technologies" },
];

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
  const heroRef = useRef<HTMLElement>(null);
  const statsRef = useRef<HTMLElement>(null);
  const heroVisible = useInView(heroRef);
  const reducedMotion = useReducedMotion();
  const animateScrollCue = heroVisible && !reducedMotion;

  return (
    <div>
      {/* Hero Section */}
      <section ref={heroRef} className="relative isolate min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted py-16">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-accent/10 dark:from-primary/5 dark:to-accent/5"></div>
        {heroVisible && <SplashCursor />}
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="max-w-3xl mx-auto">
            <BlurText
              as="h1"
              className="text-4xl sm:text-5xl lg:text-7xl font-bold text-foreground mb-6"
              text="Hi, I'm"
              accent={{ text: "Rishabh Kumar Kannaujiya", className: "text-primary" }}
            />
            <motion.h2
              className="text-xl sm:text-2xl lg:text-3xl text-muted-foreground mb-8 font-light"
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.12 }}
            >
              AI/ML Developer
            </motion.h2>
            <motion.p
              className="text-lg text-muted-foreground mb-12 max-w-2xl mx-auto leading-relaxed"
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.18 }}
            >
              Building AI-powered experiences that bridge the gap between innovation
              and real-world impact - one model, one application and one idea at a time.
            </motion.p>

            <motion.div
              className="flex flex-col sm:flex-row flex-wrap gap-4 justify-center items-center"
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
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
                  <a href={resumeDownloadUrl}>
                    Download CV
                    <ArrowDownToLine className="hero-cta-arrow hero-cta-arrow-down" aria-hidden="true" />
                  </a>
                </Button>
              </HeroCta>
            </motion.div>
          </div>
        </div>

        {/* Scroll indicator */}
        <motion.button
          type="button"
          aria-label="Scroll to featured statistics"
          className="absolute bottom-8 left-1/2 transform -translate-x-1/2"
          animate={animateScrollCue ? { y: [0, 10, 0] } : { y: 0 }}
          transition={animateScrollCue ? { duration: 2, repeat: Infinity, ease: "easeInOut" } : { duration: 0 }}
          onClick={() => {
            const stats = statsRef.current;
            if (stats) {
              const margin = parseFloat(getComputedStyle(stats).scrollMarginTop);
              scrollToPosition(window.scrollY + stats.getBoundingClientRect().top - margin);
            }
          }}
        >
          <ChevronDown className="text-muted-foreground" size={24} />
        </motion.button>
      </section>

      {/* Quick Stats Section */}
      <AnimatedSection>
        <section ref={statsRef} className="scroll-mt-24 py-16 bg-card">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-12 justify-center place-items-center"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ duration: 0.6, staggerChildren: 0.1 }}
              viewport={{ once: true }}
            >
              {stats.map((stat, index) => (
                <motion.div
                  key={index}
                  className="text-center group"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: index * 0.1 }}
                  whileHover={{ scale: 1.1 }}
                  viewport={{ once: true }}
                >
                  <div className="text-3xl font-bold text-primary mb-2 group-hover:text-accent transition-colors duration-200">
                    {stat.value}
                  </div>
                  <div className="text-muted-foreground">{stat.label}</div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>
      </AnimatedSection>
    </div>
  );
}
