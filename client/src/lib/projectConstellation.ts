import { projects, type Project } from "@/data/projects";

export type Point = readonly [x: number, y: number];

// Percentages keep the stars anchored to the same chart as the viewport changes.
export const clusters: Record<string, { label: string; heading: Point; mobile: Point }> = {
  GenAI: { label: "Generative AI", heading: [49, 29], mobile: [50, 44] },
  Web: { label: "Web Apps", heading: [84, 8], mobile: [76, 13] },
  "Computer Vision": { label: "Computer Vision", heading: [15, 40], mobile: [25, 74] },
  "3D & IoT": { label: "3D & IoT", heading: [85, 55], mobile: [76, 78] },
  "Web Scraping": { label: "Web Scraping", heading: [13, 9], mobile: [24, 15] },
};

const coordinates: Record<number, Point> = {
  16: [49, 40], 13: [39, 12], 9: [61, 15], 10: [28, 29],
  6: [36, 54], 8: [51, 72], 7: [67, 49],
  11: [78, 17], 1: [90, 31],
  2: [11, 51], 14: [22, 64], 3: [12, 81], 4: [32, 87],
  12: [86, 65], 15: [74, 84],
  5: [13, 20],
};

// Keep new projects reachable even before their positions have been art-directed.
const placed = Object.values(coordinates);
for (const project of projects) {
  if (coordinates[project.id]) continue;
  const candidates: Point[] = [];
  for (let y = 10; y <= 88; y += 3) {
    for (let x = 11; x <= 89; x += 3) candidates.push([x, y]);
  }
  const clearance = ([x, y]: Point) => Math.min(
    ...placed.map(([a, b]) => Math.max(Math.abs(x - a) / 19, Math.abs(y - b) / 13)),
    ...Object.values(clusters).map(({ heading: [a, b] }) => Math.max(Math.abs(x - a) / 18, Math.abs(y + 2 - b) / 9)),
  );
  const point = candidates.reduce((best, p) => clearance(p) > clearance(best) ? p : best);
  coordinates[project.id] = point;
  placed.push(point);
}

export function position(project: Project, compact: boolean): Point {
  if (!compact) return coordinates[project.id];
  const group = projects.filter(item => item.category === project.category);
  const i = group.indexOf(project);
  if (group.length === 1) return [50, 42];
  if (group.length === 2) return i === 0 ? [28, 25] : [72, 60];
  // Odd groups lead with a central star. Stagger the remaining pairs.
  const odd = group.length % 2;
  const row = Math.floor((i + odd) / 2);
  const right = (i + odd) % 2 === 1;
  const x = odd && i === 0 ? 50 : (right ? 74 : 24) + (row % 2 ? 2 : 0);
  return [x, (row + (right ? .46 : .25)) * 100 / Math.ceil(group.length / 2)];
}

export function relatedProjects(origin: Project, matches: Project[]) {
  const tags = new Set(origin.technologies.map(tag => tag.trim().toLowerCase()));
  return matches.flatMap(project => {
    if (project.id === origin.id) return [];
    const shared = project.technologies.filter(tag => tags.has(tag.trim().toLowerCase()));
    return shared.length ? [{ project, shared }] : [];
  }).sort((a, b) => b.shared.length - a.shared.length);
}
