import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, ArrowUpRight, Check, Download, FolderOpen, Monitor, Moon, Search, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useLocation } from "wouter";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { projects } from "@/data/projects";
import { socialLinks } from "@/data/socialLinks";
import { portfolioSections, scrollToSection, sectionHref, type SectionId } from "@/lib/portfolioSections";
import { resumeDownloadUrl } from "@/lib/resume";
import "./PortfolioCommandPalette.css";

const sectionKeywords = {
  home: ["intro", "top"],
  profile: ["about", "bio", "experience", "education"],
  projects: ["portfolio", "work", "case studies"],
  skills: ["technologies", "stack", "expertise"],
  activities: ["achievements", "extracurricular", "awards"],
  contact: ["email", "message", "get in touch"],
};

const themeCommands = [
  { value: "light", label: "Light theme", icon: Sun },
  { value: "dark", label: "Dark theme", icon: Moon },
  { value: "system", label: "System theme", icon: Monitor },
];

export default function PortfolioCommandPalette({ onOpen }: { onOpen: () => void }) {
  const [open, setOpen] = useState(false);
  const [visualHeight, setVisualHeight] = useState<number>();
  const [pathname, navigate] = useLocation();
  const { theme, setTheme } = useTheme();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const afterClose = useRef<(() => void) | null>(null);

  const openPalette = useCallback(() => {
    const active = document.activeElement;
    previousFocus.current = active instanceof HTMLElement && active !== document.body ? active : null;
    afterClose.current = null;
    onOpen();
    setOpen(true);
  }, [onOpen]);

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if (open && event.key === "Escape" && !event.isComposing) {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.defaultPrevented || event.isComposing || event.repeat || event.altKey || event.shiftKey ||
          !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k") return;
      if (!open && document.querySelector('[role="dialog"]')) return;
      event.preventDefault();
      if (open) setOpen(false);
      else openPalette();
    };

    window.addEventListener("keydown", onShortcut, true);
    return () => window.removeEventListener("keydown", onShortcut, true);
  }, [open, openPalette]);

  useEffect(() => {
    if (!open || !window.visualViewport) return;
    const viewport = window.visualViewport;
    const syncHeight = () => setVisualHeight(viewport.height);
    syncHeight();
    viewport.addEventListener("resize", syncHeight);
    return () => viewport.removeEventListener("resize", syncHeight);
  }, [open]);

  function selectSection(id: SectionId) {
    afterClose.current = () => {
      if (pathname === "/") {
        scrollToSection(id);
        document.getElementById(id)?.focus({ preventScroll: true });
      } else {
        navigate(sectionHref(id));
        requestAnimationFrame(() => document.getElementById(id)?.focus({ preventScroll: true }));
      }
    };
    setOpen(false);
  }

  function openExternal(url: string) {
    window.open(url, "_blank", "noopener,noreferrer");
    setOpen(false);
  }

  function downloadResume() {
    const link = document.createElement("a");
    link.href = resumeDownloadUrl;
    link.download = "";
    link.click();
    setOpen(false);
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) openPalette();
        else setOpen(false);
      }}
      description="Search pages, projects, and actions. Use the arrow keys to browse, Enter to select, or Escape to close."
      trigger={
        <button
          ref={triggerRef}
          type="button"
          aria-label="Search portfolio"
          aria-keyshortcuts="Control+K Meta+K"
          title="Search portfolio (Ctrl+K or ⌘K)"
          className="inline-flex size-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
        >
          <Search size={20} aria-hidden />
        </button>
      }
      contentProps={{
        unstyled: true,
        className: "portfolio-command-dialog",
        overlayClassName: "portfolio-command-overlay",
        closeClassName: "portfolio-command-close",
        style: visualHeight ? { "--palette-viewport-height": `${visualHeight}px` } as CSSProperties : undefined,
        onCloseAutoFocus: (event) => {
          event.preventDefault();
          const action = afterClose.current;
          afterClose.current = null;
          if (action) {
            requestAnimationFrame(action);
          } else {
            const target = previousFocus.current;
            (target?.isConnected && target.getClientRects().length ? target : triggerRef.current)?.focus({ preventScroll: true });
          }
        },
      }}
    >
      <CommandInput placeholder="Search pages, projects, and actions…" autoComplete="off" />
      <CommandList className="palette-results">
        <CommandEmpty>No matching pages, projects, or actions.</CommandEmpty>
        <CommandGroup heading="Navigation">
          {portfolioSections.map(({ id, label }) => (
            <CommandItem key={id} value={`Go to ${label}`} keywords={sectionKeywords[id]} onSelect={() => selectSection(id)}>
              <ArrowRight aria-hidden />
              <span>{label}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Quick actions">
          <CommandItem value="Download résumé" keywords={["resume", "CV", "download"]} onSelect={downloadResume}>
            <Download aria-hidden />
            <span>Download résumé</span>
          </CommandItem>
        </CommandGroup>
        <CommandGroup heading="Projects">
          {projects.map(({ id, slug, title, category, technologies, demoUrl, githubUrl }) => {
            const href = demoUrl || githubUrl;
            return (
              <CommandItem key={id} value={title} keywords={[category, ...technologies]} onSelect={() => {
                if (slug) {
                  afterClose.current = () => {
                    navigate(`/projects/${slug}`);
                    requestAnimationFrame(() => document.querySelector<HTMLElement>("#portfolio-main")?.focus({ preventScroll: true }));
                  };
                  setOpen(false);
                } else if (href) {
                  openExternal(href);
                } else {
                  selectSection("projects");
                }
              }}>
                <FolderOpen aria-hidden />
                <span>{title}</span>
                <small className="palette-item-note">{slug ? "Case study" : demoUrl ? "Demo" : githubUrl ? "Source" : "Projects"}</small>
                {!slug && href && <ArrowUpRight className="palette-external-icon" aria-hidden />}
              </CommandItem>
            );
          })}
        </CommandGroup>
        <CommandGroup heading="Social links">
          {socialLinks.map(({ icon: Icon, label, href }) => (
            <CommandItem key={href} value={label} keywords={["social", "profile"]} onSelect={() => openExternal(href)}>
              <Icon aria-hidden />
              <span>{label}</span>
              <ArrowUpRight className="palette-external-icon ml-auto" aria-hidden />
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Appearance">
          {themeCommands.map(({ value, label, icon: Icon }) => (
            <CommandItem key={value} value={label} keywords={["appearance", "color scheme", "mode"]} onSelect={() => { setTheme(value); setOpen(false); }}>
              <Icon aria-hidden />
              <span>{label}</span>
              {theme === value && <><Check className="ml-auto" aria-hidden /><span className="sr-only">Current theme</span></>}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
      <div className="palette-keyboard-help" aria-hidden="true">
        <span><kbd>↑</kbd> <kbd>↓</kbd> Navigate</span>
        <span><kbd>Enter</kbd> Select</span>
        <span><kbd>Esc</kbd> Close</span>
      </div>
    </CommandDialog>
  );
}
