import { useEffect, useRef } from "react";

const BEE_CURSOR_SRC = "/bee-cursor.png";

export function BeeCursor() {
  const cursorRef = useRef<HTMLImageElement>(null);
  const lastPointRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    document.documentElement.classList.add("bee-cursor-enabled");

    const moveCursor = (event: PointerEvent) => {
      const cursor = cursorRef.current;
      if (!cursor) return;

      const previous = lastPointRef.current;
      const dx = event.clientX - previous.x;
      const dy = event.clientY - previous.y;
      const angle = Math.max(-18, Math.min(18, dx * 0.28 + dy * 0.08));

      cursor.style.opacity = "1";
      cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0) translate(-74%, -45%) rotate(${angle}deg)`;
      lastPointRef.current = { x: event.clientX, y: event.clientY };
    };

    const hideCursor = () => {
      if (cursorRef.current) cursorRef.current.style.opacity = "0";
    };

    window.addEventListener("pointermove", moveCursor, { passive: true });
    window.addEventListener("pointerleave", hideCursor);
    window.addEventListener("blur", hideCursor);

    return () => {
      document.documentElement.classList.remove("bee-cursor-enabled");
      window.removeEventListener("pointermove", moveCursor);
      window.removeEventListener("pointerleave", hideCursor);
      window.removeEventListener("blur", hideCursor);
    };
  }, []);

  return (
    <img
      ref={cursorRef}
      src={BEE_CURSOR_SRC}
      alt=""
      aria-hidden="true"
      className="bee-cursor"
      draggable={false}
    />
  );
}
