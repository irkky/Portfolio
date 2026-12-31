import { rendererColor } from "@/lib/rendererColor";
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FormEvent } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight, BriefcaseBusiness, Check, Code2, Copy, FileText, Layers3, Minus, RotateCcw, Square } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CHAT_MAX_HISTORY, CHAT_MAX_QUESTION, readEventData, type ChatEvent, type ChatSource } from "@/lib/chatProtocol";
import AssistantMarkdown from "./AssistantMarkdown";
import { glowMove, glowReset, magnetMove, magnetReset } from "./assistantEffects";
import { useAssistantCue } from "./AssistantInteraction";
import "./PortfolioAssistant.css";

const CrystalizedBall = lazy(() => import("./CrystalizedBall"));
const suggestedQuestions = [
  { label: "Explore his GenAI projects", question: "Which generative AI projects should I explore?", icon: Layers3 },
  { label: "Ask about his internship", question: "What did Rishabh do during his Python internship?", icon: BriefcaseBusiness },
  { label: "See his technical stack", question: "What are Rishabh’s main technical skills?", icon: Code2 },
  { label: "Get the résumé", question: "Where can I download Rishabh’s résumé?", icon: FileText },
];
const sourceLabels: Record<ChatSource, string> = {
  live: "Groq · grounded in portfolio sources",
  cached: "Cached Groq answer",
  conversation: "",
  portfolio: "Portfolio lookup",
  faq: "Portfolio fallback",
};

