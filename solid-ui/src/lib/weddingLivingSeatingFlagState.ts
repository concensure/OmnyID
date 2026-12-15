export const WEDDING_LIVING_SEATING_FLAG = "VITE_WEDDING_LIVING_SEATING_ENABLED" as const;

export function weddingLivingSeatingEnabled(env: Record<string, unknown> = {}): boolean {
  const value = env[WEDDING_LIVING_SEATING_FLAG];
  return value === undefined || value === true
    || (typeof value === "string" && ["1", "true", "on", "yes"].includes(value.trim().toLowerCase()));
}
