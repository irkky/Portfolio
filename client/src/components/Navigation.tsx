import { scrollToPosition } from "@/lib/utils";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Menu, X } from "lucide-react";
import GooeyNav from "./GooeyNav";
import RkkyLogo from "./RkkyLogo";


const navItems = [
  { href: "/", label: "Home" },
  { href: "/profile", label: "Profile" },
  { href: "/projects", label: "Projects" },
  { href: "/skills", label: "Skills" },
  { href: "/activities", label: "Activities" },
  { href: "/contact", label: "Contact" },
];

export default function Navigation() {
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const activeIndex = navItems.findIndex(({ href }) =>
    location === href || (href !== "/" && location.startsWith(href + "/"))
  );
  const activeHref = navItems[activeIndex]?.href;

  return (
    <nav aria-label="Main navigation" className="fixed top-0 left-0 right-0 bg-background/95 backdrop-blur-sm shadow-sm z-50 border-b">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          <div className="flex-shrink-0 md:justify-self-start">
            <Link 
              href="/"
              aria-label="RKKY — home"
              className="inline-flex min-h-11 items-center rounded-md text-foreground transition-colors duration-200 hover:text-primary focus-visible:text-primary"
              onClick={() => location === '/' && scrollToPosition(0)}
            >
              <RkkyLogo />
            </Link>
          </div>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex md:justify-self-center">
            <GooeyNav
              items={navItems}
              location={location}
              activeIndex={activeIndex}
              theme="dark"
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
          
          {/* Mobile menu button and theme toggle */}
          <div className="md:hidden flex items-center space-x-2">

            <button 
              type="button"
              aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-navigation"
              className="text-muted-foreground hover:text-primary"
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
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={activeHref === item.href ? "page" : undefined}
                  className={`block px-3 py-2 text-base font-medium transition-colors ${
                    activeHref === item.href
                      ? "text-primary" 
                      : "text-muted-foreground hover:text-primary"
                  }`}
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    if (location === item.href) {
                      scrollToPosition(0);
                    }
                  }}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
