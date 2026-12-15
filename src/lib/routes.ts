// Shareable addresses for project pages: /work/<project id>/<readable slug>.
// Only the id is used to find the project; the slug is there for people.

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function projectPath(project: { id: string; title: string }) {
  const slug = slugify(project.title);
  return `/work/${encodeURIComponent(project.id)}${slug ? `/${slug}` : ""}`;
}

// Returns the project id when the address is a project page
export function projectIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/work\/([^/]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}