type Stage = "thinking" | "responding" | "done" | "stopped" | "error";
type Turn = { id: string; question: string; answer: string; stage: Stage; source?: ChatSource; error?: string };
type ActiveRequest = { id: string; controller: AbortController };
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const prefersReduced = () => matchMedia(reducedMotionQuery).matches;
const subscribeMotion = (callback: () => void) => {
  const query = matchMedia(reducedMotionQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
};

function AssistantMark({ size, className }: { size: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true" focusable="false">
      <path
        d="M12 4V2.5M7 4h10a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-6l-5 3v-3.2A4 4 0 0 1 3 14V8a4 4 0 0 1 4-4Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M8.5 10v2.5m7-2.5v2.5" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" />
    </svg>
  );
}

function OrbMark({
  state, active, hoverStrength = 0.45,
}: { state: "idle" | "thinking" | "responding"; active: boolean; hoverStrength?: number }) {
  const reduced = useSyncExternalStore(subscribeMotion, prefersReduced, () => true);
  const color = rendererColor(`--orb-${state}`, "#8a8d93");
  return <span className="ai-orb" data-orb-state={state} aria-hidden="true">
    {active && !reduced && <Suspense fallback={null}>
      <CrystalizedBall preset="plasma" className="ai-crystal-ball" color={color}
        size={0.71} particleCount={420} strands={3} fill={0.48}
        crackle={state === "idle" ? 0.55 : 0.83} flares={0.32} glow={0.28}
        speed={state === "idle" ? 0.55 : state === "thinking" ? 1.05 : 1.3}
        intro={false} interactive hoverStrength={hoverStrength} />
    </Suspense>}
    <AssistantMark className="ai-orb-mark" size={19} />
  </span>;
}

export default function PortfolioAssistant() {
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const signaling = useAssistantCue(open, panel, overlay);
  const [draft, setDraft] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [copied, setCopied] = useState<string>();
  const [copyFailed, setCopyFailed] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [showJump, setShowJump] = useState(false);
  const [footerControlVisible, setFooterControlVisible] = useState(false);
  const [viewport, setViewport] = useState<{ height: number; top: number }>();
  const generation = useRef<ActiveRequest | null>(null);
  const copyTimer = useRef<number>();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const latest = turns.at(-1);
  const busy = latest?.stage === "thinking" || latest?.stage === "responding";
  const orbState = busy ? latest.stage as "thinking" | "responding" : "idle";

  useEffect(() => () => {
    generation.current?.controller.abort();
    window.clearTimeout(copyTimer.current);
  }, []);

  useEffect(() => {
    const footerControl = document.querySelector(".signature-top");
    if (!footerControl || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => setFooterControlVisible(entry.isIntersecting));
    observer.observe(footerControl);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open || !window.visualViewport) return;
    const view = window.visualViewport;
    const measure = () => setViewport({ height: view.height, top: view.offsetTop });
    measure();
    view.addEventListener("resize", measure);
    view.addEventListener("scroll", measure);
    return () => {
      view.removeEventListener("resize", measure);
      view.removeEventListener("scroll", measure);
    };
  }, [open]);

  function toBottom(animate = false) {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scroller.scrollTo({ top: scroller.scrollHeight, behavior: animate && !prefersReduced() ? "smooth" : "instant" });
  }

  useLayoutEffect(() => {
    if (open && pinned.current) toBottom(!busy);
  }, [open, turns, busy, viewport]);

  function updateTurn(id: string, update: (turn: Turn) => Turn) {
    setTurns(current => current.map(turn => turn.id === id ? update(turn) : turn));
  }

  function stop() {
    const running = generation.current;
    if (!running) return;
    generation.current = null;
    running.controller.abort();
    updateTurn(running.id, turn => ({ ...turn, stage: "stopped" }));
    setAnnouncement("Response stopped.");
  }

  function close() {
    stop();
    setOpen(false);
  }

  function reset() {
    stop();
    setTurns([]);
    setDraft("");
    setCopied(undefined);
    pinned.current = true;
    setShowJump(false);
    setAnnouncement("Conversation cleared.");
    inputRef.current?.focus();
  }

  async function ask(question: string, regenerate = false) {
    const clean = question.trim();
    if (!clean || clean.length > CHAT_MAX_QUESTION || generation.current) return;
    const previous = regenerate ? turns.slice(0, -1) : turns;
    const id = crypto.randomUUID();
    const running = { id, controller: new AbortController() };
    generation.current = running;
    pinned.current = true;
    setShowJump(false);
    setDraft("");
    setAnnouncement("Looking through the portfolio.");
    if (regenerate) setCopied(undefined);
    setTurns([...previous.slice(-19), { id, question: clean, answer: "", stage: "thinking" }]);
    let answer = "";

    try {
      const response = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questions: [...previous.map(turn => turn.question), clean].slice(-CHAT_MAX_HISTORY),
          regenerate,
        }),
        signal: running.controller.signal,
      });
      if (response.status === 429) {
        if (generation.current !== running) return;
        const error = "Too many chat requests. Wait a minute before trying again.";
        updateTurn(id, turn => ({ ...turn, stage: "error", error }));
        setAnnouncement(error);
        return;
      }
      if (!response.ok || !response.body || !response.headers.get("content-type")?.includes("text/event-stream")) {
        throw new Error("The assistant is unavailable.");
      }
      let source: ChatSource | undefined;
      for await (const data of readEventData(response.body)) {
        if (generation.current !== running) return;
        const event = JSON.parse(data) as ChatEvent;
        if (event.type === "delta" && typeof event.text === "string") {
          answer += event.text;
          if (answer.length > 16_000) throw new Error("The answer is too long.");
          updateTurn(id, turn => ({ ...turn, answer, stage: "responding" }));
        }
        if (event.type === "done") { source = event.source; break; }
      }
      if (!source || !answer) throw new Error("The response was interrupted.");
      if (generation.current !== running) return;
      updateTurn(id, turn => ({ ...turn, stage: "done", source }));
      setAnnouncement(sourceLabels[source] ? `Response ready. ${sourceLabels[source]}.` : "Response ready.");
    } catch {
      if (generation.current !== running) return;
      updateTurn(id, turn => ({ ...turn, stage: "error" }));
      setAnnouncement("The response was interrupted. You can try again.");
    } finally {
      if (generation.current === running) generation.current = null;
    }
  }

  async function copyAnswer(turn: Turn) {
    window.clearTimeout(copyTimer.current);
    try {
      await navigator.clipboard.writeText(turn.answer);
      setCopyFailed(false);
      setAnnouncement("Response copied.");
    } catch {
      setCopyFailed(true);
      setAnnouncement("Clipboard unavailable.");
    }
    setCopied(turn.id);
    copyTimer.current = window.setTimeout(() => setCopied(undefined), 1800);
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void ask(draft);
  };

  return (
    <Dialog open={open} onOpenChange={next => next ? setOpen(true) : close()}>
      <div className="ai-dock" data-footer-control-visible={footerControlVisible || undefined}
        onPointerMove={magnetMove} onPointerLeave={magnetReset} onPointerCancel={magnetReset}>
        <DialogTrigger asChild>
          <button className="ai-launcher" type="button" aria-label="Open RISHABH.AI portfolio assistant">
            <OrbMark state={orbState} active={!open} />
            <span className="ai-launcher-label">RISHABH<span>.</span>AI</span>
          </button>
        </DialogTrigger>
      </div>
      <DialogContent
        ref={setPanel} overlayRef={overlay}
        unstyled className="ai-panel" overlayClassName="ai-overlay" closeClassName="ai-dialog-close"
        style={viewport ? { "--ai-vv-height": `${viewport.height}px`, "--ai-vv-top": `${viewport.top}px` } as CSSProperties : undefined}
        onOpenAutoFocus={event => {
          event.preventDefault();
          if (matchMedia("(max-width: 599px), (pointer: coarse)").matches) titleRef.current?.focus();
          else inputRef.current?.focus();
        }}
        onPointerMove={glowMove} onPointerLeave={glowReset} onPointerCancel={glowReset}
      >
        <header className="ai-header">
          {busy || signaling ? <div className="ai-header-orb" data-signaling={signaling || undefined}><OrbMark state={orbState} active={open} /></div> :
            <div className="ai-header-mark"><AssistantMark size={19} /></div>}
          <div className="ai-header-name">
            <DialogTitle ref={titleRef} tabIndex={-1}>RISHABH<span>.</span>AI</DialogTitle>
            <DialogDescription>Portfolio assistant</DialogDescription>
          </div>
          <div className="ai-header-actions">
            <button type="button" className="ai-icon-button" aria-label="Reset conversation" title="Reset conversation" onClick={reset} disabled={!turns.length && !draft}><RotateCcw size={16} aria-hidden /></button>
            <button type="button" className="ai-icon-button" aria-label="Minimize assistant" title="Minimize assistant" onClick={() => setOpen(false)}><Minus size={17} aria-hidden /></button>
          </div>
        </header>

        <div className="ai-body" ref={scrollerRef} role="region" aria-label={turns.length ? "Conversation" : "Suggested questions"} tabIndex={0}
          onScroll={event => {
            const body = event.currentTarget;
            pinned.current = body.scrollHeight - body.scrollTop - body.clientHeight < 48;
            setShowJump(!pinned.current);
          }}>
          {turns.length === 0 ? (
            <div className="ai-welcome">
              <div className="ai-welcome-orb ai-enter"><OrbMark state="idle" active={open} hoverStrength={0.65} /></div>
              <div className="ai-enter ai-welcome-text" style={{ "--ai-delay": "65ms" } as CSSProperties}>
                <h2>Curiosity starts here.</h2>
                <p>Explore Rishabh’s work, experience, and the ideas behind his projects.</p>
              </div>
              <div className="ai-suggestions">
                {suggestedQuestions.map(({ label, question, icon: Icon }, index) => (
                  <button type="button" className="ai-suggestion ai-enter" onClick={() => void ask(question)}
                    style={{ "--ai-delay": `${110 + index * 45}ms` } as CSSProperties} key={question}>
                    <Icon size={16} aria-hidden /><span>{label}</span><ArrowUpRight size={13} aria-hidden />
                  </button>
                ))}
              </div>
            </div>
          ) : <div className="ai-thread">
            {turns.map((turn, index) => (
              <section className="ai-turn" key={turn.id} aria-label={`Question ${index + 1}`}>
                <p className="ai-question ai-enter">{turn.question}</p>
                <div className="ai-reply ai-enter" style={{ "--ai-delay": "45ms" } as CSSProperties}>
                  <div className="ai-reply-label"><AssistantMark size={13} /> RISHABH.AI</div>
                  {turn.stage === "thinking" && <div className="ai-thinking"><span aria-hidden /><span aria-hidden /><span aria-hidden /><p>Checking the portfolio</p></div>}
                  {turn.answer && <AssistantMarkdown text={turn.answer} onNavigate={() => setOpen(false)} />}
                  {turn.stage === "stopped" && <p className="ai-reply-note">Response stopped.</p>}
                  {turn.stage === "error" && <p className="ai-reply-note ai-error">{turn.error ?? "The response was interrupted. Try regenerating it."}</p>}
                  {turn.source && sourceLabels[turn.source] && <p className="ai-reply-note">{sourceLabels[turn.source]}</p>}
                  {turn.stage !== "thinking" && turn.stage !== "responding" && <div className="ai-reply-actions">
                    {turn.answer && <button type="button" className="ai-icon-button" onClick={() => void copyAnswer(turn)} aria-label={copied === turn.id && !copyFailed ? "Copied response" : "Copy response"} title={copied === turn.id ? (copyFailed ? "Clipboard unavailable" : "Copied") : "Copy response"}>{copied === turn.id && !copyFailed ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}</button>}
                    {index === turns.length - 1 && <button type="button" className="ai-icon-button" onClick={() => void ask(turn.question, true)} aria-label="Regenerate response" title="Regenerate response"><RotateCcw size={15} aria-hidden /></button>}
                  </div>}
                </div>
              </section>
            ))}
          </div>}
        </div>
        {showJump && !!turns.length && <button className="ai-jump ai-icon-button" type="button" aria-label="Jump to latest response" title="Jump to latest response" onClick={() => { pinned.current = true; setShowJump(false); toBottom(true); }}><ArrowDown size={16} aria-hidden /></button>}

        <footer className="ai-composer-area">
          <form className="ai-composer" onSubmit={submit}>
            <label htmlFor="portfolio-assistant-question" className="sr-only">Ask about Rishabh</label>
            <textarea id="portfolio-assistant-question" ref={inputRef} value={draft} rows={2} maxLength={CHAT_MAX_QUESTION}
              placeholder="Ask about Rishabh’s work…" onChange={event => setDraft(event.target.value)}
              onKeyDown={event => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  if (!busy) void ask(draft);
                }
              }} />
            <div className="ai-send-magnet" onPointerMove={magnetMove} onPointerLeave={magnetReset} onPointerCancel={magnetReset}>
              {busy ? <button type="button" className="ai-send" onClick={stop} aria-label="Stop generation" title="Stop generation"><Square size={15} aria-hidden /></button> :
                <button type="submit" className="ai-send" disabled={!draft.trim()} aria-label="Send question" title="Send question"><ArrowUp size={19} aria-hidden /></button>}
            </div>
          </form>
          <p className="ai-privacy">Answers cite public portfolio sources. Live questions are sent to Groq.</p>
        </footer>
        <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
      </DialogContent>
    </Dialog>
  );
}
