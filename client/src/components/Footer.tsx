import { useState } from "react";
import { ArrowUp } from "lucide-react";
import { clearCardLight, trackCardLight } from "@/lib/cardLighting";
import FooterClock, { bengaluruYear } from "./FooterClock";
import SignatureTextPressure from "./SignatureTextPressure";
import "./Footer.css";

const expertise = [
  "AI/ML Solutions",
  "GenAI & Prompt Engineering",
  "Python Development",
  "Deep Learning",
];

export default function Footer() {
  const [year, setYear] = useState(() => bengaluruYear(new Date()));

  return (
    <footer className="signature-footer" aria-label="Portfolio">
      <div className="signature-shell" onPointerMove={trackCardLight} onPointerLeave={clearCardLight} onPointerCancel={clearCardLight}>
        <div className="signature-status-bar">
          <p className="signature-availability"><span aria-hidden="true" />Open to opportunities</p>
          <p>Based in India</p>
        </div>
        <blockquote className="signature-quote">
          <p>“The future isn't something we predict. It's something we engineer.”</p>
        </blockquote>
        <FooterClock onYearChange={setYear} />

        <div className="signature-expertise">
          <h3>Expertise</h3>
          <ul>
            {expertise.map(skill => <li key={skill}>{skill}</li>)}
          </ul>
        </div>

        <div className="signature-brand">
          <p className="signature-brand-meta">Think. Build. Evolve.</p>
          <SignatureTextPressure />
        </div>

        <div className="signature-base">
          <p>© {year} Rishabh Kumar Kannaujiya. All rights reserved.</p>
          <button
            className="signature-top"
            type="button"
            onClick={event => {
              if (event.detail === 0) document.getElementById("portfolio-main")?.focus({ preventScroll: true });
              const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              window.scrollTo({ top: 0, behavior: reducedMotion ? "instant" : "smooth" });
            }}
          >
            Back to Top
            <span className="signature-top-icon" aria-hidden="true"><ArrowUp size={15} /></span>
          </button>
        </div>
      </div>
    </footer>
  );
}
