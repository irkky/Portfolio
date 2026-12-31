import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import WebSocket from "ws";

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
async function until(fn, message) {
  for (let i = 0; i < 100; i++) {
    try { const result = await fn(); if (result) return result; } catch {}
    await delay(100);
  }
  throw new Error(message);
}
const portProbe = createServer();
await new Promise(resolve => portProbe.listen(0, "127.0.0.1", resolve));
const port = portProbe.address().port;
await new Promise(resolve => portProbe.close(resolve));
const origin = `http://127.0.0.1:${port}`;
const profile = await mkdtemp(join(tmpdir(), "portfolio-browser-"));
const { devDependencies } = JSON.parse(await readFile("package.json", "utf8"));
const loader = `export async function resolve(specifier, context, nextResolve) {
  const forbidden = ${JSON.stringify(Object.keys(devDependencies))};
  if (forbidden.some(name => specifier === name || specifier.startsWith(name + '/'))) {
    throw new Error('Production imported a development dependency: ' + specifier);
  }
  return nextResolve(specifier, context);
}`;
const register = `import { register } from 'node:module'; register(${JSON.stringify(`data:text/javascript,${encodeURIComponent(loader)}`)}, import.meta.url);`;
const server = spawn(process.execPath, ["--import", `data:text/javascript,${encodeURIComponent(register)}`, "scripts/start.mjs"], {
  env: { ...process.env, PORT: String(port) }, windowsHide: true, stdio: "pipe",
});
const browser = spawn(process.env.BROWSER_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", [
  "--headless=new", "--no-first-run", "--no-default-browser-check", "--remote-debugging-port=0",
  `--user-data-dir=${profile}`, "--enable-unsafe-swiftshader", "about:blank",
], { windowsHide: true, stdio: "ignore" });
let socket;
let passed = 0;
const failures = [];
server.on("error", error => failures.push(error.message));
server.stderr.on("data", data => process.stderr.write(data));
browser.on("error", error => failures.push(error.message));
try {
  await until(async () => (await fetch(origin)).ok, "Production server did not start");
  const browserPort = await until(async () => (await readFile(join(profile, "DevToolsActivePort"), "utf8")).split("\n")[0], "Browser did not start");
  const pages = await (await fetch(`http://127.0.0.1:${browserPort}/json/list`)).json();
  socket = new WebSocket(pages.find(page => page.type === "page").webSocketDebuggerUrl);
  await new Promise(resolve => socket.once("open", resolve));
  let id = 0;
  const pending = new Map();
  socket.on("message", data => {
    const message = JSON.parse(data);
    if (message.id) {
      const entry = pending.get(message.id);
      pending.delete(message.id);
      message.error ? entry.reject(new Error(message.error.message)) : entry.resolve(message.result);
    } else if (message.method === "Runtime.exceptionThrown") {
      failures.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    }
  });
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    pending.set(++id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const result = await call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  const check = async (expression, label) => {
    assert.equal(await evaluate(expression), true, label);
    passed++;
    console.log(`PASS ${label}`);
  };
  // Let resize observers and the next layout pass finish before measuring geometry.
  const settleLayout = () => evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))");
  const navigate = async (path, text, expectedPath = path) => {
    await call("Page.navigate", { url: origin + path });
    await until(() => evaluate(`location.pathname + location.hash === ${JSON.stringify(expectedPath)} && document.body.innerText.includes(${JSON.stringify(text)})`), `Page failed: ${path}`);
    await delay(600);
  };
  const activeSection = (id) => `document.querySelector('.gooey-nav a[aria-current="location"]')?.hash === '#${id}'`;
  const sectionPosition = (id) => `Math.abs(document.getElementById('${id}').getBoundingClientRect().top - 96) < 2`;
  await call("Runtime.enable");
  await call("Page.enable");
  await call("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
  await navigate("/", "Hi, I'm");
  await until(() => evaluate(`sessionStorage.getItem('portfolio-initialized') === '1' &&
    !document.querySelector('.initialization-curtain') && !document.documentElement.classList.contains('portfolio-initializing') &&
    !document.querySelector('main').closest('[inert]')`), "The first-visit initialization did not release the homepage");
  await check(`matchMedia('(prefers-color-scheme: light)').matches &&
    localStorage.getItem('theme') === null &&
    document.documentElement.classList.contains('dark') &&
    getComputedStyle(document.body).backgroundColor === 'rgb(13, 11, 12)'`, "A first visit opens with a Jet Black background even with a light system preference");
  await call("Emulation.setEmulatedMedia", { features: [] });
  await check(`[...document.querySelectorAll('main > section')].map(section => section.id).join('|') === 'home|profile|projects|skills|activities|contact'`, "The main page renders all six sections in order");
  await check(`[...document.querySelectorAll('.scroll-indicator-marker')].map(marker => marker.hash.slice(1)).join('|') ===
    [...document.querySelectorAll('main > section')].map(section => section.id).join('|')`, "The scroll rail links to the actual portfolio sections");
  await check(`[...document.querySelectorAll('main > section')].every(section => getComputedStyle(section).scrollMarginTop === '96px')`, "All sections have the navbar scroll offset");
  await check(`!document.querySelector('a button')`, "Home actions use single links");
  await check(`!document.querySelector('#home button[aria-label="Scroll to featured statistics"]') && !document.querySelector('#home').textContent.includes('Projects Completed')`, "Home omits the statistics strip and scroll arrow");
  await check(`[...document.querySelectorAll('#home .hero-cta')].slice(0, 2).map(link => link.hash).join('|') === '#projects|#contact'`, "Hero links target their sections");
  await evaluate(`document.querySelector('nav a[href="#projects"]').focus()`);
  await call("Input.dispatchKeyEvent", { type: "keyDown", key: " ", code: "Space", windowsVirtualKeyCode: 32 });
  await call("Input.dispatchKeyEvent", { type: "keyUp", key: " ", code: "Space", windowsVirtualKeyCode: 32 });
  await check(`location.pathname === '/' && location.hash === ''`, "Space does not follow a section link");
  await check(`getComputedStyle(document.activeElement).outlineStyle !== 'none'`, "Keyboard focus is visible");
  await evaluate(`window.sawRouteFallback = false;
    new MutationObserver(() => {
      if (document.querySelector('main').textContent.includes('Loading page')) window.sawRouteFallback = true;
    }).observe(document.querySelector('main'), { childList: true, subtree: true });`);
  await call("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await call("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await until(() => evaluate(`location.pathname === '/' && location.hash === '#projects' && ${sectionPosition("projects")} && ${activeSection("projects")}`), "Enter did not scroll to Projects");
  passed++; console.log("PASS Enter scrolls to Projects and updates the active pill");
  await check(`!window.sawRouteFallback`, "First navigation shows no loading screen");
  await evaluate(`document.getElementById('skills').scrollIntoView({behavior:'instant'})`);
  await until(() => evaluate(`location.hash === '#projects' && ${activeSection("skills")}`), "Scroll spy did not follow manual scrolling");
  passed++; console.log("PASS Scroll spy follows the visible section without changing the URL");
  await until(() => evaluate(`document.querySelector('.scroll-indicator-marker[aria-current="location"]')?.hash === '#skills'`),
    "The scroll rail did not highlight the visible section");
  await evaluate(`document.getElementById('projects').scrollIntoView({behavior:'instant'})`);
  const projectToggle = `document.querySelector('button[aria-controls="project-grid"]')`;
  const featuredTitles = "Twiggy Genie|History of India|PARKLAB 3D|Article Forge|LegalMate|Accident Detection";
  const firstSixProjects = `[...document.querySelectorAll('#project-grid article h3')].map(title => title.textContent).join('|') === ${JSON.stringify(featuredTitles)}`;
  await check(`${firstSixProjects} && ${projectToggle}.textContent === 'Show More Projects'`, "Projects starts with the first six in order");
  await check(`(() => {
    const lead = document.querySelector('#project-grid article');
    return ['/projects/twiggy-genie', 'https://github.com/irkky/twiggy-genie', 'https://twiggy-genie-jade.vercel.app/']
      .every(url => lead.querySelector('a[href="' + url + '"]'));
  })()`, "Twiggy Genie links to its case study, repository and live demo");
  await evaluate(`${projectToggle}.focus()`);
  await call("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await call("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  const allProjectsShown = `document.querySelectorAll('#project-grid article').length === 16 && ${projectToggle}.getAttribute('aria-expanded') === 'true'`;
  await until(() => evaluate(allProjectsShown), "Projects did not expand");
  await check(`${allProjectsShown} && ${projectToggle}.textContent === 'Show Less' && document.activeElement === document.querySelectorAll('#project-grid article')[6] && !!document.querySelector('#project-grid a[href="https://github.com/irkky/Virtual-trial-room"]')`, "Show More Projects reveals the catalog and focuses the first added card for keyboard users");
  await check(`document.querySelectorAll('#project-grid .project-cover').length === 16 &&
    !document.querySelector('.media-preview[src]') &&
    !performance.getEntriesByType('resource').some(entry => entry.name.endsWith('.mp4'))`,
    "All cards have covers without preloading video");
  const mediaKey = async (key, windowsVirtualKeyCode) => {
    for (const type of ["keyDown", "keyUp"]) {
      await call("Input.dispatchKeyEvent", { type, key, code: key, windowsVirtualKeyCode,
        text: key === "Enter" && type === "keyDown" ? "\r" : undefined });
    }
  };
  const openGallery = async title => {
    await evaluate(`(() => {
      const card = [...document.querySelectorAll('#project-grid article')].find(el => el.querySelector('h3').textContent === ${JSON.stringify(title)});
      card.focus({ preventScroll: true });
      card.click();
    })()`);
    await until(() => evaluate(`document.activeElement?.getAttribute('aria-label') === 'Close project details'`), "Project details did not receive focus");
    await evaluate(`document.querySelector('.media-open').focus(); document.activeElement.click()`);
    await until(() => evaluate(`!!document.querySelector('dialog.media-gallery:modal')`), "Gallery did not open");
  };
  const closeGallery = async () => {
    await mediaKey("Escape", 27);
    await until(() => evaluate(`!document.querySelector('.media-gallery') && document.activeElement.matches('.media-open')
      && document.body.style.overflow === 'hidden'`), "Gallery did not return focus and scroll lock to details");
    await mediaKey("Escape", 27);
    await until(() => evaluate(`!document.querySelector('[role=dialog]') && document.activeElement.matches('article')`), "Project focus not restored");
  };
  await openGallery("Twiggy Genie");
  await mediaKey("ArrowRight", 39);
  await evaluate(`document.querySelector('.media-play').click()`);
  await until(() => evaluate(`document.querySelector('.media-gallery video')?.currentTime > 0`), "Twiggy Genie preview did not play");
  await closeGallery();
  await openGallery("History of India");
  await evaluate(`document.querySelector('[aria-label="Zoom in"]').click()`);
  await check(`document.querySelector('.media-zoom output').textContent === '150%' &&
    !!document.querySelector('.media-viewport.zoomed')`, "Screenshot viewer enables zoom and pan");
  await mediaKey("ArrowRight", 39);
  await check(`document.querySelector('.media-gallery video').paused && !!document.querySelector('.media-play')`,
    "Gallery videos await explicit playback");
  await evaluate(`document.querySelector('.media-play').click()`);
  await until(() => evaluate(`document.querySelector('.media-gallery video')?.currentTime > 0`), "Gallery video did not play");
  await closeGallery();
  await openGallery("Background Remover");
  await evaluate(`document.querySelector('.media-compare input').focus()`);
  await mediaKey("ArrowRight", 39);
  await check(`document.querySelector('.media-compare input').value === '51' &&
    document.querySelectorAll('.media-compare img').length === 2`, "Comparison slider owns arrow keys inside the gallery");
  await closeGallery();
  await check(`${allProjectsShown} && document.body.style.overflow === ''`, "Closing galleries preserves expanded projects and restores scrolling");
  await check(`!performance.getEntriesByType('resource').some(entry => entry.name.includes('ProjectConstellation'))`, "The grid does not load the constellation");
  const switchView = async name => {
    await evaluate(`[...document.querySelectorAll('.project-views button')].find(button => button.textContent === '${name}').click()`);
    await until(() => evaluate(`!!document.querySelector('${name === "Grid" ? "#project-grid" : ".sky-chart"}')`), "Project view did not switch");
  };
  await switchView("Constellation");
  await check(`document.querySelectorAll('[data-star]').length === 16 &&
    new Set([...document.querySelectorAll('[data-star]')].map(node => node.dataset.star)).size === 16 &&
    document.querySelector('[data-star="16"]').ariaPressed === 'true' &&
    document.querySelectorAll('.sky-links line').length === 5 &&
    document.querySelectorAll('#sky-neighbors button').length === 3 && !document.querySelector('#project-grid')`,
    "All stars appear once with Twiggy Genie selected and five connections");
  await evaluate(`document.querySelector('[aria-controls="sky-neighbors"]').click()`);
  await check(`[...document.querySelectorAll('#sky-neighbors button span')].map(el => el.firstChild.textContent).join('|') ===
    'History of India|Article Forge|PARKLAB 3D|LegalMate|AI Calling System' &&
    document.querySelector('#sky-neighbors small').textContent === 'Next.js · React · TypeScript'`, "Related projects rank by shared technology count and display the exact matches");
  await evaluate(`document.querySelector('#sky-neighbors button').click()`);
  await check(`document.activeElement.dataset.star === '11' && document.querySelector('#sky-preview-title').textContent === 'History of India'`,
    "Following a connection focuses the destination star and updates its preview");
  await mediaKey("ArrowRight", 39);
  await check(`document.activeElement.matches('[data-star]:not([data-star="11"])') && document.querySelector('[data-star="11"]').ariaPressed === 'true'`, "Arrow navigation explores stars without changing selection");
  await mediaKey("Enter", 13);
  await check(`document.activeElement.ariaPressed === 'true'`, "Enter selects the focused star");
  await evaluate(`document.querySelector('[data-star="16"]').click()`);
  await evaluate(`document.querySelector('.sky-summary button').focus(); document.activeElement.click()`);
  await until(() => evaluate(`document.activeElement?.getAttribute('aria-label') === 'Close project details'`), "Constellation did not open project details");
  await evaluate(`document.querySelector('.media-open').focus(); document.activeElement.click()`);
  await until(() => evaluate(`!!document.querySelector('dialog.media-gallery:modal')`), "Constellation gallery did not open");
  await mediaKey("Escape", 27);
  await until(() => evaluate(`document.activeElement.matches('.media-open')`), "Gallery did not return to project details");
  await mediaKey("Escape", 27);
  await until(() => evaluate(`!document.querySelector('[role=dialog]') && document.activeElement.matches('.sky-summary button')`), "Closing details did not restore the preview button");
  await check(`document.querySelector('[data-star="16"]').ariaPressed === 'true' && document.body.style.overflow === ''`, "Gallery and details preserve the selected project and restore scrolling");
  await switchView("Grid");
  await check(allProjectsShown, "The expanded grid survives a constellation visit");
  await switchView("Constellation");
  await call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await check(`getComputedStyle(document.querySelector('.sky-twinkle')).animationName === 'none'`, "Reduced motion keeps the star field still");
  const chartFits = `(() => {
    const chart = document.querySelector('.sky-chart').getBoundingClientRect();
    const buttons = [...document.querySelectorAll('.sky-node')].map(el => el.getBoundingClientRect());
    const labels = [...document.querySelectorAll('.sky-label, .sky-heading')].map(el => el.getBoundingClientRect());
    return document.documentElement.scrollWidth === document.documentElement.clientWidth && buttons.length > 0 &&
      buttons.every(b => b.width >= 44 && b.height >= 44 && b.left >= chart.left && b.right <= chart.right && b.top >= chart.top && b.bottom <= chart.bottom) &&
      labels.every((label, i) => labels.slice(i+1).every(other =>
        label.right <= other.left || label.left >= other.right || label.bottom <= other.top || label.top >= other.bottom));
  })()`;
  for (const width of [900, 1024, 1440, 1920, 768, 375, 320]) {
    await call("Emulation.setDeviceMetricsOverride", { width, height: 800, deviceScaleFactor: 1, mobile: width < 900 });
    await until(() => evaluate(`document.querySelectorAll('[data-star]').length === ${width < 900 ? 7 : 16} && ${chartFits}`), `Star chart does not fit at ${width}`);
  }
  await check(chartFits, "Project labels and touch targets fit from 320 to 1920 px");
  await evaluate(`document.querySelector('.sky-toolbar button').click()`);
  await check(`document.querySelectorAll('[data-cluster]').length === 5 && document.activeElement.dataset.cluster === 'GenAI' && ${chartFits}`, "Compact map returns to the originating category");
  for (const [name, count] of [["Web", 2], ["Web Scraping", 1], ["3D & IoT", 2], ["Computer Vision", 4], ["GenAI", 7]]) {
    await evaluate(`document.querySelector('[data-cluster="${name}"]').click()`);
    await settleLayout();
    await check(`document.querySelectorAll('[data-star]').length === ${count} && ${chartFits}`, `Compact ${name} cluster fits 320px`);
    if (name !== "GenAI") await evaluate(`document.querySelector('.sky-toolbar button').click()`);
  }
  await evaluate(`document.querySelector('#sky-neighbors button').click()`);
  await check(`document.querySelectorAll('[data-star]').length === 2 && document.activeElement.dataset.star === '11'`, "Compact related links move across categories");
  await evaluate(`document.querySelector('#project-search').focus()`);
  await call("Input.insertText", { text: "MCP" });
  await until(() => evaluate(`document.querySelectorAll('[data-star]').length === 1 && document.querySelector('#sky-preview-title').textContent === 'Twiggy Genie'`), "Search did not select the single matching project");
  await switchView("Grid");
  await check(`document.querySelectorAll('#project-grid article').length === 1 && document.querySelector('#project-search').value === 'MCP'`, "Search persists across project views");
  await switchView("Constellation");
  await evaluate(`document.querySelector('#project-search').focus()`);
  await call("Input.insertText", { text: "missing" });
  await until(() => evaluate(`!document.querySelector('.sky-chart') && document.querySelector('#projects').textContent.includes("No projects found")`), "No results state missing");
  await evaluate(`document.querySelector('#projects .case-panel button').click()`);
  await until(() => evaluate(`!!document.querySelector('[data-cluster]')`), "Reset did not restore the five categories");
  await call("Emulation.setEmulatedMedia", { features: [] });
  await call("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await switchView("Grid");
  await evaluate(`${projectToggle}.click()`);
  await evaluate(`${projectToggle}.focus(); ${projectToggle}.click()`);
  await check(`${firstSixProjects} && ${projectToggle}.getAttribute('aria-expanded') === 'false'`, "Show Less collapses to the original six");
  await evaluate(`${projectToggle}.click(); [...document.querySelectorAll('#projects button')].find(button => button.textContent.startsWith('GenAI')).click()`);
  await check(`document.querySelectorAll('#project-grid article').length === 6 && document.querySelector('#project-grid article h3').textContent === 'Twiggy Genie' && ${projectToggle}.getAttribute('aria-expanded') === 'false'`, "Twiggy Genie leads the collapsed GenAI category");
  await switchView("Constellation");
  await check(`document.querySelectorAll('[data-star]').length === 7 && document.querySelectorAll('.sky-links line').length === 2`, "The constellation respects the GenAI filter and limits connections to matches");
  await switchView("Grid");
  await evaluate(`${projectToggle}.click()`);
  await check(`document.querySelectorAll('#project-grid article').length === 7`, "Show More reveals all seven GenAI projects");
  await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Web Apps')).click()`);
  await until(() => evaluate(`Array.from(document.querySelectorAll('article h3')).map(title => title.textContent).sort().join('|') === 'History of India|LegalMate'`), "Web Apps filter failed");
  passed++; console.log("PASS Project category filtering");
  await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('3D & IoT')).click()`);
  await check(`Array.from(document.querySelectorAll('article h3')).map(title => title.textContent).sort().join('|') === 'PARKLAB 3D|Relay — ESP32 Virtual Ball Passing'`, "3D & IoT filter shows the two hardware projects");
  await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('All Projects')).click(); document.querySelector('#project-search').focus()`);
  await check(firstSixProjects, "Changing categories resets the project expansion");
  await call("Input.insertText", { text: "LegalMate" });
  await until(() => evaluate(`document.querySelectorAll('article').length === 1 && document.querySelector('article').textContent.includes('LegalMate')`), "Project search failed");
  passed++; console.log("PASS Project text search");
  await check(`!${projectToggle}`, "Search results under six hide the toggle");
  const activitiesToggle = `document.querySelector('button[aria-controls="activity-grid"]')`;
  const activityTitles = `[...document.querySelectorAll('#activity-grid h3')].map(heading => heading.textContent)`;
  const firstSixActivities = ["Secretary — Jagriti Club (Social & Welfare)", "Editor-in-Chief — “Darpan” (Jagriti Club)", "Treasurer — Photography & Fine Arts Club", "Coordinator — Literary Club", "Event Organizer & Anchor", "Team Leader (Skit [Drama], Street Play)"];
  const activitiesCollapsed = `JSON.stringify(${activityTitles}) === ${JSON.stringify(JSON.stringify(firstSixActivities))}`;
  await check(`${activitiesCollapsed} && ${activitiesToggle}.textContent === 'Show More Activities' && document.querySelectorAll('#activities h4').length === 4`, "Activities starts with the original six and retains all achievements");
  await evaluate(`${activitiesToggle}.focus()`);
  await call("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await call("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  const activitiesExpanded = `${activityTitles}.slice(6).join('|') === 'Hackathon — SIH 2024 (Internal)|Hobbies: Chess & Photography'`;
  await until(() => evaluate(activitiesExpanded), "Activities did not expand");
  await check(`${activitiesExpanded} && ${activitiesToggle}.textContent === 'Show Less' && document.activeElement === document.querySelectorAll('#activity-grid a')[6]`, "Show More Activities reveals the remaining cards and focuses the first new link for keyboard users");
  await until(() => evaluate(`[...document.querySelectorAll('#activity-grid > div')].slice(6).every(card => getComputedStyle(card).opacity === '1')`), "The revealed activity cards did not finish their entrance");
  await evaluate(`${activitiesToggle}.click()`);
  await check(`${activitiesCollapsed} && ${activitiesToggle}.getAttribute('aria-expanded') === 'false'`, "Show Less restores the original six activities");
  for (const [width, height] of [[1280,800], [375,600], [320,480]]) {
    await call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await evaluate(`document.querySelector('article').focus(); document.querySelector('article').click()`);
    await until(() => evaluate(`!!document.querySelector('[role="dialog"]')`), "Dialog did not open");
    await delay(400);
    await check(`document.body.style.overflow === 'hidden'`, `Background locked at ${width}`);
    await check(`(() => { const d = document.querySelector('[role="dialog"]'); const r = d.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && getComputedStyle(d).overflowY === 'auto'; })()`, `Dialog fits and scrolls at ${width}`);
    await check(`document.activeElement.getAttribute('aria-label') === 'Close project details'`, `Dialog receives focus at ${width}`);
    await call("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9, modifiers: 8 });
    await check(`document.activeElement === document.querySelector('[role="dialog"] a:last-child')`, `Shift-Tab stays inside dialog at ${width}`);
    await call("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await check(`document.activeElement.getAttribute('aria-label') === 'Close project details'`, `Tab wraps to dialog close at ${width}`);
    await call("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await until(() => evaluate(`!document.querySelector('[role="dialog"]')`), "Dialog exit did not finish");
    await check(`!document.querySelector('[role="dialog"]') && document.body.style.overflow === '' && document.activeElement.matches('article')`, `Escape restores scroll and focus at ${width}`);
  }
  for (const [slug, title] of [["twiggy-genie", "Twiggy Genie"], ["india-through-time", "History of India"], ["parklab-3d", "PARKLAB 3D"], ["article-forge", "Article Forge"]]) {
    await navigate(`/projects/${slug}`, title);
    await until(() => evaluate(`document.querySelector('main h1')?.textContent === ${JSON.stringify(title)} && document.querySelector('main header img')?.naturalWidth > 0`), `Case study or screenshot missing: ${slug}`);
    await check(`document.documentElement.scrollWidth === document.documentElement.clientWidth`, `Case study fits 320 px: ${slug}`);
  }
  await check(`!document.querySelector('.react-flow') && !performance.getEntriesByType('resource').some(entry => /SystemArchitecture.+\\.js$/.test(entry.name))`, "React Flow stays unloaded above the architecture section");
  await call("Emulation.setTouchEmulationEnabled", { enabled: true });
  const openDiagram = async () => {
    await evaluate(`document.getElementById('architecture-title').scrollIntoView({ block: 'center', behavior: 'instant' })`);
    await until(() => evaluate(`document.querySelectorAll('.architecture-node').length >= 5 && !!document.querySelector('.react-flow__edge-path')`), "Architecture canvas or connections did not load");
  };
  await openDiagram();
  await settleLayout();
  await check(`(() => {
    const canvas = document.querySelector('.architecture-canvas').getBoundingClientRect();
    const controls = document.querySelector('.react-flow__controls').getBoundingClientRect();
    return getComputedStyle(document.querySelector('.react-flow__pane')).touchAction === 'pan-y' &&
      [...document.querySelectorAll('.architecture-node')].every(node => {
        const rect = node.getBoundingClientRect();
        return rect.left >= canvas.left && rect.right <= canvas.right && rect.top >= canvas.top && rect.bottom <= controls.top;
      });
  })()`, "Architecture nodes fit at 320 px and allow vertical touch scrolling");
  await call("Emulation.setTouchEmulationEnabled", { enabled: false });
  await call("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await call("Emulation.setFocusEmulationEnabled", { enabled: true });
  for (const [slug, title, node] of [
    ["twiggy-genie", "Twiggy Genie", "Checkout approval"],
    ["legalmate", "LegalMate", "Generate summary"],
    ["accident-detection", "Accident Detection", "Alert decision"],
    ["ai-blog-agent", "AI Blog Agent", "Evaluate article"],
    ["india-through-time", "History of India", "Chapter readers"],
    ["parklab-3d", "PARKLAB 3D", "Joystick"],
    ["article-forge", "Article Forge", "Public article API"],
  ]) {
    await navigate(`/projects/${slug}`, title);
    await openDiagram();
    await check(`!!document.querySelector('main header .media-open[aria-haspopup="dialog"]')`, `Case study gallery available for ${slug}`);
    await until(() => evaluate(`(() => {
      const button = [...document.querySelectorAll('.architecture-node')].find(button => button.querySelector('strong').textContent === ${JSON.stringify(node)});
      button.focus();
      return document.activeElement === button;
    })()`), `Architecture node could not be focused: ${slug}`);
    await call("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
    await call("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
    const diagramSelected = `document.querySelector('.architecture-detail h3').textContent === ${JSON.stringify(node)} &&
      document.querySelector('.architecture-node[aria-pressed="true"] strong').textContent === ${JSON.stringify(node)} &&
      !!document.querySelector('.architecture-detail a[href^="https://github.com/irkky/"]') &&
      !!document.querySelector('.react-flow__edge.animated path[marker-end]')`;
    await until(() => evaluate(diagramSelected), `Keyboard selection did not update the inspector and arrows: ${slug}`);
    await check(diagramSelected, `Case study has interactive, sourced architecture: ${slug}`);
  }
  const clickedNode = await evaluate(`(() => {
    const button = document.querySelector('.architecture-node');
    button.scrollIntoView({ block: 'center', behavior: 'instant' });
    const { x, y, width, height } = button.getBoundingClientRect();
    return { x: x + width / 2, y: y + height / 2 };
  })()`);
  await call("Input.dispatchMouseEvent", { type: "mousePressed", button: "left", clickCount: 1, ...clickedNode });
  await call("Input.dispatchMouseEvent", { type: "mouseReleased", button: "left", clickCount: 1, ...clickedNode });
  await until(() => evaluate(`document.querySelector('.architecture-detail h3').textContent === 'Editorial studio'`), "Clicking the node did not update the inspector");
  await evaluate(`window.architectureFit = getComputedStyle(document.querySelector('.react-flow__viewport')).transform; document.querySelector('.react-flow__controls-zoomin').click()`);
  await until(() => evaluate(`window.architectureFit !== getComputedStyle(document.querySelector('.react-flow__viewport')).transform`), "Zoom control did not change the view");
  await evaluate(`document.querySelector('.react-flow__controls-fitview').click()`);
  await until(() => evaluate(`window.architectureFit === getComputedStyle(document.querySelector('.react-flow__viewport')).transform`), "Fit control did not restore the view");
  await call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await navigate("/projects/article-forge", "Article Forge");
  await openDiagram();
  await check(`!document.querySelector('.react-flow__edge.animated') && !!document.querySelector('.react-flow__edge-path[marker-end]')`, "Reduced motion keeps the architecture arrows static");
  await call("Emulation.setEmulatedMedia", { features: [] });
  await evaluate(`document.querySelector('main a[href="/#projects"]').click()`);
  await until(() => evaluate(`location.pathname === '/' && location.hash === '#projects' && ${sectionPosition("projects")}`), "Case study could not return to the Projects section");
  passed++; console.log("PASS Case studies link back to the Projects section");
  await navigate("/profile", "My Journey", "/#profile");
  await check(sectionPosition("profile"), "Legacy Profile URL resolves to the section");
  await check(`getComputedStyle(document.querySelector('.pc-card-wrapper')).touchAction.includes('pan-y')`, "Profile allows vertical touch scrolling");
  await navigate("/missing-page", "404 Page Not Found");
  await check(`getComputedStyle(document.querySelector('main h1')).color === getComputedStyle(document.querySelector('main')).color`, "404 heading uses readable theme color");
  const fallback = await call("Page.addScriptToEvaluateOnNewDocument", { source: `HTMLCanvasElement.prototype.getContext = () => null;` });
  await navigate("/", "Hi, I'm");
  await check(`document.querySelector('#home [data-black-hole]')?.dataset.renderer === undefined &&
    getComputedStyle(document.querySelector('#home [data-black-hole]')).backgroundImage.includes('radial-gradient') &&
    !!document.querySelector('#home a[href="#projects"]')`, "Home shows the black-hole fallback without a graphics context");
  await call("Page.removeScriptToEvaluateOnNewDocument", { identifier: fallback.identifier });
  await call("Emulation.setDeviceMetricsOverride", { width: 375, height: 600, deviceScaleFactor: 1, mobile: false });
  await call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await navigate("/?motion=reduced", "Hi, I'm", "/");
  await until(() => evaluate(`(() => {
    const layer = document.querySelector('[data-black-hole]');
    return layer && (layer.dataset.renderer === 'webgl' || !layer.querySelector('canvas').getContext('webgl'));
  })()`), "Ember did not draw its first frame");
  await check(`(() => {
    const layer = document.querySelector('[data-black-hole]');
    const style = getComputedStyle(layer);
    const canvas = layer.querySelector('canvas');
    return style.getPropertyValue('--hero-highlight').trim().toLowerCase() === '#ffe7c2' &&
      style.getPropertyValue('--hero-edge').trim().toLowerCase() === '#ff7a27' &&
      (canvas.getContext('webgl') ? layer.dataset.renderer === 'webgl' : style.backgroundImage.includes('radial-gradient'));
  })()`, "Reduced motion shows the Ember palette with a ready renderer or a static fallback");
  // The optional canvas must fit above the copy and remain a real wave button.
  const astronautFits = `(() => {
    const button = document.querySelector('#home button.hero-astronaut');
    const canvas = button?.querySelector('canvas');
    if (!canvas || getComputedStyle(button).visibility !== 'visible') return false;
    const bounds = canvas.getBoundingClientRect();
    const hero = document.querySelector('.hero-stage').getBoundingClientRect();
    return button.getAttribute('aria-label') === 'Wave to the astronaut' &&
      button.clientWidth >= 44 && button.clientHeight >= 44 &&
      bounds.left >= hero.left + 15 && bounds.top >= hero.top + 15 &&
      [...document.querySelectorAll('.hero-title > .blur-text-word, .hero-name, .hero-role, .hero-description, .hero-cta')].every(el => {
        const box = el.getBoundingClientRect();
        return bounds.right + 15 <= box.left || bounds.bottom + 15 <= box.top;
      });
  })()`;
  if (await evaluate(`document.querySelector('[data-black-hole]').dataset.renderer === 'webgl'`)) {
    await until(() => evaluate(astronautFits), "Reduced-motion astronaut did not settle clear of the hero text");
    await evaluate(`window.astroPose = document.querySelector('.hero-astronaut').style.transform`);
    await evaluate(`document.querySelector('.hero-astronaut').focus({ preventScroll: true })`);
    await mediaKey("Enter", 13);
    await delay(200);
    await check(`window.astroPose === document.querySelector('.hero-astronaut').style.transform &&
      document.querySelector('.hero-astronaut').dataset.movable === 'false'`, "Reduced motion holds the astronaut still during a greeting");
    await evaluate(`document.querySelector('.hero-astronaut').blur()`);
  }
  // Inspect the actual shader inputs without adding any test hooks to the hero.
  const skyState = `(() => {
    const canvas = document.querySelector('[data-black-hole] canvas');
    const gl = canvas.getContext('webgl');
    const program = gl.getParameter(gl.CURRENT_PROGRAM);
    const uniform = name => gl.getUniform(program, gl.getUniformLocation(program, name));
    const [phase, , limit] = uniform('u_meteor');
    const [pullback, fade] = uniform('u_camera');
    return { time: uniform('u_skyTime'), phase, limit, pullback, fade, pulse: uniform('u_pulse'),
      clearance: document.querySelector('.hero-content').offsetTop - canvas.clientHeight * limit };
  })()`;
  const signalOrb = 'document.querySelector(".ai-header-orb[data-signaling]")';
  const spotlight = 'document.querySelector(".ai-overlay")?.style.getPropertyValue("--ai-spot")';
  const openChat = async () => {
    await evaluate('document.querySelector(".ai-launcher").click()');
    await until(() => evaluate('!!document.querySelector(\'.ai-panel[data-state="open"]\')'), "Assistant did not open");
  };
  const closeChat = async () => {
    await mediaKey("Escape", 27);
    await until(() => evaluate('!document.querySelector(".ai-panel")'), "Assistant did not close");
  };
  for (const [width, height, deviceScaleFactor] of [[320, 605, 1], [768, 1024, 1], [1280, 800, 1], [1920, 1080, 1], [390, 844, 2]]) {
    // At phone widths a desktop scrollbar would take 15px from the hero.
    await call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: width < 640 });
    await until(() => evaluate(`(() => {
      const layer = document.querySelector('[data-black-hole]');
      const canvas = layer.querySelector('canvas');
      const gl = canvas.getContext('webgl');
      if (!gl) return getComputedStyle(layer).backgroundImage.includes('radial-gradient');
      return layer.dataset.renderer === 'webgl' && canvas.clientWidth > 0 &&
        gl.drawingBufferWidth === canvas.clientWidth * devicePixelRatio &&
        gl.drawingBufferHeight === canvas.clientHeight * devicePixelRatio;
    })()`), `Ember canvas is being scaled up at ${width}px / ${deviceScaleFactor}x`);
    if (await evaluate(`document.querySelector('[data-black-hole]').dataset.renderer === 'webgl'`)) {
      await until(() => evaluate(astronautFits), `Astronaut did not clear the hero copy at ${width}px`);
      const sky = await evaluate(skyState);
      assert.equal(sky.time, 0);
      assert.equal(sky.phase, 0);
      assert.equal(sky.pullback, 0);
      assert.equal(sky.fade, 0);
      assert.ok(width === 320 ? sky.limit === 0 : sky.limit > 0 && sky.clearance >= 15,
        `Shooting star path does not respect the copy at ${width}px`);
      passed++;
      console.log(`PASS Static sky and shooting star clearance at ${width}px`);
      if (width === 1280) {
        await openChat();
        await check(`getComputedStyle(${signalOrb}, "::after").animationName === "none" &&
          !${spotlight} && ${skyState}.time === 0`, "Reduced motion uses a static chat accent without changing the sky");
        await closeChat();
      }
    }
    passed++;
    console.log(`PASS Ember uses native resolution or CSS fallback at ${width}px / ${deviceScaleFactor}x`);
  }
  if (await evaluate(`document.querySelector('[data-black-hole]').dataset.renderer === 'webgl'`)) {
    await call("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await call("Emulation.setEmulatedMedia", { features: [] });
    await call("Input.dispatchMouseEvent", { type: "mouseMoved", x: 314, y: 120 });
    const streak = await until(async () => {
      const sky = await evaluate(skyState);
      return sky.phase > 0 && sky;
    }, "The first shooting star never appeared");
    assert.ok(Math.abs(streak.time - streak.phase - 7) < 0.001, "Hover changed shooting star timing");
    const astronaut = "document.querySelector('.hero-astronaut')";
    const suitLight = `(() => {
      const canvas = ${astronaut}.querySelector('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      const program = gl.getParameter(gl.CURRENT_PROGRAM);
      const uniform = name => gl.getUniform(program, gl.getUniformLocation(program, name));
      return { flash: uniform('uFlash'), glint: uniform('uGlint')[1], signal: uniform('uSignal') };
    })()`;
    await until(() => evaluate(`${suitLight}.glint > .05`), "The visor missed the shooting star");
    await until(() => evaluate(`${skyState}.phase === 0`), "Shooting star did not fade");
    await until(() => evaluate(`${suitLight}.glint < .01`), "Meteor reflection did not fade");
    const suitCenter = `(() => {
      const box = ${astronaut}.getBoundingClientRect();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    })()`;
    await evaluate(`window.suitClicks = 0; ${astronaut}.addEventListener('click', () => window.suitClicks++)`);
    await call("Emulation.setTouchEmulationEnabled", { enabled: true });
    const touchSuit = (type, point) => call("Input.dispatchTouchEvent", { type, touchPoints: point ? [point] : [] });
    const start = await evaluate(suitCenter);
    await touchSuit("touchStart", start);
    await touchSuit("touchMove", { x: start.x + 90, y: start.y + 3 });
    await until(() => evaluate(`${astronaut}.dataset.dragging === 'true' && ${suitCenter}.x > ${start.x + 32}`), "Touch drag failed");
    await check(`Math.abs(${suitCenter}.y - ${start.y}) < 4 && scrollY === 0 && ${astronautFits}`, "Horizontal touch drag preserves altitude and clearance");
    await touchSuit("touchEnd");
    await until(() => evaluate(`${suitCenter}.x < ${start.x + 14}`), "Release did not return to orbit");
    await check(`window.suitClicks === 0 && ${skyState}.pulse === 1`, "A drag triggers neither a greeting nor a disk impulse");
    await touchSuit("touchStart", await evaluate(suitCenter));
    await touchSuit("touchEnd");
    await until(() => evaluate("window.suitClicks === 1"), "Tap did not wave");
    await check(`${skyState}.pulse === 1 && getComputedStyle(${astronaut}).touchAction.includes('pan-y')`, "A tap keeps the disk still and preserves page gestures");
    await call("Emulation.setTouchEmulationEnabled", { enabled: false });
    for (const type of ["mousePressed", "mouseReleased"]) {
      await call("Input.dispatchMouseEvent", { type, x: 315, y: 104, button: "left", clickCount: 1 });
    }
    await until(() => evaluate(`${suitLight}.flash > .5 && ${skyState}.pulse < 1`), "The astronaut did not react to the black hole");
    await check(astronautFits, "Gravity reaction stays clear of hero copy");
    await call("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await until(() => evaluate(`${skyState}.pulse === 1 && ${suitCenter}.x > 140 && ${astronautFits}`), "Desktop astronaut did not settle");
    const anchor = await evaluate(suitCenter);
    await call("Input.dispatchMouseEvent", { type: "mousePressed", ...anchor, button: "left", clickCount: 1 });
    await call("Input.dispatchMouseEvent", { type: "mouseMoved", x: 750, y: 500, button: "left", buttons: 1 });
    await until(() => evaluate(`${astronaut}.dataset.dragging === 'true' && ${suitCenter}.x > 300`), "Desktop pointer capture did not move the astronaut");
    await check(`${astronautFits} && ${suitCenter}.x <= innerWidth * .32`, "Drag stays inside the upper-left flight area");
    await call("Input.dispatchMouseEvent", { type: "mouseReleased", x: 750, y: 500, button: "left", clickCount: 1 });
    await until(() => evaluate(`${suitCenter}.x < 200 && !${astronaut}.hasAttribute('data-dragging')`), "Desktop release did not settle");
    await check(`window.suitClicks === 1 && ${skyState}.pulse === 1`, "Mouse release does not activate the hero or wave");
    await evaluate(`${astronaut}.focus({ preventScroll: true })`);
    const beforeKey = await evaluate(suitCenter);
    await mediaKey("ArrowRight", 39);
    await until(() => evaluate(`${suitCenter}.x > ${beforeKey.x + 12}`), "Keyboard nudge failed");
    await mediaKey("Enter", 13);
    await check(`window.suitClicks === 2 && ${astronautFits} && scrollY === 0`, "Keyboard nudges and greetings keep focus in the hero");
    await evaluate(`${astronaut}.blur()`);
    const settledAt = (await evaluate(skyState)).time + 2.7;
    await until(() => evaluate(`${skyState}.time >= ${settledAt}`), "Release spring did not finish");
    await openChat();
    await until(() => evaluate(`${suitLight}.signal > .05 && !!${signalOrb} && !!${spotlight}`), "Missed the wrist and orb signal");
    await check(`document.activeElement.matches('.ai-composer textarea') && scrollY === 0 &&
      document.elementFromPoint(${suitCenter}.x, ${suitCenter}.y).matches('.ai-overlay') &&
      getComputedStyle(${signalOrb}, "::after").animationName === 'ai-wrist-signal'`,
      "Wrist tap and orb pulse preserve chat focus and overlay hit testing");
    await evaluate(`document.querySelector('[aria-label="Minimize assistant"]').click()`);
    await until(() => evaluate(`!document.querySelector(".ai-panel") && ${suitLight}.signal === 0`), "Minimize did not clear the wrist light");
    await openChat();
    await settleLayout();
    await check(`!${signalOrb} && !${spotlight} && ${suitLight}.signal === 0`, "Rapid reopen skips the acknowledgment");
    await closeChat();
    await call("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await until(() => evaluate(`${suitCenter}.x < 130 && ${astronautFits}`), "Phone flight area did not restore");
    const scrollHero = fraction => evaluate(`window.scrollTo({
      top: document.querySelector('.hero-stage').clientHeight * ${fraction}, behavior: 'instant'
    })`);
    const expectCamera = async (fraction, pullback, fade) => {
      await scrollHero(fraction);
      await until(async () => {
        const sky = await evaluate(skyState);
        return Math.abs(sky.pullback - pullback) < 0.01 && Math.abs(sky.fade - fade) < 0.01;
      }, `Unexpected camera at ${fraction * 100}% of the hero`);
    };
    // Sample the midpoints of both easing curves, then reverse and jump home.
    await expectCamera(0.275, 0.5, 0);
    await expectCamera(0.5, 1, 0);
    await expectCamera(0.675, 1, 0.5);
    await expectCamera(0.9, 1, 1);
    await expectCamera(0.275, 0.5, 0);
    await expectCamera(0, 0, 0);
    await check(`document.querySelector('#profile').getBoundingClientRect().top ===
      document.querySelector('.hero-stage').getBoundingClientRect().bottom &&
      document.querySelector('.hero-astronaut').clientWidth >= 44`, "Reversible camera preserves Profile position and astronaut target");
    await expectCamera(0.675, 1, 0.5);
    await call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await until(() => evaluate(`${skyState}.time === 0`), "Reduced motion did not restore the static sky");
    await check(`${skyState}.pullback === 0 && ${skyState}.fade === 0`, "Reduced motion disables camera travel mid-scroll");
    await scrollHero(0);
    passed++;
    console.log("PASS Shooting star appears after seven visible seconds and fades, and reduced motion restores the static sky");
  }
  await call("Emulation.setDeviceMetricsOverride", { width: 375, height: 600, deviceScaleFactor: 1, mobile: false });
  // Chrome can retain the old 100svh during a device switch. Wait for the
  // new viewport height and a stable anchor before testing navigation.
  let previousTop;
  await until(async () => {
    const top = await evaluate(`(() => {
      const minHeight = parseFloat(getComputedStyle(document.querySelector('.hero-stage')).minHeight);
      if (scrollY !== 0 || minHeight !== innerHeight - 64) return null;
      return document.getElementById('projects').getBoundingClientRect().top;
    })()`);
    const settled = top !== null && top === previousTop;
    previousTop = top;
    return settled;
  }, "Hero layout did not settle after resizing");
  await check(`!!document.querySelector('#home [data-black-hole]') && !document.querySelector('[data-neural-ascii]') &&
    getComputedStyle(document.querySelector('[data-black-hole]')).pointerEvents === 'none' &&
    getComputedStyle(document.documentElement).scrollBehavior === 'auto'`, "The black-hole hero replaces ASCII and respects reduced motion");
  await evaluate(`document.querySelector('#home a[href="#projects"]').click()`);
  await until(() => evaluate(`location.hash === '#projects' && ${sectionPosition("projects")}`), "Navigation from the hero failed");
  await call("Emulation.setEmulatedMedia", { features: [] });
  for (const [id, text] of [["skills", "Skills & Expertise"], ["activities", "Beyond"], ["contact", "Get In Touch"]]) {
    await navigate(`/#${id}`, text);
    await until(() => evaluate(sectionPosition(id)), `Anchor did not settle at #${id}`);
    await check(sectionPosition(id), `Deep link positions #${id} below the navbar`);
  }
  await evaluate(`document.querySelector('button[aria-controls="mobile-navigation"]').click()`);
  await until(() => evaluate(`document.querySelector('#mobile-navigation a[aria-current="location"]')?.hash === '#contact'`), "Mobile active section was not updated");
  await evaluate(`document.querySelector('#mobile-navigation a[href="#profile"]').click()`);
  await until(() => evaluate(`location.hash === '#profile' && !document.querySelector('#mobile-navigation') && ${sectionPosition("profile")}`), "Mobile menu did not scroll and close");
  passed++; console.log("PASS Mobile menu scrolls to sections and closes");
  await evaluate(`document.querySelector('button[aria-controls="mobile-navigation"]').click()`);
  await until(() => evaluate(`!!document.querySelector('#mobile-navigation a[href="#contact"]')`), "Contact was missing from the mobile navigation");
  await evaluate(`document.querySelector('#mobile-navigation a[href="#contact"]').click()`);
  await until(() => evaluate(`location.hash === '#contact' && ${sectionPosition("contact")}`), "Mobile navigation did not scroll to Contact");
  await check(`!document.querySelector('.signature-footer nav') && document.querySelectorAll('.signature-expertise li').length === 4`, "Footer keeps Expertise and removes the link groups");
  await evaluate(`document.querySelector('button[title="Copy Email"]').click()`);
  await until(() => evaluate(`!!document.querySelector('[aria-label="Dismiss notification"]')`), "Contact copy action did not show a toast");
  await check(`!!document.querySelector('button[aria-label="Dismiss notification"]')`, "Contact notification has a named close control");
  await navigate("/#skills", "Technology Explorer");
  await check(`document.querySelector('#technology-detail-title').textContent === 'Python' && document.querySelector('.technology-card[aria-pressed="true"]').textContent === 'Python'`, "Technology explorer opens with Python selected");
  await evaluate(`[...document.querySelectorAll('.technology-filter')].find(button => button.textContent === 'Web & APIs').click()`);
  await until(() => evaluate(`document.querySelectorAll('.technology-card').length === 6 && document.querySelector('#technology-detail-title').textContent === 'React'`), "Technology category did not filter the explorer");
  await check(`[...document.querySelectorAll('#technology-detail .technology-projects a')].map(link => link.pathname).sort().join('|') === '/projects/article-forge|/projects/india-through-time|/projects/legalmate|/projects/twiggy-genie'`, "React detail links to its documented projects");
  await evaluate(`document.querySelector('.technology-card[aria-pressed="true"]').focus()`);
  await call("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
  await until(() => evaluate(`document.querySelector('#technology-detail-title').textContent === 'Streamlit' && document.activeElement.textContent === 'Streamlit'`), "Keyboard navigation did not select a new technology");
  await check(`document.documentElement.scrollWidth === document.documentElement.clientWidth`, "Skills explorer fits a 320 px viewport");
  await evaluate(`document.querySelector('.logo-loop-pause').click()`);
  await check(`document.querySelector('.logo-loop-pause').getAttribute('aria-pressed') === 'true' && getComputedStyle(document.querySelector('.logo-loop-track')).animationPlayState === 'paused'`, "Logo Loop pause control stops movement");
  await call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await until(() => evaluate(`getComputedStyle(document.querySelector('.logo-loop-track')).animationName === 'none'`), "Reduced-motion Logo Loop did not settle");
  await check(`getComputedStyle(document.querySelector('.logo-loop-set[aria-hidden="true"]')).display === 'none'`, "Reduced motion shows one static set of technology logos");
  await navigate("/#projects", "Featured Projects");
  await evaluate(`${projectToggle}.click()`);
  await check(`(() => {
    const cards = document.querySelectorAll('#project-grid article');
    const toggle = ${projectToggle}.getBoundingClientRect();
    const grid = document.getElementById('project-grid').getBoundingClientRect();
    return cards.length === 16 && getComputedStyle(cards[6]).opacity === '1' &&
      Math.abs((toggle.left + toggle.right) - (grid.left + grid.right)) < 2 &&
      document.documentElement.scrollWidth === document.documentElement.clientWidth;
  })()`, "Expanded projects fit at 320 px with a centered toggle and reduced motion");
  await navigate("/#activities", "Beyond Code");
  await evaluate(`${activitiesToggle}.click()`);
  await check(`(() => {
    const cards = document.querySelectorAll('#activity-grid > div');
    const toggle = ${activitiesToggle}.getBoundingClientRect();
    const grid = document.getElementById('activity-grid').getBoundingClientRect();
    return cards.length === 8 && getComputedStyle(cards[6]).opacity === '1' &&
      Math.abs((toggle.left + toggle.right) - (grid.left + grid.right)) < 2 &&
      document.documentElement.scrollWidth === document.documentElement.clientWidth;
  })()`, "Expanded activities fit at 320 px with a centered toggle and reduced motion");
  await navigate("/?command-check#activities", "Beyond Code", "/#activities");
  const palette = `document.querySelector('.portfolio-command-dialog')`;
  const paletteTrigger = `document.querySelector('button[aria-label="Search portfolio"]')`;
  const waitForPalette = () => until(() => evaluate(`!!${palette} && document.activeElement.matches('[cmdk-input]')`), "Command palette did not focus search");
  const waitForPaletteClose = () => until(() => evaluate(`!${palette}`), "Command palette did not close");
  const shortcut = async (modifiers) => {
    await call("Input.dispatchKeyEvent", { type: "keyDown", key: "k", code: "KeyK", windowsVirtualKeyCode: 75, modifiers });
    await call("Input.dispatchKeyEvent", { type: "keyUp", key: "k", code: "KeyK", windowsVirtualKeyCode: 75, modifiers });
    await waitForPalette();
  };
  const openPalette = async () => {
    await evaluate(`${paletteTrigger}.focus(); ${paletteTrigger}.click()`);
    await waitForPalette();
  };
  const searchPalette = async (query, value) => {
    await call("Input.insertText", { text: query });
    await until(() => evaluate(`[...document.querySelectorAll('[cmdk-item]')].some(item => item.getAttribute('data-value') === ${JSON.stringify(value)})`), `Palette could not find ${value}`);
  };
  const choosePaletteItem = async (value) => {
    await evaluate(`[...document.querySelectorAll('[cmdk-item]')].find(item => item.getAttribute('data-value') === ${JSON.stringify(value)}).click()`);
    await waitForPaletteClose();
  };
  await call("Emulation.setEmulatedMedia", { features: [
    { name: "prefers-reduced-motion", value: "reduce" },
    { name: "prefers-color-scheme", value: "dark" },
  ] });
  await call("Emulation.setDeviceMetricsOverride", { width: 320, height: 540, deviceScaleFactor: 1, mobile: false });
  await evaluate(`document.querySelector('button[aria-controls="mobile-navigation"]').click()`);
  await openPalette();
  await check(`(() => {
    const rect = ${palette}.getBoundingClientRect();
    const close = ${palette}.querySelector('button').getBoundingClientRect();
    return rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight && close.height >= 44 &&
      !document.getElementById('mobile-navigation') &&
      getComputedStyle(document.querySelector('.portfolio-command-overlay')).backdropFilter.includes('blur') &&
      getComputedStyle(${palette}).animationName === 'none';
  })()`, "The mobile search icon opens an accessible palette with a blurred overlay and reduced motion");
  await call("Input.insertText", { text: "qzxqzxqzx" });
  await until(() => evaluate(`!!document.querySelector('[cmdk-empty]')`), "Palette empty results were not shown");
  await call("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await call("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await waitForPaletteClose();
  await until(() => evaluate(`document.activeElement === ${paletteTrigger}`), "Escape did not restore focus to the mobile search trigger");

  await call("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await evaluate(`document.querySelector('#project-search').scrollIntoView(); document.querySelector('#project-search').focus()`);
  await shortcut(2);
  const firstOption = await evaluate(`document.querySelector('[cmdk-item][aria-selected="true"]').getAttribute('data-value')`);
  await call("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowDown", code: "ArrowDown", windowsVirtualKeyCode: 40 });
  await call("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowDown", code: "ArrowDown", windowsVirtualKeyCode: 40 });
  await until(() => evaluate(`document.querySelector('[cmdk-item][aria-selected="true"]').getAttribute('data-value') !== ${JSON.stringify(firstOption)}`), "Arrow Down did not change the command selection");
  await call("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await call("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await waitForPaletteClose();
  await until(() => evaluate(`document.activeElement.id === 'project-search'`), "Escape did not return focus to the previous input");
  await shortcut(4);
  await searchPalette("expertise", "Go to Skills");
  await call("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await call("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await waitForPaletteClose();
  await until(() => evaluate(`location.hash === '#skills' && document.activeElement.id === 'skills'`), "Cmd+K or Enter did not navigate to the Skills section");
  await check(`location.hash === '#skills'`, "Both shortcuts, arrow navigation, Escape and command selection work");

  await openPalette();
  await searchPalette("LegalMate", "LegalMate");
  await choosePaletteItem("LegalMate");
  await until(() => evaluate(`location.pathname === '/projects/legalmate' && document.activeElement.id === 'portfolio-main'`), "Project command did not open the case study");
  await openPalette();
  await searchPalette("about", "Go to Profile");
  await choosePaletteItem("Go to Profile");
  await until(() => evaluate(`location.pathname === '/' && location.hash === '#profile' && document.activeElement.id === 'profile'`), "Palette could not navigate back from a case study");
  await check(`location.hash === '#profile'`, "The palette works from portfolio sections and standalone case studies");

  await evaluate(`window.paletteLinks = []; window.open = url => { paletteLinks.push(url); return null; };
    const anchorClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (this.hasAttribute('download')) paletteLinks.push(this.getAttribute('href'));
      else anchorClick.call(this);
    };`);
  for (const [query, item] of [["CV", "Download résumé"], ["GitHub", "GitHub"], ["Relay ESP32", "Relay — ESP32 Virtual Ball Passing"]]) {
    await openPalette();
    await searchPalette(query, item);
    await choosePaletteItem(item);
  }
  await check(`paletteLinks[0] === '/rishabh-kumar-kannaujiya-resume.pdf?download=1' &&
    paletteLinks[1] === 'https://github.com/irkky' && paletteLinks[2].startsWith('https://')`, "The palette opens the existing résumé, social account and project destinations");
  await check(`fetch(paletteLinks[0]).then(response =>
    response.ok && response.headers.get('content-type')?.startsWith('application/pdf'))`, "The résumé download resolves to the public PDF");
  await openPalette();
  await check(`![...${palette}.querySelectorAll("[cmdk-item]")].some(item => /^(light|dark|system) theme$/i.test(item.dataset.value))`, "The command palette has no theme commands");
  await evaluate("localStorage.setItem('theme', 'light')");
  await call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
  await call("Emulation.setDeviceMetricsOverride", { width: 320, height: 540, deviceScaleFactor: 1, mobile: false });
  await navigate("/?theme-check#home", "Hi, I'm", "/#home");
  await check(`(() => {
    const search = ${paletteTrigger};
    const menu = document.querySelector('button[aria-controls="mobile-navigation"]');
    const clock = document.querySelector('.nav-clock');
    return clock.nextElementSibling === search && clock.getBoundingClientRect().right <= search.getBoundingClientRect().left &&
      search.nextElementSibling === menu && search.getBoundingClientRect().right <= menu.getBoundingClientRect().left &&
      menu.getBoundingClientRect().right <= innerWidth;
  })()`, "The clock, Search, and Menu fit side by side on mobile");
  await check(`matchMedia("(prefers-color-scheme: light)").matches && document.documentElement.classList.contains("dark") &&
    getComputedStyle(document.body).backgroundColor === "rgb(13, 11, 12)"`, "The site stays Jet Black with a saved light theme and a light system preference");
  await call("Emulation.setDeviceMetricsOverride", { width: 768, height: 800, deviceScaleFactor: 1, mobile: false });
  await check(`(() => {
    const nav = document.querySelector(".gooey-nav");
    const pills = nav.getBoundingClientRect();
    return Math.abs((pills.left + pills.right) / 2 - document.documentElement.clientWidth / 2) < 2 &&
      pills.right <= document.querySelector('.nav-clock').getBoundingClientRect().left &&
      getComputedStyle(nav).getPropertyValue("--gn-pill").trim() === "#f5f3f4";
  })()`, "Desktop navigation stays centered and the active pill stays off-white");
  await call("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await call("Emulation.setEmulatedMedia", { features: [] });
  await evaluate(`document.fonts.ready.then(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))`);
  await check(`(() => {
    const footer = document.querySelector('.signature-footer').getBoundingClientRect();
    const shell = document.querySelector('.signature-shell').getBoundingClientRect();
    const wordmark = document.querySelector('.signature-wordmark').getBoundingClientRect();
    return footer.height < innerHeight * 0.85 && Math.abs((shell.left + shell.right) - (footer.left + footer.right)) < 2 &&
      wordmark.width >= shell.width * 0.85 && Math.abs(footer.bottom - innerHeight) < 2;
  })()`, "The Digital Signature is compact and centered on desktop");
  const clock = `document.querySelector('.nav-clock-time')`;
  const displayedTime = await evaluate(`${clock}.dateTime`);
  await until(() => evaluate(`${clock}.dateTime !== ${JSON.stringify(displayedTime)}`), "The navbar clock did not tick");
  await check(`(() => {
    const instant = new Date(${clock}.dateTime);
    const timeZone = 'Asia/Kolkata';
    const expected = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(instant);
    const year = new Intl.DateTimeFormat('en-GB', { timeZone, year: 'numeric' }).format(instant);
    const digits = [...document.querySelectorAll('.nav-clock-digit')];
    return !document.querySelector('footer .nav-clock') &&
      ${clock}.querySelector('.sr-only').textContent === 'Bengaluru time ' + expected &&
      digits.length === 6 && digits.map(digit => digit.dataset.digit).join('') === expected.replaceAll(':', '') &&
      document.querySelectorAll('.nav-clock-colon').length === 2 &&
      document.querySelector('.signature-base').textContent.includes(year);
  })()`, "The six navbar cards show Bengaluru time and the footer uses the same local year");
  await check(`new Promise(resolve => {
    const display = document.querySelector('.nav-clock-display');
    const digits = [...display.querySelectorAll('.nav-clock-digit')];
    const previous = digits.map(digit => digit.dataset.digit);
    const observer = new MutationObserver(() => {
      observer.disconnect();
      clearTimeout(timeout);
      resolve(digits.some((digit, index) => digit.dataset.digit !== previous[index]) &&
        digits.every((digit, index) => Boolean(digit.querySelector('.nav-clock-flaps')) === (digit.dataset.digit !== previous[index])));
    });
    const timeout = setTimeout(() => { observer.disconnect(); resolve(false); }, 2200);
    observer.observe(display, { subtree: true, attributes: true, attributeFilter: ['data-digit'] });
  })`, "Only digits that change get animated flaps");

  await evaluate(`document.fonts.load('850 96px "Signature Roboto Flex"', 'RISHABH.')`);
  const wordmarkPoint = await evaluate(`(() => {
    const rect = document.querySelector('.signature-letter-cell:nth-child(4)').getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  })()`);
  await call("Input.dispatchMouseEvent", { type: "mouseMoved", ...wordmarkPoint });
  const glyphPressure = `[...document.querySelectorAll('.signature-glyph')].map(glyph => +glyph.style.getPropertyValue('--glyph-pressure'))`;
  await until(() => evaluate(`Math.max(...${glyphPressure}) > 0.7`), "Text Pressure did not respond to the cursor");
  await check(`${glyphPressure}[3] > ${glyphPressure}[0] && document.querySelector('.signature-shell').hasAttribute('data-pointer-lit')`, "The wordmark and footer illumination respond to pointer position");
  await call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await until(() => evaluate(`Math.max(...${glyphPressure}) === 0`), "The wordmark did not reset for reduced motion");
  await call("Emulation.setDeviceMetricsOverride", { width: 390, height: 900, deviceScaleFactor: 1, mobile: false });
  await settleLayout();
  const tallMobileFooter = `(() => {
    const footer = document.querySelector('.signature-footer');
    return footer.getBoundingClientRect().height < innerHeight * 0.9 &&
      footer.scrollWidth === footer.clientWidth;
  })()`;
  await until(() => evaluate(tallMobileFooter), "The footer did not fit the tall mobile viewport");
  await check(tallMobileFooter, "The Digital Signature fits a tall mobile screen without forcing full height");
  await call("Emulation.setDeviceMetricsOverride", { width: 320, height: 540, deviceScaleFactor: 1, mobile: false });
  await evaluate(`document.querySelector('.signature-brand').scrollIntoView({ block: 'center', behavior: 'instant' })`);
  const compactFooter = `document.querySelector('.signature-footer').scrollWidth === document.querySelector('.signature-footer').clientWidth &&
    getComputedStyle(document.querySelector('.signature-shell'), '::before').display === 'none' &&
    document.querySelector('.signature-wordmark .sr-only').textContent === 'RISHABH.'`;
  await until(() => evaluate(compactFooter), "The compact footer did not settle within the viewport");
  await check(compactFooter, "The footer fits at 320 px and respects reduced motion");
  await navigate("/projects/legalmate", "LegalMate");
  await evaluate(`document.querySelector('.signature-top').scrollIntoView({ block: 'center', behavior: 'instant' }); document.querySelector('.signature-top').focus()`);
  await call("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await call("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await until(() => evaluate(`scrollY === 0 && document.activeElement.id === 'portfolio-main'`), "Back to Top did not scroll and return keyboard focus");
  await check(`location.pathname === '/projects/legalmate'`, "Back to Top stays on the current case study");
  // The compact footer checks leave the viewport at 320px with motion disabled.
  await call("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await call("Emulation.setEmulatedMedia", { features: [] });
  await navigate("/", "Hi, I'm");
  await check(`getComputedStyle(document.querySelector(".hero-name")).color === "rgb(245, 243, 244)" &&
    getComputedStyle(document.querySelector(".hero-black-hole")).backgroundColor === "rgb(8, 8, 8)" &&
    getComputedStyle(document.body).backgroundColor === "rgb(13, 11, 12)" &&
    getComputedStyle(document.querySelector(".hero-cta")).backgroundColor === "rgb(245, 243, 244)"`,
    "The hero name and primary CTA are off-white over the Ember backdrop on the Jet Black page");
  const actionPoint = await evaluate(`(() => {
    const rect = document.querySelector(".hero-cta").getBoundingClientRect();
    return {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2};
  })()`);
  await call("Input.dispatchMouseEvent", { type: "mouseMoved", ...actionPoint });
  await delay(300);
  await check(`document.querySelector(".hero-cta").matches(":hover") &&
    getComputedStyle(document.querySelector(".hero-cta")).backgroundColor === "rgb(200, 16, 46)" &&
    getComputedStyle(document.querySelector(".hero-cta")).color === "rgb(255, 255, 255)"`,
    "The primary CTA turns cherry with white text and stays above the cursor");
  await call("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1, y: 1 });
  const galleryFilter = 'getComputedStyle(document.querySelector(".project-card img")).filter';
  const logoColor = 'getComputedStyle(document.querySelector(".logo-loop .technology-mark")).color';
  await check(`matchMedia("(min-width: 768px) and (hover: hover) and (pointer: fine)").matches &&
    ${galleryFilter} === "saturate(0.82)" && ${logoColor} === "rgb(138, 141, 147)" &&
    getComputedStyle(document.querySelector(".project-card img")).transitionDuration === "0.4s"`,
    "Desktop gallery and technology marks use restrained colors");
  await evaluate('document.querySelector(".project-card").focus({ preventScroll: true })');
  await until(() => evaluate(`${galleryFilter} === "saturate(1)"`), "Keyboard focus did not restore screenshot color");
  await evaluate('document.activeElement.blur()');
  await call("Emulation.setTouchEmulationEnabled", { enabled: true });
  await call("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await delay(500);
  await check(`matchMedia("(pointer: coarse)").matches && ${galleryFilter} === "none" &&
    ${logoColor} === "rgb(71, 139, 193)"`, "Touch screens show the original screenshots and brand colors");
  await evaluate(`window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" })`);
  await until(() => evaluate('!!document.querySelector(".ai-dock[data-footer-control-visible]")'), "Footer dock did not settle");
  await check(`(() => {
    const launcher = document.querySelector(".ai-launcher").getBoundingClientRect();
    const top = document.querySelector(".signature-top").getBoundingClientRect();
    return launcher.top >= document.querySelector(".signature-wordmark").getBoundingClientRect().bottom &&
      (launcher.left >= top.right || launcher.top >= top.bottom);
  })()`, "The mobile assistant clears the signature and Back to Top");
  const footerScroll = await evaluate("scrollY");
  await openChat();
  await check(`!!${signalOrb} && !${spotlight} && scrollY === ${footerScroll}`, "Mobile chat at the footer signals in place");
  await evaluate('document.querySelector(".ai-composer textarea").focus()');
  await call("Input.insertText", { text: "Hello" });
  await check(`getComputedStyle(document.querySelector(".ai-panel")).backgroundColor === "rgb(32, 30, 33)" &&
    getComputedStyle(document.querySelector(".ai-send")).backgroundColor === "rgb(200, 16, 46)" &&
    document.querySelector(".ai-panel").scrollWidth <= innerWidth`, "Mobile chat fits and highlights the enabled send button");
  await evaluate('document.querySelector(".ai-send").click()');
  await until(() => evaluate(`!!document.querySelector(".ai-markdown")?.textContent &&
    !!document.querySelector('[aria-label="Regenerate response"]')`), "Local greeting did not finish streaming");
  await evaluate(`document.querySelector('[aria-label="Reset conversation"]').click()`);
  await check('!!document.querySelector(".ai-suggestions") && document.querySelector(".ai-send").disabled',
    "Chat can receive a local greeting and reset to the empty state");
  assert.deepEqual(failures, [], "Browser/server runtime errors");
  console.log(`${passed} browser checks passed; no uncaught runtime errors.`);
} finally {
  socket?.close();
  browser.kill();
  server.kill();
}
