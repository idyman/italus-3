// Projects from the old portfolio (italusportfolio.com), refreshed from Tumblr on every build
// by scripts/sync-tumblr.mjs. Used to fill in projects and to add posts that aren't on the site yet.
import type { MotionItem, Project, ProjectImage } from "../app/App";
import TUMBLR_POSTS from "../app/tumblrPosts.json";

export interface TumblrPost {
  postId: string;
  url: string;
  date: string;
  type: string;
  discipline: string;
  client: string;
  name: string;
  rest: string;
  tags: string[];
  images: string[];
  videos: string[];
  poster: string;
}

export const tumblrPosts = TUMBLR_POSTS as TumblrPost[];
export const tumblrPostsById = new Map(tumblrPosts.map((post) => [post.postId, post]));

const isTumblrUrl = (url?: string) => !!url && /tumblr\.com\//.test(url);

export function postImages(post: TumblrPost): ProjectImage[] {
  const urls = post.images.length ? post.images : post.poster ? [post.poster] : [];
  return urls.map((url) => ({ url, description: "" }));
}

export function postMotion(post: TumblrPost): MotionItem[] {
  return post.videos.map((url) => ({ url, description: "", type: "video" as const }));
}

// Fill a project from its Tumblr post: more images if Tumblr has more (only when the project's
// images came from Tumblr too, so curated uploads are never replaced), and its films.
export function withTumblrPost(project: Project, postId: string | null): Project {
  const post = postId ? tumblrPostsById.get(postId) : undefined;
  if (!post) return project;
  const current = project.images || [];
  const imagesFromTumblr = current.every((image) => isTumblrUrl(image.url));
  const next = { ...project };
  if (imagesFromTumblr && post.images.length > current.length) next.images = postImages(post);
  if (!next.images?.length && post.poster) next.images = postImages(post);
  if (!project.motion?.length && post.videos.length) next.motion = postMotion(post);
  if (!next.previewVideoUrl && !post.images.length && post.videos[0]) next.previewVideoUrl = post.videos[0];
  return next;
}

const SKIP_SLUGS = /\/clients$/;

function postTitle(post: TumblrPost) {
  const client = post.client.length < 40 ? post.client : "";
  const name = post.name.length < 70 ? post.name : "";
  if (client && name) return name.toLowerCase().includes(client.toLowerCase()) ? name : `${client} ${name}`;
  return name || client || post.discipline.slice(0, 60) || "Untitled";
}

// Tumblr posts that no project on the site covers yet, as projects
export function newProjectsFromTumblr(coveredPostIds: Set<string>, coveredTitles: Set<string>): Project[] {
  return tumblrPosts
    .filter((post) => !coveredPostIds.has(post.postId))
    .filter((post) => !SKIP_SLUGS.test(post.url))
    .filter((post) => post.images.length || post.videos.length)
    // Posts without any caption have nothing to title them by
    .filter((post) => post.discipline || post.client || post.name)
    .filter((post) => ![post.client, post.name].some((text) => text && coveredTitles.has(text.trim().toLowerCase())))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((post) => {
      const tags = post.discipline.length < 60 ? post.discipline.split(/\s*[/+]\s*/).map((tag) => tag.trim()).filter(Boolean) : [];
      return {
        id: `tumblr-${post.postId}`,
        title: postTitle(post),
        description: [post.discipline, post.client, post.name, post.rest].filter(Boolean).join("\n"),
        tags,
        link: post.url,
        client: post.client || undefined,
        images: postImages(post),
        motion: postMotion(post),
        previewVideoUrl: !post.images.length ? post.videos[0] : undefined,
        imageFit: "cover",
        gridSize: "medium",
        // Posts from the last year go to the top of Works; older ones after the rest
        displayOrder: post.date >= "2025-12-01" ? -1 : undefined,
      } as Project;
    });
}
