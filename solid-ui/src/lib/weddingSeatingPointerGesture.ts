/** Capture belongs to the persistent viewport, never an immutable room object. */
export function startSeatingPointerGesture(
  event: PointerEvent,
  viewport: HTMLElement,
  callbacks: { start: () => void; move: (dx: number, dy: number) => void; end?: () => void },
): () => void {
  if (event.button !== 0) return () => {};
  event.preventDefault();
  event.stopPropagation();
  const { pointerId, clientX, clientY } = event;
  let changed = false;
  let ended = false;
  viewport.setPointerCapture(pointerId);
  const move = (next: PointerEvent) => {
    if (next.pointerId !== pointerId || ended) return;
    const dx = next.clientX - clientX;
    const dy = next.clientY - clientY;
    if (!changed && Math.hypot(dx, dy) < 2) return;
    if (!changed) { callbacks.start(); changed = true; }
    callbacks.move(dx, dy);
  };
  const stop = () => {
    if (ended) return;
    ended = true;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("blur", stop);
    if (viewport.hasPointerCapture(pointerId)) viewport.releasePointerCapture(pointerId);
    callbacks.end?.();
  };
  const up = (next: PointerEvent) => {
    if (next.pointerId !== pointerId) return;
    move(next);
    stop();
  };
  const cancel = (next: PointerEvent) => { if (next.pointerId === pointerId) stop(); };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
  window.addEventListener("blur", stop);
  return stop;
}
