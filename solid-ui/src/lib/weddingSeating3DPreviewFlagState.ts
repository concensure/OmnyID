export const WEDDING_SEATING_3D_PREVIEW_FLAG = "VITE_WEDDING_3D_PREVIEW_ENABLED" as const;
export const WEDDING_SEATING_3D_CONSTELLATIONS_FLAG = "VITE_WEDDING_3D_CONSTELLATIONS_ENABLED" as const;
export const WEDDING_SEATING_3D_RIPPLE_FLAG = "VITE_WEDDING_3D_RIPPLE_ENABLED" as const;

function enabled(env: Record<string, unknown>, key: string): boolean {
  const value = env[key];
  return value === true
    || (typeof value === "string" && ["1", "true", "on", "yes"].includes(value.trim().toLowerCase()));
}

export function weddingSeating3DPreviewEnabled(env: Record<string, unknown> = {}): boolean {
  return enabled(env, WEDDING_SEATING_3D_PREVIEW_FLAG);
}

export function weddingSeating3DConstellationsEnabled(env: Record<string, unknown> = {}): boolean {
  return enabled(env, WEDDING_SEATING_3D_CONSTELLATIONS_FLAG);
}

export function weddingSeating3DRippleEnabled(env: Record<string, unknown> = {}): boolean {
  return enabled(env, WEDDING_SEATING_3D_RIPPLE_FLAG);
}
