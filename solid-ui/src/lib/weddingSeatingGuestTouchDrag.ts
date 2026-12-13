/** Long-press keeps ordinary scrolling available until a deliberate hold starts. */
export function startSeatingGuestTouchDrag(event: TouchEvent, options: {
  label: string; activate: () => void; move: (x: number, y: number) => void; drop: (x: number, y: number) => void; end: () => void;
}): () => void {
  const initial = event.changedTouches[0]; if (!initial) return () => {};
  const id = initial.identifier; let active = false, stopped = false, ghost: HTMLDivElement | undefined;
  let x = initial.clientX, y = initial.clientY;
  const timer = setTimeout(() => {
    active = true; options.activate();
    ghost = document.createElement("div"); ghost.textContent = options.label; ghost.setAttribute("aria-hidden", "true");
    Object.assign(ghost.style, { position: "fixed", zIndex: "10000", pointerEvents: "none", background: "#115e59", color: "white", borderRadius: "12px", padding: "8px 12px", left: `${x + 12}px`, top: `${y - 32}px` });
    document.body.append(ghost);
  }, 450);
  const touch = (e: TouchEvent) => Array.from(e.changedTouches).find(t => t.identifier === id);
  const stop = () => { if (stopped) return; stopped = true; clearTimeout(timer); ghost?.remove(); document.removeEventListener("touchmove", move); document.removeEventListener("touchend", end); document.removeEventListener("touchcancel", cancel); window.removeEventListener("blur", stop); if (active) options.end(); };
  const move = (e: TouchEvent) => {
    const point = touch(e); if (!point) return; x = point.clientX; y = point.clientY;
    if (!active) { if (Math.hypot(x - initial.clientX, y - initial.clientY) > 8) stop(); return; }
    e.preventDefault(); if (ghost) { ghost.style.left = `${x + 12}px`; ghost.style.top = `${y - 32}px`; } options.move(x, y);
  };
  const end = (e: TouchEvent) => { const point = touch(e); if (!point) return; if (active) { e.preventDefault(); options.drop(point.clientX, point.clientY); } stop(); };
  const cancel = () => stop();
  document.addEventListener("touchmove", move, { passive: false }); document.addEventListener("touchend", end, { passive: false }); document.addEventListener("touchcancel", cancel); window.addEventListener("blur", stop);
  return stop;
}
