import { useCallback, useState } from "react";
import { useTheme } from "next-themes";
import { useLocation } from "wouter";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useActiveSection } from "@/hooks/use-active-section";
import { portfolioPath, portfolioSections, sectionHref } from "@/lib/portfolioSections";
import GooeyNav from "./GooeyNav";
import RkkyLogo from "./RkkyLogo";
import { SectionLink } from "./SectionLink";
import PortfolioCommandPalette from "./PortfolioCommandPalette";

const navItems = portfolioSections.map(({ id, label }) => ({ id, label, href: sectionHref(id) }));

export default function Navigation() {
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const isLight = resolvedTheme === "light";
  const nextTheme = isLight ? "dark" : "light";
  const themeLabel = `Switch to ${nextTheme} theme`;
  const closeMobileMenu = useCallback(() => setIsMobileMenuOpen(false), []);

  const onPortfolio = portfolioPath.test(location);
  const visibleSection = useActiveSection(onPortfolio);
  const activeSection = onPortfolio ? visibleSection : location.startsWith("/projects/") ? "projects" : undefined;
  const activeIndex = navItems.findIndex(({ id }) => id === activeSection);

  return (
    <nav aria-label="Main navigation" className="fixed top-0 left-0 right-0 bg-background/95 backdrop-blur-sm shadow-sm z-50 border-b">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          <div className="flex-shrink-0 md:justify-self-start">
            <SectionLink
              href={sectionHref("home")}
              aria-label="RKKY — home"
              className="inline-flex min-h-11 items-center rounded-md text-foreground transition-colors duration-200 hover:text-primary focus-visible:text-primary"
            >
              <RkkyLogo />
            </SectionLink>
          </div>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex md:justify-self-center">
            <GooeyNav
              items={navItems}
              activeIndex={activeIndex}
              theme={isLight ? "light" : "dark"}
              color="#f4f4f5"
              size="md"
              className="max-lg:![--gn-x:12px]"
              particleCount={15}
              spread={56}
              animationTime={600}
              timeVariance={300}
              gooeyness={0.5}
              wobble={0.5}
              frame
              hoverEffect
            />
          </div>
          
          <div className="flex items-center gap-1 md:justify-self-end">
            <PortfolioCommandPalette onOpen={closeMobileMenu} />
            <button
              type="button"
              aria-label={themeLabel}
              title={themeLabel}
              className="inline-flex size-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
              onClick={() => setTheme(nextTheme)}
            >
              {isLight ? <Moon size={20} aria-hidden /> : <Sun size={20} aria-hidden />}
            </button>
            <button 
              type="button"
              aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-navigation"
              className="inline-flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:text-primary md:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
        
        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <div className="md:hidden">
            <div id="mobile-navigation" className="px-2 pt-2 pb-3 space-y-1 sm:px-3 bg-background border-t">
              {navItems.map((item) => (
                <SectionLink
                  key={item.href}
                  href={item.href}
                  aria-current={activeSection === item.id ? "location" : undefined}
                  className={`block px-3 py-2 text-base font-medium transition-colors ${
                    activeSection === item.id
                      ? "text-primary" 
                      : "text-muted-foreground hover:text-primary"
                  }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {item.label}
                </SectionLink>
              ))}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
