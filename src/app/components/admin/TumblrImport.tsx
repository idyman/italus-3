import { useEffect, useMemo, useState } from "react";
import { addDoc, collection, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../../../lib/firebase";
import { uploadFile } from "../../../lib/uploadFile";
import type { Project, ProjectImage, MotionItem } from "../../App";
import { toast } from "sonner";

// Imports the projects from the old Tumblr portfolio (italusportfolio.com)
// into Firestore. Nothing is written until "Import" is pressed, and existing
// projects are only filled in: images are added only when a project has none,
// and text is replaced only when it is placeholder text.

const TUMBLR = "https://italusportfolio.com";

interface OldPost {
  id: string;
  url: string;
  date: string;
  type: string;
  discipline: string; // first caption line, e.g. "Advert Design"
  client: string;     // second line, usually bold
  name: string;       // third line, the project name
  rest: string[];     // any further caption lines
  images: string[];
  videos: string[];
}

type Target = "skip" | "new" | string; // string = Firestore project id

interface Row {
  post: OldPost;
  target: Target;
  title: string; // used when creating a new project
}

const font = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif";

function jsonp(start: number): Promise<any> {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `${TUMBLR}/api/read/json?num=50&start=${start}&_=${Date.now()}`;
    s.onload = () => { resolve((window as any).tumblr_api_read); s.remove(); };
    s.onerror = () => { reject(new Error("Could not reach italusportfolio.com")); s.remove(); };
    document.head.appendChild(s);
  });
}

function largestFromSrcset(img: Element): string | null {
  const set = img.getAttribute("srcset");
  if (!set) return img.getAttribute("src");
  let best: [number, string] = [0, img.getAttribute("src") || ""];
  set.split(",").forEach((part) => {
    const [u, w] = part.trim().split(/\s+/);
    const n = parseInt(w || "0", 10);
    if (u && n > best[0]) best = [n, u];
  });
  return best[1] || null;
}

function parsePost(p: any): OldPost {
  const html: string = p["photo-caption"] || p["regular-body"] || p["video-caption"] || "";
  const box = document.createElement("div");
  box.innerHTML = html.replace(/<\/(p|h\d|div|li|figure)>|<br\s*\/?>/gi, "$&\n");

  const images: string[] = [];
  if (p.type === "photo") {
    const photos = p.photos?.length ? p.photos.map((x: any) => x["photo-url-1280"]) : [p["photo-url-1280"]];
    images.push(...photos.filter(Boolean));
  }
  box.querySelectorAll("img").forEach((img) => { const u = largestFromSrcset(img); if (u) images.push(u); });

  const videos: string[] = [];
  box.querySelectorAll("[data-npf]").forEach((f) => {
    try { const n = JSON.parse((f as HTMLElement).dataset.npf || "{}"); if (n.type === "video" && n.url) videos.push(n.url); } catch {}
  });
  const player = document.createElement("div");
  player.innerHTML = p["video-player"] || "";
  player.querySelectorAll("source").forEach((s) => { const u = s.getAttribute("src"); if (u) videos.push(u); });

  box.querySelectorAll("figure,img,video").forEach((x) => x.remove());
  const lines = (box.textContent || "").split("\n").map((s) => s.replace(/[\u200b\u00a0\s]+/g, " ").trim()).filter(Boolean);
  if (p["regular-title"]) lines.unshift(p["regular-title"].trim());

  return {
    id: String(p.id),
    url: p["url-with-slug"] || p.url,
    date: String(p["date-gmt"] || "").slice(0, 10),
    type: p.type,
    discipline: lines[0] || "",
    client: lines[1] || "",
    name: lines[2] || "",
    rest: lines.slice(3),
    images: [...new Set(images)],
    videos: [...new Set(videos)],
  };
}

// ---- matching ---------------------------------------------------------------

const STOP = new Set(
  "the a and of for to in on with by design branding brand campaign app landing page art direction digital new ui ux web advert print".split(" "),
);
const words = (s: string) =>
  new Set(s.toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter((w) => w.length > 1 && !STOP.has(w)));

function score(post: OldPost, project: Project & { client?: string }) {
  const a = words(`${post.url.split("/").pop()?.replace(/-/g, " ")} ${post.discipline} ${post.client} ${post.name}`);
  const b = words(`${project.title} ${project.client || ""}`);
  if (!a.size || !b.size) return 0;
  let n = 0;
  b.forEach((w) => { if (a.has(w)) n++; });
  return n / Math.min(a.size, b.size) + n * 0.01;
}

