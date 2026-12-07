export const portfolioSections = [
  { id: "home", label: "Home" },
  { id: "profile", label: "Profile" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "activities", label: "Activities" },
  { id: "contact", label: "Contact" },
] as const;

export type SectionId = typeof portfolioSections[number]["id"];

export const portfolioPath = /^\/(?:profile|projects|skills|activities|contact)?\/?$/;

export function sectionHref(id: SectionId) {
  return `/#${id}`;
}

export function scrollToSection(id: SectionId) {
  if (window.location.hash === `#${id}`) {
    document.getElementById(id)?.scrollIntoView({ block: "start" });
  } else {
    window.location.hash = id;
  }
}
