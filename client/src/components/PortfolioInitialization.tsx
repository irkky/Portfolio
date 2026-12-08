import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from "framer-motion";
import RkkyLogo from "./RkkyLogo";
import "./PortfolioInitialization.css";

const sessionKey = "portfolio-initialized";
const readinessTimeout = 1800;
const InitializationContext = createContext<{ pending: boolean; onHeroPaint?: () => void }>({ pending: false });

export function usePortfolioInitialization() {
  return useContext(InitializationContext);
}

function isFirstHomeVisit() {
  try {
    const { pathname, hash } = window.location;
    return pathname === "/" && (!hash || hash === "#home") && !sessionStorage.getItem(sessionKey);
  } catch {
    return false;
  }
}

/*! Sequential scramble and numeric tween adapted from React Bits Decrypted Text and Count Up by David Haz.
 * License: /licenses/react-bits-gooey-nav.txt. */
function DecryptedStatus({ text, animateText }: { text: string; animateText: boolean }) {
  const [shown, setShown] = useState(text);

  useEffect(() => {
    if (!animateText) return;
    const glyphs = "0123456789<>+*";
    let revealed = 0;
    const timer = window.setInterval(() => {
      revealed += 4;
      setShown(Array.from(text, (character, index) =>
        index < revealed || character === " " ? character : glyphs[Math.floor(Math.random() * glyphs.length)]
      ).join(""));
      if (revealed >= text.length) window.clearInterval(timer);
    }, 35);
    return () => window.clearInterval(timer);
  }, [text, animateText]);

  return <span aria-hidden="true">{animateText ? shown : text}</span>;
}

function InitializationProgress({ percent, reducedMotion }: { percent: number; reducedMotion: boolean }) {
  const value = useMotionValue(0);
  const fraction = useTransform(value, number => number / 100);
  const counter = useRef<HTMLSpanElement>(null);

  useMotionValueEvent(value, "change", number => {
    if (counter.current) counter.current.textContent = `${Math.round(number)}%`;
  });

  useEffect(() => {
    if (reducedMotion) {
      value.jump(percent);
      return;
    }
    const animation = animate(value, percent, { duration: 0.24, ease: "easeOut" });
    return () => animation.stop();
  }, [percent, reducedMotion, value]);

  return <div role="progressbar" aria-label="Workspace initialization" aria-valuenow={percent}>
    <div className="initialization-labels" aria-hidden="true">
      <span>Interface status</span>
      <span ref={counter}>{reducedMotion ? `${percent}%` : "0%"}</span>
    </div>
    <div className="initialization-track" aria-hidden="true">
      <motion.span className="initialization-fill" style={{ scaleX: fraction }} />
    </div>
  </div>;
}

export default function PortfolioInitialization({ children }: { children: ReactNode }) {
  const [enabled] = useState(isFirstHomeVisit);
  const [visible, setVisible] = useState(enabled);
  const [interfaceReady, setInterfaceReady] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);
  const [heroReady, setHeroReady] = useState(false);
  const [released, setReleased] = useState<"timeout" | "skip" | null>(null);
  const content = useRef<HTMLDivElement>(null);
  const curtain = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef(false);
  const reducedMotion = Boolean(useReducedMotion());
  const percent = Math.round((Number(interfaceReady) + Number(fontsReady) + Number(heroReady)) * 100 / 3);
  const pending = enabled && !released && percent < 100;
  const onHeroPaint = useCallback(() => setHeroReady(true), []);

  useLayoutEffect(() => {
    const page = content.current;
    if (!page) return;
    if (!pending) {
      if (restoreFocus.current) page.querySelector("main")?.focus({ preventScroll: true });
      restoreFocus.current = false;
      return;
    }
    page.inert = true;
    document.documentElement.classList.add("portfolio-initializing");
    const layer = curtain.current;
    layer?.focus({ preventScroll: true });
    return () => {
      restoreFocus.current = document.activeElement === document.body || Boolean(layer?.contains(document.activeElement));
      page.inert = false;
      document.documentElement.classList.remove("portfolio-initializing");
    };
  }, [pending]);

  useEffect(() => {
    // The first entry owns the intro. Deep links begin directly at their destination.
    try { sessionStorage.setItem(sessionKey, "1"); } catch { /* Storage is optional. */ }
  }, []);

  useEffect(() => {
    if (!pending) return;
    setInterfaceReady(true);
    let observing = true;
    const timeout = window.setTimeout(() => setReleased("timeout"), readinessTimeout);
    const fonts = document.fonts;
    const loaded = fonts
      ? Promise.allSettled([fonts.load("400 1em Inter"), fonts.load("700 1em Inter")])
      : Promise.resolve();
    void loaded.then(() => { if (observing) setFontsReady(true); });
    return () => {
      observing = false;
      window.clearTimeout(timeout);
    };
  }, [pending]);

  useEffect(() => {
    if (!pending && reducedMotion) setVisible(false);
  }, [pending, reducedMotion]);

  const message = released === "timeout" ? "Continuing with available assets"
    : released === "skip" ? "Opening workspace"
    : !interfaceReady ? "Initializing Interface"
    : pending ? "Preparing Digital Experience" : "System Ready";

  return <InitializationContext.Provider value={{ pending, onHeroPaint: enabled ? onHeroPaint : undefined }}>
    <div ref={content}>{children}</div>
    {visible && (pending || !reducedMotion) && (
      <motion.div ref={curtain}
        className="initialization-curtain"
        data-released={!pending || undefined}
        role={pending ? "dialog" : undefined}
        aria-label={pending ? "Initializing portfolio" : undefined}
        aria-modal={pending || undefined}
        aria-hidden={!pending || undefined}
        tabIndex={-1}
        initial={false}
        animate={{ y: pending ? "0%" : "-100%" }}
        transition={{ duration: released ? 0.34 : 2, ease: [0.65, 0, 0.24, 1] }}
        onAnimationComplete={() => { if (!pending) setVisible(false); }}
        onKeyDown={event => {
          if (!pending) return;
          if (event.key === "Escape") {
            event.preventDefault();
            setReleased("skip");
          } else if (event.key === "Tab") {
            event.preventDefault();
            event.currentTarget.querySelector("button")?.focus();
          }
        }}
      >
        <div className="initialization-content">
          <motion.div className="initialization-logo"
            initial={reducedMotion ? false : { opacity: 0.45, filter: "blur(9px)", y: 8 }}
            animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.36, ease: "easeOut" }}
          >
            <RkkyLogo className="initialization-wordmark" />
          </motion.div>
          <p className="initialization-status">
            <span className="sr-only" role="status">{message}</span>
            <DecryptedStatus key={message} text={message} animateText={pending && !reducedMotion} />
          </p>
          <InitializationProgress percent={percent} reducedMotion={reducedMotion} />
        </div>
        {pending && <button type="button" className="initialization-skip" onClick={() => setReleased("skip")}>Skip intro</button>}
      </motion.div>
    )}
  </InitializationContext.Provider>;
}
