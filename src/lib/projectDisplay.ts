// Display helpers shared by the Works list and project pages.

const KEEP_CAPS = new Set(["UX", "UI", "TV", "AI", "HLG", "IDY", "MAD", "DDGKV", "INU", "WWF", "SVX", "RX", "LC", "IS", "JE", "DQ", "G+T", "3D", "FM"]);

// "CORONA BEER" -> "Corona Beer", "Medtronic 2" -> "Medtronic". Data stays untouched.
export function displayTitle(title: string) {
  const trimmed = (title || "")
    .trim()
    .replace(/\s+\d+$/, "")
    .replace(/\bux\s*\/\s*ui\b/gi, "UX/UI")
    .replace(/\b(ux|ui)\b/gi, (match) => match.toUpperCase());
  const letters = trimmed.replace(/[^A-Za-z]/g, "");
  if (letters.length > 3 && letters === letters.toUpperCase()) {
    return trimmed
      .split(/(\s+|\/|-)/)
      .map((word) => (KEEP_CAPS.has(word) ? word : word.charAt(0) + word.slice(1).toLowerCase()))
      .join("");
  }
  return trimmed;
}

export function projectTags(project: { tags?: unknown }) {
  if (Array.isArray(project.tags)) return project.tags.filter((tag): tag is string => typeof tag === "string" && !!tag.trim());
  if (typeof project.tags === "string") return project.tags.split(",").map((tag) => tag.trim()).filter(Boolean);
  return [];
}

export function hasProjectMedia(project: { images?: { url?: string }[]; mockups?: unknown[]; previewVideoUrl?: string }) {
  return !!(project.previewVideoUrl || project.images?.some((image) => image?.url) || project.mockups?.length);
}

// Topics for the Works filter. A project can sit in several; matched from its tags and title.
export const WORK_TOPICS = [
  { id: "ux-ui", label: "UX/UI", match: /\bux\b|\bui\b|ux\/ui|interface|\bapp\b|design system|product design|wireframe/i },
  { id: "branding", label: "Branding", match: /brand identity|branding|\blogo|identity|rebrand|typography|design system/i },
  { id: "advertising", label: "Advertising", match: /campaign|advert|key visual|poster|carousel|print ad|social media/i },
  { id: "web", label: "Web", match: /web design|website|landing|minisite|\bweb\b/i },
  { id: "motion", label: "Motion & film", match: /motion|video|film|\btv\b|movie|storytelling|animation|\bcgi\b|storyboard/i },
  { id: "print", label: "Print & packaging", match: /graphic design|packaging|catalog|brochure|editorial|collateral|invitation|booth|stand architecture|print/i },
] as const;

export type WorkTopicId = (typeof WORK_TOPICS)[number]["id"];

export function projectTopics(project: { title?: string; tags?: unknown; link?: string }): WorkTopicId[] {
  const text = [...projectTags(project), project.title || "", (project.link || "").split("/").pop() || ""].join(" | ").replace(/-/g, " ");
  return WORK_TOPICS.filter((topic) => topic.match.test(text)).map((topic) => topic.id);
}

// A title typed in the admin shows exactly as typed; imported titles get tidied by displayTitle
export function projectTitle(project: { title: string; adminSaved?: boolean }) {
  return project.adminSaved ? (project.title || "").trim() : displayTitle(project.title);
}
