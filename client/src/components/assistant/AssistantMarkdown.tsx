import type { MouseEvent, ReactNode } from "react";
import { useLocation } from "wouter";
import { SectionLink } from "../SectionLink";
import { scrollToSection, type SectionId } from "@/lib/portfolioSections";
import { resumeDownloadUrl, resumeViewUrl } from "@/lib/resume";

function isPlainClick(event: MouseEvent<HTMLAnchorElement>) {
  return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
}

export default function AssistantMarkdown({ text, onNavigate }: { text: string; onNavigate: () => void }) {
  const [pathname, navigate] = useLocation();

  // Render the bounded vocabulary used by the server. Raw HTML and arbitrary URL
  // schemes are never interpreted, including while a block is still streaming.
  function inline(value: string): ReactNode[] {
    const tokens = /\[([^\]\n]+)\]\(([^\s()]+)\)|\*\*([^*\n]+)\*\*|\x60([^\x60\n]+)\x60/g;
    const nodes: ReactNode[] = [];
    let last = 0;
    for (const match of Array.from(value.matchAll(tokens))) {
      const key = match.index ?? 0;
      nodes.push(value.slice(last, key));
      const [, label, href, bold, code] = match;
      if (href?.startsWith("/#")) {
        nodes.push(<SectionLink key={key} href={href} onClick={event => {
          if (!isPlainClick(event)) return;
          onNavigate();
          if (pathname === "/") {
            event.preventDefault();
            requestAnimationFrame(() => scrollToSection(href.slice(2) as SectionId));
          }
        }}>{label}</SectionLink>);
      } else if (/^\/projects\/[a-z\d-]+$/.test(href ?? "")) {
        nodes.push(<a key={key} href={href} onClick={event => {
          if (!isPlainClick(event)) return;
          event.preventDefault();
          onNavigate();
          navigate(href);
        }}>{label}</a>);
      } else if (href === resumeDownloadUrl) {
        nodes.push(<a key={key} href={href} download>{label}</a>);
      } else if (href === resumeViewUrl || href?.startsWith("https://")) {
        nodes.push(<a key={key} href={href} target="_blank" rel="noopener noreferrer">{label}</a>);
      } else if (bold) nodes.push(<strong key={key}>{bold}</strong>);
      else if (code) nodes.push(<code key={key}>{code}</code>);
      else nodes.push(match[0]);
      last = key + match[0].length;
    }
    nodes.push(value.slice(last));
    return nodes;
  }

  return <div className="ai-markdown">
    {text.split(/\n\s*\n/).filter(Boolean).map((block, index) => {
      if (block.startsWith("### ")) return <h3 key={index}>{inline(block.slice(4))}</h3>;
      const lines = block.split("\n");
      if (lines.every(line => line.startsWith("- "))) {
        return <ul key={index}>{lines.map((line, item) => <li key={item}>{inline(line.slice(2))}</li>)}</ul>;
      }
      return <p key={index}>{inline(block)}</p>;
    })}
  </div>;
}
