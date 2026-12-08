import { motion, useReducedMotion } from "framer-motion";
import { portfolioSections } from "@/lib/portfolioSections";
import Contact from "./Contact";
import Extracurricular from "./Extracurricular";
import Home from "./Home";
import Profile from "./Profile";
import Projects from "./Projects";
import Skills from "./Skills";

const content = {
  home: Home,
  profile: Profile,
  projects: Projects,
  skills: Skills,
  activities: Extracurricular,
  contact: Contact,
};

export default function Portfolio() {
  const reducedMotion = useReducedMotion();

  return portfolioSections.map(({ id, label }) => {
    const SectionContent = content[id];
    return (
      <motion.section
        key={id}
        id={id}
        aria-label={label}
        data-scroll-section={label}
        tabIndex={-1}
        className="scroll-mt-24"
        initial={reducedMotion || id === "home" ? false : { opacity: 0.92 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: "some" }}
        transition={{ duration: reducedMotion ? 0 : 0.25 }}
      >
        <SectionContent />
      </motion.section>
    );
  });
}
