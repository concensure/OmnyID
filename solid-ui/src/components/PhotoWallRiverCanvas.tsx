import { createEffect, onCleanup, onMount } from "solid-js";

export type PhotoWallRiverPhoto = { id: string; url: string; alt: string };

type Point = { x: number; y: number };
type Rect = Point & { width: number; height: number; id: string };
type RowMotion = { offset: number; targetOffset: number; flow: number };

const BASE_FLOW_PX_PER_SECOND = 28;
const WAKE_RADIUS_PX = 210;
const SMOOTHING = 0.1;

export function smoothToward(current: number, target: number, amount = SMOOTHING): number {
  return current + (target - current) * amount;
}

/** A Gaussian wake has no visible edge and tops out at four times base flow. */
export function gaussianWakeMultiplier(distance: number, radius = WAKE_RADIUS_PX): number {
  const safeRadius = Math.max(1, radius);
  return 1 + 3 * Math.exp(-(distance * distance) / (2 * safeRadius * safeRadius));
}

function modulo(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

function contains(rect: Rect, point: Point): boolean {
  return point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
}

function fitCover(image: HTMLImageElement, rect: Rect): [number, number, number, number] {
  const scale = Math.max(rect.width / image.naturalWidth, rect.height / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  return [rect.x + (rect.width - width) / 2, rect.y + (rect.height - height) / 2, width, height];
}

export function PhotoWallRiverCanvas(props: { photos: readonly PhotoWallRiverPhoto[]; paused?: boolean; speed?: number }) {
  let canvas: HTMLCanvasElement | undefined;
  let frame = 0;
  let resizeObserver: ResizeObserver | undefined;
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let lastFrame = 0;
  let pointer: Point | null = null;
  let pointerMovedAt = 0;
  let hoveredId: string | null = null;
  let hoveredAt = 0;
  let dwellId: string | null = null;
  let focusedId: string | null = null;
  let focusSource: Rect | null = null;
  let focusProgress = 0;
  let focusTarget = 0;
  let keyboardIndex = 0;
  let drawn: Rect[] = [];
  let rows: RowMotion[] = [];
  const images = new Map<string, HTMLImageElement>();

  const context = () => canvas?.getContext("2d") ?? null;
  const reducedMotion = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

  function photoFor(id: string | null): PhotoWallRiverPhoto | null {
    return props.photos.find((photo) => photo.id === id) ?? null;
  }

  function imageFor(photo: PhotoWallRiverPhoto): HTMLImageElement | null {
    const existing = images.get(photo.id);
    if (existing) return existing.complete && existing.naturalWidth > 0 ? existing : null;
    const image = new Image();
    image.decoding = "async";
    image.addEventListener("load", () => { /* the next animation frame paints it */ });
    image.src = photo.url;
    images.set(photo.id, image);
    return null;
  }

  function resize() {
    if (!canvas) return;
    const bounds = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(bounds.width));
    height = Math.max(1, Math.round(bounds.height));
    pixelRatio = Math.min(2, globalThis.devicePixelRatio || 1);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
  }

  function findTile(point: Point): Rect | null {
    for (let index = drawn.length - 1; index >= 0; index -= 1) {
      if (contains(drawn[index], point)) return drawn[index];
    }
    return null;
  }

  function setFocused(id: string, source: Rect | null) {
    focusedId = id;
    focusSource = source;
    focusTarget = 1;
  }

  function closeFocus() {
    focusTarget = 0;
    dwellId = null;
  }

  function drawPhoto(ctx: CanvasRenderingContext2D, photo: PhotoWallRiverPhoto, rect: Rect, brightness: number, blur = 0) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.width, rect.height, Math.min(18, rect.width * 0.12));
    ctx.clip();
    const image = imageFor(photo);
    if (image) {
      ctx.filter = `${blur ? `blur(${blur}px) ` : ""}brightness(${brightness}) saturate(1.04)`;
      ctx.drawImage(image, ...fitCover(image, rect));
    } else {
      const shade = 240 - (photo.id.length % 18);
      ctx.fillStyle = `hsl(${shade} 35% 88%)`;
      ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
    }
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,.72)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.width, rect.height, Math.min(18, rect.width * 0.12));
    ctx.stroke();
    ctx.restore();
  }

  function draw(time: number) {
    const ctx = context();
    if (!ctx || !canvas) return;
    const elapsedSeconds = lastFrame ? Math.min(0.05, Math.max(0.001, (time - lastFrame) / 1000)) : 1 / 60;
    lastFrame = time;
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#fff8f8");
    gradient.addColorStop(1, "#ffe8ec");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    if (!props.photos.length) return;

    const tileWidth = Math.max(118, Math.min(208, width / 2.35));
    const tileHeight = tileWidth * 0.72;
    const spacing = tileWidth + 18;
    const rowHeight = tileHeight + 22;
    // Keep every painted row inside the canvas rather than deliberately adding
    // a clipped overscan row at the bottom. The taller presentation surface
    // below gives the minimum three rows room even on wide screens.
    const rowCount = Math.max(3, Math.floor((height + 11) / rowHeight));
    while (rows.length < rowCount) rows.push({ offset: rows.length % 2 ? spacing * 0.45 : 0, targetOffset: rows.length % 2 ? spacing * 0.45 : 0, flow: 1 });
    rows.length = rowCount;
    drawn = [];

    const now = performance.now();
    if (hoveredId && pointer && now - hoveredAt >= 300 && now - pointerMovedAt >= 250 && !focusedId) dwellId = hoveredId;
    if (!hoveredId || focusedId) dwellId = null;
    const activeDwell = dwellId && !focusedId ? dwellId : null;
    const motionScale = (props.paused ?? reducedMotion()) ? 0 : Math.max(0, Math.min(1, props.speed ?? 0.5));
    // The dwell preview deliberately paints after every river tile. Otherwise
    // the next tile in reading order can cover its enlarged lower/right edge.
    let dwellPreview: { photo: PhotoWallRiverPhoto; rect: Rect; brightness: number } | null = null;

    for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
      const row = rows[rowIndex];
      const direction = rowIndex % 2 === 0 ? 1 : -1;
      const y = 11 + rowIndex * rowHeight;
      const rowDistance = pointer ? Math.abs(y + tileHeight / 2 - pointer.y) : Infinity;
      const desiredFlow = focusedId ? 0 : activeDwell ? 0.025 : gaussianWakeMultiplier(rowDistance);
      row.flow = smoothToward(row.flow, desiredFlow);
      row.targetOffset += direction * BASE_FLOW_PX_PER_SECOND * row.flow * motionScale * elapsedSeconds;
      row.offset = smoothToward(row.offset, row.targetOffset);
      const cycle = spacing * props.photos.length;
      const phase = modulo(row.offset, cycle);
      const whole = Math.floor(phase / spacing);
      const remainder = phase - whole * spacing;
      const visibleColumns = Math.ceil(width / spacing) + 3;
      for (let column = -2; column < visibleColumns; column += 1) {
        // Counter-advance the source index as the wrapped phase advances, so
        // the same image crosses a seam instead of being replaced at it.
        const photo = props.photos[modulo(column - whole + rowIndex * 11, props.photos.length)];
        const centreX = column * spacing + remainder + spacing / 2;
        const centreY = y + tileHeight / 2;
        const distance = pointer ? Math.hypot(centreX - pointer.x, centreY - pointer.y) : Infinity;
        const wake = Number.isFinite(distance) ? Math.exp(-(distance * distance) / (2 * WAKE_RADIUS_PX * WAKE_RADIUS_PX)) : 0;
        const dwellScale = activeDwell === photo.id ? 1.5 : 1;
        const scale = (1 + wake * 0.08) * dwellScale;
        const rect: Rect = {
          id: photo.id,
          x: centreX - (tileWidth * scale) / 2,
          y: centreY - (tileHeight * scale) / 2 - wake * 8,
          width: tileWidth * scale,
          height: tileHeight * scale,
        };
        // The focused copy is painted in a dedicated final pass below. Keeping
        // it out of the river pass makes its stacking order explicit instead
        // of allowing a later neighbouring tile to cover its zoom animation.
        if (focusedId === photo.id) continue;
        drawn.push(rect);
        if (activeDwell === photo.id) {
          dwellPreview = { photo, rect, brightness: 1 + wake * 0.16 };
          continue;
        }
        drawPhoto(ctx, photo, rect, 1 + wake * 0.16, focusProgress * 3);
      }
    }

    if (dwellPreview && !focusedId) {
      drawPhoto(ctx, dwellPreview.photo, dwellPreview.rect, dwellPreview.brightness, focusProgress * 3);
    }

    if (focusedId) {
      focusProgress = smoothToward(focusProgress, focusTarget);
      if (focusProgress < 0.012 && focusTarget === 0) {
        focusedId = null;
        focusSource = null;
        focusProgress = 0;
      } else {
        ctx.save();
        ctx.fillStyle = `rgba(54, 13, 25, ${0.62 * focusProgress})`;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
        const focused = photoFor(focusedId);
        if (focused) {
          const image = imageFor(focused);
          const start = focusSource ?? { id: focusedId, x: width * 0.35, y: height * 0.35, width: width * 0.3, height: height * 0.3 };
          const aspect = image?.naturalWidth && image.naturalHeight ? image.naturalWidth / image.naturalHeight : 1.35;
          const maxWidth = width * 0.75;
          const maxHeight = height * 0.75;
          const targetWidth = Math.min(maxWidth, maxHeight * aspect);
          const targetHeight = targetWidth / aspect;
          const rect: Rect = {
            id: focused.id,
            x: smoothToward(start.x, (width - targetWidth) / 2, focusProgress),
            y: smoothToward(start.y, (height - targetHeight) / 2, focusProgress),
            width: smoothToward(start.width, targetWidth, focusProgress),
            height: smoothToward(start.height, targetHeight, focusProgress),
          };
          drawPhoto(ctx, focused, rect, 1.06);
        }
      }
    }

    const keyboardPhoto = props.photos[keyboardIndex];
    if (keyboardPhoto && !focusedId) {
      const tile = drawn.find((entry) => entry.id === keyboardPhoto.id);
      if (tile) {
        ctx.save();
        ctx.strokeStyle = "#be123c";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(tile.x - 2, tile.y - 2, tile.width + 4, tile.height + 4, 18);
        ctx.stroke();
        ctx.restore();
      }
    }
    frame = requestAnimationFrame(draw);
  }

  function canvasPoint(event: PointerEvent | MouseEvent): Point {
    const bounds = canvas!.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  onMount(() => {
    resize();
    resizeObserver = new ResizeObserver(resize);
    if (canvas) resizeObserver.observe(canvas);
    frame = requestAnimationFrame(draw);
  });

  createEffect(() => {
    for (const photo of props.photos) imageFor(photo);
    keyboardIndex = Math.min(keyboardIndex, Math.max(0, props.photos.length - 1));
  });

  onCleanup(() => {
    cancelAnimationFrame(frame);
    resizeObserver?.disconnect();
    images.forEach((image) => { image.src = ""; });
  });

  return <div class="mt-4 overflow-hidden rounded-2xl border border-rose-200 bg-rose-50 shadow-inner" aria-label="Interactive Photo Wall river">
    <canvas
      ref={canvas}
      class="block h-[min(72vh,760px)] min-h-[540px] w-full touch-manipulation outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-rose-500"
      role="application"
      tabindex="0"
      aria-label={`Interactive Photo Wall river with ${props.photos.length} private memories. Move the pointer to wake the flow; pause over a memory for a preview; click a memory to focus it; press Escape to return.`}
      onPointerMove={(event) => {
        const next = canvasPoint(event);
        if (!pointer || Math.hypot(next.x - pointer.x, next.y - pointer.y) > 10) pointerMovedAt = performance.now();
        pointer = next;
        const nextHover = findTile(next)?.id ?? null;
        if (nextHover !== hoveredId) { hoveredId = nextHover; hoveredAt = performance.now(); dwellId = null; }
      }}
      onPointerLeave={() => { pointer = null; hoveredId = null; dwellId = null; }}
      onClick={(event) => {
        const tile = findTile(canvasPoint(event));
        if (focusedId) { if (!tile || tile.id !== focusedId) closeFocus(); return; }
        if (tile) setFocused(tile.id, tile);
      }}
      onKeyDown={(event) => {
        if (!props.photos.length) return;
        if (event.key === "Escape") { event.preventDefault(); closeFocus(); return; }
        if (event.key === "ArrowRight" || event.key === "ArrowDown") { event.preventDefault(); keyboardIndex = modulo(keyboardIndex + 1, props.photos.length); return; }
        if (event.key === "ArrowLeft" || event.key === "ArrowUp") { event.preventDefault(); keyboardIndex = modulo(keyboardIndex - 1, props.photos.length); return; }
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); const photo = props.photos[keyboardIndex]; if (photo) setFocused(photo.id, drawn.find((tile) => tile.id === photo.id) ?? null); }
      }}
    />
    <p class="px-3 py-2 text-xs leading-5 text-rose-950/70">The river drifts continuously. Move nearby to quicken it, pause over a memory to preview it, then click or press Enter to dive in. Press Escape or click the background to return.</p>
  </div>;
}
