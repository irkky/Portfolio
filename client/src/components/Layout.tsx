import Navigation from "./Navigation";
import Footer from "./Footer";
import ScrollNavigation from "./ScrollNavigation";
import { PortfolioGlowCursor } from "./GlowCursor";
import { bengaluruYear } from "./BengaluruClock";
import PortfolioAssistant from "./assistant/PortfolioAssistant";
import { AssistantContext, type AssistantInteraction } from "./assistant/AssistantInteraction";
import { useLocation } from "wouter";
import { useLayoutEffect, useRef, useState } from "react";
import { portfolioSections } from "@/lib/portfolioSections";

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [pathname] = useLocation();
  const [year, setYear] = useState(() => bengaluruYear(new Date()));
  const contentRef = useRef<HTMLElement>(null);
  const assistant = useRef<AssistantInteraction>({ open: false });

  useLayoutEffect(() => {
    const cleanPath = pathname.replace(/\/$/, "");
    const legacySection = portfolioSections.find(({ id }) => id !== "home" && cleanPath === `/${id}`);
    if (legacySection) {
      window.history.replaceState(window.history.state, "", `/${window.location.search}#${legacySection.id}`);
    }

    const hash = window.location.hash;
    const targetId = hash.slice(1);
    const target = targetId && document.getElementById(targetId);
    if (target) {
      target.scrollIntoView({ behavior: "instant", block: "start" });
    } else if (pathname !== "/") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }

    if (!target || document.fonts?.status !== "loading") return;
    // A font swap can change the height of every section above the fragment.
    const controller = new AbortController();
    const cancel = () => controller.abort();
    for (const event of ["pointerdown", "touchstart", "wheel", "keydown"]) {
      window.addEventListener(event, cancel, { passive: true, signal: controller.signal });
    }
    void document.fonts.ready.then(() => {
      if (!controller.signal.aborted && target.isConnected && window.location.hash === hash) {
        target.scrollIntoView({ behavior: "instant", block: "start" });
      }
      cancel();
    });
    return cancel;
  }, [pathname]);

  return (
    <AssistantContext.Provider value={assistant.current}>
      <div className="min-h-screen bg-background text-foreground">
        <PortfolioGlowCursor />
        <Navigation onYearChange={setYear} />
        <main id="portfolio-main" ref={contentRef} className="pt-16" tabIndex={-1}>
          {children}
        </main>
        <ScrollNavigation key={pathname} contentRef={contentRef} />
        <Footer year={year} />
        <PortfolioAssistant />
      </div>
    </AssistantContext.Provider>
  );
}
