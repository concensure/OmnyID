import type { WeddingSeating3DProjection } from "@/lib/weddingSeating3DProjectionState";

export type WeddingSeating3DEffect = "miniature_reveal" | "guest_constellations" | "dance_floor_ripple";
export type WeddingSeating3DEffectStatus = "idle" | "playing" | "stopped" | "complete";

export type WeddingSeating3DEffectState = {
  effect: WeddingSeating3DEffect;
  status: WeddingSeating3DEffectStatus;
  progress: number;
  loop: boolean;
};

export function weddingSeating3DEffectAvailable(
  projection: WeddingSeating3DProjection,
  effect: WeddingSeating3DEffect,
): boolean {
  if (effect === "dance_floor_ripple") return projection.danceFloors.length > 0;
  if (effect === "guest_constellations") return projection.constellationEdges.length > 0;
  return projection.tables.some((table) => table.seats.some((seat) => seat.guest));
}

export function startWeddingSeating3DEffect(
  effect: WeddingSeating3DEffect,
  options: { loop?: boolean; reducedMotion?: boolean } = {},
): WeddingSeating3DEffectState {
  return {
    effect,
    status: options.reducedMotion ? "complete" : "playing",
    progress: options.reducedMotion ? 1 : 0,
    loop: options.loop === true,
  };
}

export function advanceWeddingSeating3DEffect(
  state: WeddingSeating3DEffectState,
  progress: number,
): WeddingSeating3DEffectState {
  if (state.status !== "playing") return state;
  const bounded = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  if (bounded < 1) return { ...state, progress: bounded };
  return state.loop
    ? { ...state, progress: 0 }
    : { ...state, status: "complete", progress: 1 };
}

export function stopWeddingSeating3DEffect(state: WeddingSeating3DEffectState): WeddingSeating3DEffectState {
  return state.status === "playing" ? { ...state, status: "stopped" } : state;
}