function autoMatch(posts: OldPost[], projects: Project[]): Map<string, string> {
  const pairs: [number, string, string][] = [];
  posts.forEach((po) => projects.forEach((pr) => {
    if (pr.importedFrom === po.url) pairs.push([99, po.id, pr.id]);
    else { const s = score(po, pr); if (s >= 0.5) pairs.push([s, po.id, pr.id]); }
  }));
  pairs.sort((x, y) => y[0] - x[0]);
  const usedPost = new Set<string>(), usedProject = new Set<string>(), out = new Map<string, string>();
  for (const [, po, pr] of pairs) {
    if (usedPost.has(po) || usedProject.has(pr)) continue;
    usedPost.add(po); usedProject.add(pr); out.set(po, pr);
  }
  return out;
}

const isPlaceholder = (s?: string) => !s || s.trim().length < 25 || /lorem ipsum/i.test(s);

function newTitle(p: OldPost) {
  const client = p.client && p.client.length < 40 ? p.client : "";
  const name = p.name && p.name.length < 70 ? p.name : "";
  if (client && name) return name.toLowerCase().includes(client.toLowerCase()) ? name : `${client} — ${name}`;
  return name || client || p.discipline.slice(0, 60) || "Untitled";
}

function captionText(p: OldPost) {
  return [p.discipline, p.client, p.name, ...p.rest].filter(Boolean).join("\n");
}

function tagsFrom(p: OldPost) {
  return p.discipline.length < 60 ? p.discipline.split(/\s*\/\s*/).map((t) => t.trim()).filter(Boolean) : [];
}

// ---- component --------------------------------------------------------------

