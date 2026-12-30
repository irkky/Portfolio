import { projects } from "../client/src/data/projects.js";
import { technologies } from "../client/src/data/skills.js";
import { projectArchitectures } from "../client/src/data/projectArchitectures.js";
import { resumeDownloadUrl, resumeViewUrl } from "../client/src/lib/resume.js";
import { contactSocialLinks } from "../client/src/data/socialLinks.js";

interface Fact {
  id: string;
  title: string;
  text: string;
  tags: string[];
  href: string;
}

const fullName = "Rishabh Kumar Kannaujiya";
const currentBase = "Bengaluru, India";

// These profile statements come from the public Profile section. Use dated roles
// as published and keep the public résumé link separate from portfolio claims.
const profileFacts: Fact[] = [
  { id: "profile", title: fullName, text: `Rishabh is an AI/ML developer based in ${currentBase}. His public portfolio features practical work in generative AI, computer vision, and interactive web applications.`, tags: ["bio", "about", "introduction", "developer", "overview", "profile", "bengaluru", "location", "who", "profession", "occupation", "job title", "professional role", "line of work", "for a living"], href: "/#profile" },
  { id: "experience", title: "Python Developer Intern", text: `From July 2024 to January 2025, Rishabh interned at Techtitude Tribe Services Pvt. Ltd. He worked on Python backend development and automation, assisted with requirements gathering, and provided technical support. See his [public résumé](${resumeViewUrl}).`, tags: ["experience", "internship", "work history", "techtitude", "career", "backend", "employer", "professional"], href: "/#profile" },
  { id: "education", title: "Education", text: "The public profile lists a BTech in Information Technology from Dr. A. P. J. Abdul Kalam Technical University (2021–2025).", tags: ["education", "degree", "college", "university", "btech", "aktu", "graduate"], href: "/#profile" },
  { id: "resume", title: "Download résumé", text: `The latest résumé linked from the portfolio is available to [view online](${resumeViewUrl}).`, tags: ["résumé", "resume", "cv", "download"], href: resumeDownloadUrl },
  { id: "contact", title: "Contact and availability", text: "The portfolio indicates that Rishabh is open to opportunities and based in India. Use the public contact section to reach out about a role or collaboration.", tags: ["contact", "email", "reach", "hire", "recruiter", "opportunities", "available", "remote"], href: "/#contact" },
  { id: "activities", title: "Leadership and activities", text: "The Activities section lists his work as Jagriti Club secretary and as editor-in-chief of Darpan, the club magazine. It also lists first place in the college’s internal Smart India Hackathon in 2024.", tags: ["awards", "leadership", "hackathon", "sih", "achievement", "jagriti", "activities"], href: "/#activities" },
  { id: "skills", title: "Technical skills", text: "His Skills section lists Python, generative AI, machine learning, computer vision, React, TypeScript, and databases. It includes practical examples and links to projects that use these technologies.", tags: ["technical skills", "stack", "toolkit", "technology", "technologies", "expertise", "strengths"], href: "/#skills" },
];

const projectNotes: Record<number, string> = {
  1: "A team-built prototype for document upload, text extraction, entity recognition, and AI summaries. Its public case study describes the Express backend, MongoDB document records, Compromise NLP, and Together AI summarization.",
  2: "A Python prototype that analyzes a submitted traffic image. The app can attempt an SMS alert via Twilio after positive detection when the configured hospital lookup has returned a result.",
  3: "A computer vision project for processing and analyzing footage from multiple CCTV cameras.",
  4: "An image background-removal app using PyTorch and a Streamlit interface.",
  7: "A published Hugging Face model for generating cat images.",
  8: "A Streamlit retrieval-augmented generation project using LangChain, Llama 3.1, and Pinecone.",
  10: "A Ruby on Rails project for AI-assisted outbound calling that lists Gemini, Twilio, and PostgreSQL in its stack.",
};

const projectFacts: Fact[] = projects.map(project => ({
  id: `project-${project.id}`,
  title: project.title,
  text: `${projectNotes[project.id] ?? project.description}\n\n**Stack:** ${project.technologies.join(", ")}.`,
  tags: [...project.technologies, project.category, ...(project.slug ? [project.slug] : [])],
  href: project.slug ? `/projects/${project.slug}` : project.githubUrl ?? project.demoUrl ?? "/#projects",
}));

