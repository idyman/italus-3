import { useEffect, useMemo, useState } from "react";
import type { ProjectImage } from "../App";

// Lays project images out in rows that fit the screen: wide images get a row of their own,
// squares and portraits sit side by side. Every image keeps its own proportions (no cropping),
// and no row is taller than the screen.

const FALLBACK_RATIO = 16 / 9;

export function useImageRatios(urls: string[]) {
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const key = urls.join("|");

  useEffect(() => {
    let cancelled = false;
    const found: Record<string, number> = {};
    const done = () => { if (!cancelled) setRatios({ ...found }); };
    urls.forEach((url) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        found[url] = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : FALLBACK_RATIO;
        done();
      };
      img.onerror = () => { found[url] = FALLBACK_RATIO; done(); };
      img.src = url;
    });
    // Don't hold the page back for a slow image
    const timer = window.setTimeout(() => {
      urls.forEach((url) => { if (!(url in found)) found[url] = FALLBACK_RATIO; });
      done();
    }, 4000);
    return () => { cancelled = true; window.clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return ratios;
}

export function useNarrow() {
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 639px)");
    const update = () => setNarrow(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return narrow;
}

interface Cell { image: ProjectImage; index: number; ratio: number }

function buildRows(cells: Cell[], target: number) {
  const rows: Cell[][] = [];
  let row: Cell[] = [];
  let sum = 0;
  cells.forEach((cell) => {
    if (row.length && (sum >= target * 0.75 || sum + cell.ratio > target * 1.35)) {
      rows.push(row);
      row = [];
      sum = 0;
    }
    row.push(cell);
    sum += cell.ratio;
  });
  if (row.length) rows.push(row);
  return rows;
}

interface ProjectGalleryProps {
  images: ProjectImage[];
  title: string;
  firstIndex: number; // index of images[0] in the full-screen viewer
  onOpen: (index: number) => void;
}

export function ProjectGallery({ images, title, firstIndex, onOpen }: ProjectGalleryProps) {
  const urls = useMemo(() => images.map((image) => image.url), [images]);
  const ratios = useImageRatios(urls);
  const narrow = useNarrow();
  const ready = urls.every((url) => url in ratios);

  if (!ready) {
    return (
      <div className="grid gap-2 sm:gap-3" aria-busy="true">
        {images.slice(0, 2).map((image) => (
          <div key={image.url} className="aspect-video w-full bg-[var(--idy-band)]" />
        ))}
      </div>
    );
  }

  const cells = images.map((image, index) => ({ image, index, ratio: ratios[image.url] || FALLBACK_RATIO }));
  const rows = buildRows(cells, narrow ? 1 : 2);

  return (
    <div className="grid gap-2 sm:gap-3">
      {rows.map((row) => {
        const sum = row.reduce((total, cell) => total + cell.ratio, 0);
        return (
          <div
            key={row.map((cell) => cell.index).join("-")}
            className="mx-auto flex w-full gap-2 sm:gap-3"
            // Never taller than the screen: narrow rows are centred instead of blown up
            style={{ maxWidth: `calc((100svh - 6rem) * ${sum.toFixed(3)})` }}
          >
            {row.map((cell) => (
              <button
                key={cell.image.url + cell.index}
                type="button"
                onClick={() => onOpen(firstIndex + cell.index)}
                className="idy-frame idy-reveal block cursor-zoom-in p-0"
                style={{ flex: `${cell.ratio} 1 0%`, aspectRatio: String(cell.ratio) }}
                aria-label={`Open image ${firstIndex + cell.index + 1} full screen`}
              >
                <img
                  src={cell.image.url}
                  alt={cell.image.description && !/image \d+$/i.test(cell.image.description) ? cell.image.description : `${title}, image ${firstIndex + cell.index + 1}`}
                  loading="lazy"
                  decoding="async"
                />
              </button>
            ))}
          </div>
        );
      })}
    </div>
  );
}