export function TumblrImport({ projects }: { projects: Project[] }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copyImages, setCopyImages] = useState(true);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number; log: string[] }>({ done: 0, total: 0, log: [] });
  const [filter, setFilter] = useState<"all" | "update" | "new" | "skip">("all");

  const byId = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw: any[] = [];
        for (let start = 0; start < 1000; start += 50) {
          const j = await jsonp(start);
          raw.push(...j.posts);
          if (!j.posts.length || raw.length >= Number(j["posts-total"])) break;
        }
        const posts = raw.map(parsePost);
        const matches = autoMatch(posts, projects);
        if (cancelled) return;
        setRows(posts.map((post) => {
          const m = matches.get(post.id);
          const title = newTitle(post);
          // Posts with no media, the "clients" logo page and untitled posts start as skipped
          const skip = (!post.images.length && !post.videos.length) || /\/clients$/.test(post.url) || title === "Untitled";
          return { post, target: m ?? (skip ? "skip" : "new"), title };
        }));
      } catch (e: any) {
        if (!cancelled) setError(e.message);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // What will happen to each row, in words
  function plan(row: Row): string[] {
    const { post, target } = row;
    if (target === "skip") return [];
    if (target === "new") {
      return [
        "create project",
        post.images.length ? `${post.images.length} image${post.images.length > 1 ? "s" : ""}` : "",
        post.videos.length ? `${post.videos.length} video${post.videos.length > 1 ? "s" : ""}` : "",
      ].filter(Boolean);
    }
    const pr = byId.get(target);
    if (!pr) return [];
    const out: string[] = [];
    if (!pr.images?.length && post.images.length) out.push(`add ${post.images.length} image${post.images.length > 1 ? "s" : ""}`);
    if (!pr.motion?.length && post.videos.length) out.push(`add ${post.videos.length} video${post.videos.length > 1 ? "s" : ""}`);
    if (isPlaceholder(pr.description) && captionText(post)) out.push("replace placeholder text");
    if (!pr.tags?.length && tagsFrom(post).length) out.push("add tags");
    return out;
  }

  const summary = useMemo(() => {
    if (!rows) return null;
    let update = 0, create = 0, skip = 0, imgs = 0, nothing = 0;
    rows.forEach((r) => {
      const steps = plan(r);
      if (r.target === "skip") skip++;
      else if (r.target === "new") { create++; imgs += r.post.images.length; }
      else if (steps.length) { update++; if (steps.some((s) => s.includes("image"))) imgs += r.post.images.length; }
      else nothing++;
    });
    return { update, create, skip, imgs, nothing };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, byId]);

  async function bringImages(urls: string[], slug: string, log: (s: string) => void): Promise<ProjectImage[]> {
    if (!copyImages) return urls.map((url) => ({ url, description: "" }));
    const out: ProjectImage[] = new Array(urls.length);
    let i = 0;
    async function worker() {
      while (i < urls.length) {
        const k = i++;
        const src = urls[k];
        try {
          const res = await fetch(src);
          if (!res.ok) throw new Error(String(res.status));
          const blob = await res.blob();
          const ext = (src.split("?")[0].split(".").pop() || "jpg").slice(0, 4);
          const file = new File([blob], `${slug}-${k + 1}.${ext}`, { type: blob.type || "image/jpeg" });
          out[k] = { url: await uploadFile(file, { folder: "projects" }), description: "" };
        } catch (e: any) {
          log(`  image ${k + 1} kept as Tumblr link (${e.message})`);
          out[k] = { url: src, description: "" };
        }
      }
    }
    await Promise.all([worker(), worker(), worker(), worker()]);
    return out;
  }

  async function runImport() {
    if (!rows) return;
    const todo = rows.filter((r) => r.target !== "skip" && plan(r).length);
    if (!todo.length) { toast.info("Nothing to import"); return; }
    setRunning(true);
    const log: string[] = [];
    const push = (s: string) => { log.push(s); setProgress((p) => ({ ...p, log: [...log] })); };
    setProgress({ done: 0, total: todo.length, log: [] });

    for (const [n, row] of todo.entries()) {
      const { post } = row;
      const slug = (post.url.split("/").pop() || post.id).slice(0, 40);
      try {
        const motion: MotionItem[] = post.videos.map((url) => ({ url, description: "", type: "video" }));
        if (row.target === "new") {
          const images = await bringImages(post.images, slug, push);
          await addDoc(collection(db, "projects"), {
            title: row.title.trim() || "Untitled",
            description: captionText(post),
            detailedText: null,
            tags: tagsFrom(post),
            link: null,
            gridSize: "medium",
            imageFit: "cover",
            images,
            colors: [],
            logos: [],
            typography: [],
            motion,
            mockups: [],
            caseStudy: null,
            client: post.client || null,
            date: post.date || null,
            importedFrom: post.url,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          push(`✓ Created “${row.title}”`);
        } else {
          const pr = byId.get(row.target)!;
          const patch: Record<string, any> = { importedFrom: post.url, updatedAt: serverTimestamp() };
          if (!pr.images?.length && post.images.length) patch.images = await bringImages(post.images, slug, push);
          if (!pr.motion?.length && post.videos.length) patch.motion = motion;
          if (isPlaceholder(pr.description) && captionText(post)) patch.description = captionText(post);
          if (!pr.tags?.length && tagsFrom(post).length) patch.tags = tagsFrom(post);
          await updateDoc(doc(db, "projects", pr.id), patch);
          push(`✓ Updated “${pr.title}” (${plan(row).join(", ")})`);
        }
      } catch (e: any) {
        push(`✗ ${row.title}: ${e.message}`);
      }
      setProgress((p) => ({ ...p, done: n + 1 }));
    }
    setRunning(false);
    toast.success("Import finished — reload the page to see the projects");
  }

  const setRow = (id: string, patch: Partial<Row>) =>
    setRows((rs) => rs && rs.map((r) => (r.post.id === id ? { ...r, ...patch } : r)));

  if (error) return <div className="p-6 bg-red-50 border-2 border-red-200 rounded-lg">{error}</div>;
  if (!rows) return <div className="p-10 text-center text-gray-500" style={{ fontFamily: font }}>Reading italusportfolio.com…</div>;

  const visible = rows.filter((r) =>
    filter === "all" ? true : filter === "new" ? r.target === "new" : filter === "skip" ? r.target === "skip" : r.target !== "new" && r.target !== "skip",
  );
  const sortedProjects = [...projects].sort((a, b) => a.title.localeCompare(b.title));

  return (
    <div style={{ fontFamily: font }}>
      <div className="bg-white border-2 border-gray-200 rounded-lg p-6 mb-6">
        <h2 style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.02em" }}>Import from italusportfolio.com</h2>
        <p className="text-sm text-gray-600 mt-1 mb-4">
          {rows.length} posts found. Existing projects are only filled in — images are added only where a project has none,
          and text is replaced only when it’s placeholder text. Check the list, change any match, then import.
        </p>
        {summary && (
          <div className="flex flex-wrap gap-2 text-sm mb-4">
            <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200">{summary.update} to update</span>
            <span className="px-3 py-1 rounded-full bg-green-50 border border-green-200">{summary.create} new projects</span>
            <span className="px-3 py-1 rounded-full bg-gray-100 border border-gray-200">{summary.nothing} already complete</span>
            <span className="px-3 py-1 rounded-full bg-gray-100 border border-gray-200">{summary.skip} skipped</span>
            <span className="px-3 py-1 rounded-full bg-gray-100 border border-gray-200">{summary.imgs} images</span>
          </div>
        )}
        <label className="flex items-center gap-2 text-sm mb-4">
          <input type="checkbox" checked={copyImages} onChange={(e) => setCopyImages(e.target.checked)} disabled={running} />
          Copy images into Firebase Storage (recommended — otherwise they stay linked to Tumblr)
        </label>
        <div className="flex items-center gap-3">
          <button
            onClick={runImport}
            disabled={running}
            className="px-6 py-3 bg-black text-white rounded-md font-semibold disabled:opacity-40"
          >
            {running ? `Importing ${progress.done}/${progress.total}…` : "Import"}
          </button>
          {!running && progress.total > 0 && (
            <button onClick={() => window.location.reload()} className="px-4 py-3 border-2 border-gray-300 rounded-md">
              Reload to see changes
            </button>
          )}
        </div>
        {progress.log.length > 0 && (
          <pre className="mt-4 max-h-56 overflow-auto text-xs bg-gray-50 border border-gray-200 rounded p-3 whitespace-pre-wrap">
            {progress.log.join("\n")}
          </pre>
        )}
      </div>

      <div className="flex gap-2 mb-3 text-sm">
        {(["all", "update", "new", "skip"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-md border-2 ${filter === f ? "border-black bg-black text-white" : "border-gray-200 bg-white"}`}
          >
            {f === "all" ? "All" : f === "update" ? "Matched" : f === "new" ? "New" : "Skipped"}
          </button>
        ))}
      </div>

      <div className="bg-white border-2 border-gray-200 rounded-lg divide-y">
        {visible.map((row) => {
          const { post } = row;
          const steps = plan(row);
          return (
            <div key={post.id} className="flex gap-4 p-3 items-center">
              <div className="w-20 h-14 bg-gray-100 rounded overflow-hidden shrink-0">
                {post.images[0] && <img src={post.images[0]} alt="" loading="lazy" className="w-full h-full object-cover" />}
              </div>
              <div className="flex-1 min-w-0">
                <a href={post.url} target="_blank" rel="noreferrer" className="text-sm font-semibold hover:underline block truncate">
                  {[post.client, post.name].filter(Boolean).join(" — ") || post.discipline || post.url}
                </a>
                <div className="text-xs text-gray-500 truncate">
                  {post.discipline} · {post.date} · {post.images.length} img{post.videos.length ? ` · ${post.videos.length} video` : ""}
                </div>
              </div>
              <div className="w-80 shrink-0 space-y-1">
                <select
                  value={row.target}
                  disabled={running}
                  onChange={(e) => setRow(post.id, { target: e.target.value })}
                  className="w-full text-sm border-2 border-gray-200 rounded px-2 py-1"
                >
                  <option value="new">➕ Create new project</option>
                  <option value="skip">— Skip</option>
                  <optgroup label="Fill in existing project">
                    {sortedProjects.map((p) => (
                      <option key={p.id} value={p.id}>{p.title}</option>
                    ))}
                  </optgroup>
                </select>
                {row.target === "new" && (
                  <input
                    value={row.title}
                    disabled={running}
                    onChange={(e) => setRow(post.id, { title: e.target.value })}
                    className="w-full text-sm border-2 border-gray-200 rounded px-2 py-1"
                    placeholder="Project title"
                  />
                )}
                <div className="text-xs text-gray-500">
                  {row.target === "skip" ? "won’t be imported" : steps.length ? steps.join(" · ") : "nothing missing"}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