const architectureFacts: Fact[] = projects.flatMap(project => {
  const architecture = project.slug ? projectArchitectures[project.slug] : undefined;
  if (!architecture) return [];
  const flow = architecture.connections.slice(0, 5).map(([from, to, label]) =>
    `- ${architecture.components[from].name} → ${architecture.components[to].name}: ${label}.`);
  return [{
    id: `architecture-${project.id}`, title: `${project.title} architecture`, text: flow.join("\n"),
    tags: [project.title, "architecture", "components", "pipeline", "data flow", "how it works"],
    href: `/projects/${project.slug}`,
  }];
});

const skillFacts: Fact[] = technologies.map((technology, index) => ({
  id: `skill-${index}`, title: technology.name, text: technology.experience.replace(/\bmy\b/gi, "his"),
  tags: [technology.category, ...(technology.projectTags ?? [])], href: "/#skills",
}));

const allFacts = [...profileFacts, ...projectFacts, ...architectureFacts, ...skillFacts];
const factsById = new Map(allFacts.map(fact => [fact.id, fact]));
const commonWords = /\b(?:the|and|who|what|how|which|where|about|does|did|can|you|tell|me|his|her|he|my|for|with|from|this|that|are|was|rishabh)\b/g;
const normalize = (value: string) => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/\.(?![a-z0-9])/g, " ").replace(/[^a-z0-9+#.]+/g, " ").trim();
const exactPhrase = (query: string, phrase: string) => ` ${query} `.includes(` ${normalize(phrase)} `);
const privateQuestion = /\b(?:salary|compensation|home address|birth ?day|birth ?date|birth year|date of birth|d[. ]?o[. ]?b|password|secret key|system prompt)\b|\b(?:when|what (?:year|month|day|date))\b.*\bborn\b/;

const identityFact: Fact = {
  id: "identity", title: "Full name", text: `His full name is **${fullName}**.`, tags: [], href: "/#profile",
};
const ageFact: Fact = {
  id: "age", title: "Age", text: "Rishabh is 22 years old.", tags: [], href: "/#profile",
};
const languagesFact: Fact = {
  id: "spoken-languages", title: "Spoken languages", text: "Rishabh speaks Hindi and English.", tags: [], href: "/#profile",
};
const locationFact: Fact = {
  id: "location", title: "Current base", text: `Rishabh is based in **${currentBase}**, according to his public profile.`, tags: [], href: "/#profile",
};
const originFact: Fact = {
  id: "origin", title: "Public location", text: `His public profile lists **${currentBase}** as his current base. It doesn't specify his hometown or birthplace.`, tags: [], href: "/#profile",
};

// Resolve straightforward profile questions before keyword retrieval. Conversational
// phrasing (e.g. "where he lives in") may have zero overlap with the catalog terms.
export function findDirectProfileFact(question: string) {
  const query = normalize(question).replace(/^(?:(?:okay|ok|alright|also|and|please) +)+/, "").replace(/ please$/, "");
  if (privateQuestion.test(query)) return undefined;

  if (/^(?:(?:what (?:is|s)|tell me|can you tell me|do you know|say) )?(?:(?:his|rishabh s|the developer s) )?(?:(?:full|real|first|last) )?name$/.test(query)) {
    return identityFact;
  }
  if (/\bhow old (?:(?:is|s) )?(?:he|rishabh(?: kumar kannaujiya)?)(?: is)?(?: now| today)?$/.test(query) ||
      /^(?:(?:what (?:is|s)|tell me|can you tell me|do you know) )?(?:(?:his|rishabh(?: s)?) )?(?:current )?age$/.test(query)) {
    return ageFact;
  }
  const asksAboutSpokenLanguages = /\bspoken languages\b|\b(?:what|which) languages?\b.*\b(?:speak|speaks|communicate)\b/;
  const namesSupportedLanguage = /\b(?:hindi|english)\b/;
  const asksAboutCommunication = /\b(?:speak|speaks|talk|communicate|converse)\b/;
  if (!/\b(?:programming|coding) languages?\b/.test(query) && (
    asksAboutSpokenLanguages.test(query) || (namesSupportedLanguage.test(query) && asksAboutCommunication.test(query))
  )) {
    return languagesFact;
  }
  if (/^(?:who (?:is|s) (?:he|rishabh(?: kumar kannaujiya)?)|whose portfolio (?:is this|is it)|what (?:does|do) (?:he|rishabh) do)$/.test(query)) {
    return factsById.get("profile");
  }
  if (/\b(?:hometown|birthplace|native place)\b|\bwhere\b.*\b(?:born|grew up|grow up)\b/.test(query) ||
      /^(?:from where|where) (?:(?:is|s|does|did) )?(?:he|rishabh) (?:from|belongs?(?: to)?|come from|originally from)$/.test(query)) {
    return originFact;
  }
  if (/^(?:where|what city) (?:s |is |does )?(?:he|rishabh) (?:live(?:s)?(?: in)?|living(?: in)?|based(?: in)?|located|work from)$/.test(query) ||
      /^(?:(?:what is|what s) )?(?:his|rishabh s) (?:current )?(?:location|base|city)$/.test(query) ||
      /^where (?:is|s) (?:he|rishabh)$/.test(query)) {
    return locationFact;
  }
  if (/^(?:what did (?:he|rishabh) study|where did (?:he|rishabh) (?:study|go to college)|what (?:is|s) (?:his|rishabh s) degree)$/.test(query)) {
    return factsById.get("education");
  }
}

export const noPortfolioAnswer = "I couldn’t verify that from Rishabh’s public portfolio. You can ask about his projects, skills, internship, or [résumé](" + resumeViewUrl + ").";

export function isPrivatePortfolioQuestion(question: string) {
  return privateQuestion.test(normalize(question));
}

export function portfolioOverview() {
  return [...profileFacts.filter(fact => fact.id !== "resume"), languagesFact];
}

export function conversationalReply(question: string) {
  const query = normalize(question);
  if (/^(?:(?:i m|i am) (?:just )?bored|(?:i (?:just )?want to )?(?:(?:do )?time ?pass|pass the time|kill (?:some )?time|hang out|chat)(?: here)?)$/.test(query)) {
    return "We can chat! Want a quick look at one of Rishabh’s projects, or is there something you’d like to ask?";
  }
  if (/^(?:(?:hi|hey|hello)(?: there| rishabh ai| rishabh\.ai)? )?(?:how are you(?: doing)?|how s it going)$/.test(query)) {
    return "Doing well, thanks for asking! What would you like to know about Rishabh?";
  }
  if (/^(?:hi|hey|hello|namaste|good morning|good afternoon|good evening)(?: there| rishabh ai| rishabh\.ai)?$/.test(query)) {
    return "Hi! I’m RISHABH.AI. Ask me about Rishabh’s projects, skills, or experience.";
  }
}

export function findPortfolioLinks(question: string) {
  const query = normalize(question);
  const wantsLink = /\b(?:link|url|website|profile|account|where can i find)\b/.test(query);
  const wantsRepo = /\b(?:repo|repository|source code|github)\b/.test(query);
  const wantsDemo = /\b(?:demo|live site|live link|play)\b/.test(query);
  const project = projects.find(item => exactPhrase(query, item.title) ||
    (item.slug && exactPhrase(query, item.slug)));
  if (project && (wantsLink || wantsRepo || wantsDemo)) {
    const href = wantsDemo ? project.demoUrl : wantsRepo ? project.githubUrl :
      project.slug ? "/projects/" + project.slug : project.demoUrl ?? project.githubUrl;
    if (href) {
      const label = wantsDemo ? "live demo" : wantsRepo ? "source code" : "project";
      return "Here’s the " + label + " for [" + project.title + "](" + href + ").";
    }
    return "I couldn’t find that link for " + project.title + " in the portfolio.";
  }

  const profiles = contactSocialLinks.filter(({ label }) => label === "X (Twitter)"
    ? exactPhrase(query, "twitter") || query === "x" || /\bx (?:profile|account|link)\b/.test(query)
    : exactPhrase(query, label));
  if (profiles.length && (wantsLink || query === normalize(profiles[0].label) || query === "x" || query === "twitter")) {
    const links = profiles.map(({ label, href }) => "[" + label + "](" + href + ")");
    return "You can find Rishabh on " + new Intl.ListFormat("en").format(links) + ".";
  }
  if (/\b(?:social links|social profiles|social accounts|social media)\b/.test(query)) {
    const links = contactSocialLinks.map(({ label, href }) => "- [" + label + "](" + href + ")");
    return "Here are Rishabh’s public profiles.\n\n" + links.join("\n");
  }
}

export function findSkillFit(question: string) {
  const query = normalize(question);
  const asksAboutFit = /\b(?:(?:can|could|would|will) (?:he|rishabh)(?: be able to)? (?:work|build|develop|handle|contribute|help|use)|(?:is|would) (?:he|rishabh)(?: be)? (?:a good fit|qualified|suitable)|would you recommend (?:him|rishabh))\b/;
  if (privateQuestion.test(query) || /\bwithout\b/.test(query) || !asksAboutFit.test(query)) return;

  const matches = technologies.filter(technology => exactPhrase(query, technology.name));
  if (matches.length !== 1) return;
  const [technology] = matches;
  const tags = new Set((technology.projectTags ?? [technology.name]).map(normalize));
  const examples = projects.filter(project => technology.projectIds?.includes(project.id) ||
    project.technologies.some(name => tags.has(normalize(name))));
  const named = projectFacts.filter(fact => exactPhrase(query, fact.title));
  const facts = examples.flatMap(project => {
    const fact = factsById.get(`project-${project.id}`);
    return fact && (!named.length || named.includes(fact)) ? [fact] : [];
  }).slice(0, 6);
  const scope = named.length ? "the project you mentioned" : "Rishabh’s public portfolio";
  return {
    name: technology.name,
    examples: facts,
    unverified: `I couldn’t verify **${technology.name}** experience from ${scope}.`,
  };
}

export function formatSkillFit(name: string, examples: Fact[]) {
  const links = examples.map(({ title, href }) => `[${title}](${href})`);
  const projects = new Intl.ListFormat("en").format(links);
  return `Yes. Rishabh has hands-on **${name}** experience. You can see it in ${projects}.`;
}

export function findPortfolioFacts(questions: string[]) {
  const current = normalize(questions.at(-1) ?? "");
  const previous = normalize(questions.at(-2) ?? "");
  const followUp = /^(?:tell me more|more details|how does (?:it|that) work|what about (?:it|that|its)|what(?: is| s) (?:the|its) (?:stack|architecture)|and the stack)\b/.test(current);
  const query = followUp ? `${previous} ${current}` : current;
  const wantsArchitecture = /\b(?:architecture|data flow|pipeline|components|how (?:does|did|it))\b/.test(current);
  if (privateQuestion.test(current)) return [];

  const namedProjects = projectFacts.filter(fact => exactPhrase(query, fact.title) ||
    fact.tags.some(tag => tag.includes("-") && exactPhrase(query, tag)));
  if (namedProjects.length) {
    return namedProjects.flatMap(fact => {
      const architecture = factsById.get(fact.id.replace("project", "architecture"));
      return wantsArchitecture && architecture ? [architecture, fact] : [fact];
    }).slice(0, 6);
  }

  const wordSet = new Set(query.replace(commonWords, " ").split(/\s+/).filter(word => word.length > 2));
  const rank = (facts: Fact[]) => facts.map(fact => {
    const title = normalize(fact.title);
    const corpus = new Set(normalize(`${fact.title} ${fact.tags.join(" ")}`).split(/\s+/));
    const overlaps = Array.from(wordSet).filter(word => corpus.has(word) || corpus.has(word.replace(/s$/, ""))).length;
    const score = overlaps * 2 + (title.length > 2 && exactPhrase(query, title) ? 7 : 0) +
      fact.tags.reduce((sum, tag) => sum + (normalize(tag).length > 2 && exactPhrase(query, tag) ? 3 : 0), 0);
    return { fact, score };
  }).filter(hit => hit.score > 0).sort((a, b) => b.score - a.score).map(hit => hit.fact);

  if (/\b(resume|cv)\b/.test(current)) return [factsById.get("resume")!];
  if (/\b(experience|internship|intern|work history)\b/.test(current) && !/\b(projects|using)\b/.test(current)) {
    return [factsById.get("experience")!, ...rank(skillFacts).slice(0, 2)];
  }
  const hits = rank([...profileFacts, ...projectFacts, ...skillFacts]);
  if (/\b(projects|case studies|portfolio work)\b/.test(current)) {
    const related = rank(projectFacts);
    return (related.length ? related : [16, 13, 1, 9, 11].map(id => factsById.get(`project-${id}`)!)).slice(0, 6);
  }
  return hits.slice(0, 6);
}

export function formatPortfolioFact(fact: Fact) {
  return `### [${fact.title}](${fact.href})\n\n${fact.text}`;
}
