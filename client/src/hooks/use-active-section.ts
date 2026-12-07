import { useEffect, useState } from "react";
import { portfolioSections, type SectionId } from "@/lib/portfolioSections";

export function useActiveSection(enabled: boolean) {
  const [activeSection, setActiveSection] = useState<SectionId>("home");

  useEffect(() => {
    if (!enabled) return;
    const targets = portfolioSections.map(({ id }) => document.getElementById(id));
    const supportsObserver = typeof IntersectionObserver === "function";
    let activationLine = 0;
    let sectionObserver: IntersectionObserver | undefined;
    let footerObserver: IntersectionObserver | undefined;

    function updateActiveSection() {
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      if (atBottom) {
        setActiveSection("contact");
        return;
      }

      let active: SectionId = "home";
      targets.forEach((target, index) => {
        if (target && target.getBoundingClientRect().top <= activationLine + 1) {
          active = portfolioSections[index].id;
        }
      });
      setActiveSection(active);
    }

    function observeSections() {
      sectionObserver?.disconnect();
      const height = window.innerHeight;
      activationLine = Math.min(height - 1, Math.max(104, Math.min(160, Math.round(height * 0.25))));
      if (supportsObserver) {
        // A narrow observation band works for sections of any height.
        sectionObserver = new IntersectionObserver(updateActiveSection, {
          rootMargin: `-${activationLine}px 0px -${height - activationLine - 1}px 0px`,
        });
        targets.forEach(target => target && sectionObserver?.observe(target));
      }
      updateActiveSection();
    }

    const footer = document.querySelector("footer");
    if (footer && supportsObserver) {
      footerObserver = new IntersectionObserver(updateActiveSection, { threshold: 1 });
      footerObserver.observe(footer);
    }
    if (!supportsObserver) {
      window.addEventListener("scroll", updateActiveSection, { passive: true });
    }
    observeSections();
    window.addEventListener("resize", observeSections);

    return () => {
      sectionObserver?.disconnect();
      footerObserver?.disconnect();
      window.removeEventListener("resize", observeSections);
      window.removeEventListener("scroll", updateActiveSection);
    };
  }, [enabled]);

  return activeSection;
}
