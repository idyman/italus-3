// Pulls every post from the old portfolio (italusportfolio.com, Tumblr) and saves the projects
// to src/app/tumblrPosts.json, which the site merges into Works. Runs before each build, so new
// Tumblr posts show up on the next publish (and on the daily scheduled publish).
// If Tumblr can't be reached, the existing file is kept and the build continues.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const SOURCES = ["https://italusportfolio.com", "https://sulati.tumblr.com"];
const OUT = fileURLToPath(new URL("../src/app/tumblrPosts.json", import.meta.url));

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…" };
const decode = (text) =>
  text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z]+);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? match);

const attr = (tag, name) => {
  const match = tag.match(new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)')`, "i"));
  return match ? decode(match[1] ?? match[2] ?? "") : "";
};

function largestImage(tag) {
  const srcset = attr(tag, "srcset");
  let best = [0, attr(tag, "src")];
  for (const part of srcset.split(",")) {
    const [url, width] = part.trim().split(/\s+/);
    const size = parseInt(width || "0", 10);
    if (url && size > best[0]) best = [size, url];
  }
  return best[1];
}

export function parsePost(post) {
  const html = post["photo-caption"] || post["regular-body"] || post["video-caption"] || "";
  const images = [];
  if (post.type === "photo") {
    const photos = post.photos?.length ? post.photos.map((photo) => photo["photo-url-1280"]) : [post["photo-url-1280"]];
    images.push(...photos.filter(Boolean));
  }
  for (const tag of html.match(/<img\b[^>]*>/gi) || []) {
    const url = largestImage(tag);
    if (url) images.push(url);
  }

  const videos = [];
  let poster = "";
  for (const raw of html.match(/data-npf=(?:"[^"]*"|'[^']*')/gi) || []) {
    try {
      const npf = JSON.parse(decode(raw.replace(/^data-npf=["']|["']$/g, "")));
      if (npf.type === "video" && npf.url) videos.push(npf.url);
      if (npf.type === "video" && !poster) poster = npf.poster?.[0]?.url || "";
    } catch {}
  }
  const player = post["video-player"] || "";
  for (const tag of player.match(/<source\b[^>]*>/gi) || []) {
    const url = attr(tag, "src");
    if (url) videos.push(url);
  }
  if (!poster) poster = (player.match(/poster=['"]([^'"]+)['"]/) || [])[1] || "";

  const text = decode(
    html
      .replace(/<figure[\s\S]*?<\/figure>/gi, "")
      .replace(/<(br|\/p|\/h\d|\/div|\/li)\b[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, ""),
  );
  const lines = text.split("\n").map((line) => line.replace(/[​\s]+/g, " ").trim()).filter(Boolean);
  if (post["regular-title"]) lines.unshift(decode(post["regular-title"]).trim());

  return {
    postId: String(post.id),
    url: post["url-with-slug"] || post.url,
    date: String(post["date-gmt"] || "").slice(0, 10),
    type: post.type,
    discipline: lines[0] || "",
    client: lines[1] || "",
    name: lines[2] || "",
    rest: lines.slice(3).join("\n"),
    tags: post.tags || [],
    images: [...new Set(images)],
    videos: [...new Set(videos)],
    poster,
  };
}

async function fetchAll(origin) {
  const posts = [];
  for (let start = 0; start < 2000; start += 50) {
    const response = await fetch(`${origin}/api/read/json?num=50&start=${start}`, { headers: { "User-Agent": "italus-site-build" } });
    if (!response.ok) throw new Error(`${origin} answered ${response.status}`);
    const body = await response.text();
    const json = JSON.parse(body.replace(/^[^{]*/, "").replace(/;\s*$/, ""));
    posts.push(...json.posts);
    if (!json.posts.length || posts.length >= Number(json["posts-total"])) break;
  }
  return posts;
}

async function main() {
  for (const origin of SOURCES) {
    try {
      const posts = (await fetchAll(origin)).map(parsePost);
      await writeFile(OUT, `${JSON.stringify(posts, null, 1)}\n`);
      console.log(`Tumblr sync: ${posts.length} posts from ${origin}`);
      return;
    } catch (error) {
      console.warn(`Tumblr sync: ${origin} failed (${error.message})`);
    }
  }
  const existing = JSON.parse(await readFile(OUT, "utf8").catch(() => "[]"));
  console.warn(`Tumblr sync: keeping the saved list (${existing.length} posts)`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
