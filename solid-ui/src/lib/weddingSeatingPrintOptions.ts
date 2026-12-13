export const SEATING_PRINT_THEMES = {
  sage: "#166534", ivory: "#6b5335", rose: "#9f1239", navy: "#1e3a8a", lavender: "#6b21a8", terracotta: "#9a3412",
  forest: "#065f46", charcoal: "#334155", burgundy: "#881337", ocean: "#155e75", plum: "#701a75", gold: "#854d0e",
} as const;
export type SeatingPrintOptions = { theme?: keyof typeof SEATING_PRINT_THEMES; paper?: "A4" | "A3" | "A2" | "poster"; initials?: string; showMeals?: boolean };
export function seatingPrintPaper(options: SeatingPrintOptions): string { return options.paper === "poster" ? "30in 40in" : options.paper === "A3" ? "A3" : options.paper === "A2" ? "A2" : "A4"; }
