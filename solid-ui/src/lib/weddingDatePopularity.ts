import source from "../../../Documents/wedding research/abs-marriages-2025/marriages-by-date-2025.csv?raw";

const rows = source.trim().split(/\r?\n/).slice(1).map(line => {
  const [date, , count] = line.split(",");
  return { date, count: Number(count), day: new Date(`${date}T12:00:00Z`) };
});
const counts = rows.map(row => row.count).sort((a, b) => a - b);
export const popularityBands = [
  { min: 98, label: "Exceptional · top 2%", color: "#e11d48", ink: "#ffffff" },
  { min: 95, label: "Very popular · 95–98%", color: "#fb923c", ink: "#431407" },
  { min: 80, label: "Popular · 80–95%", color: "#fde68a", ink: "#451a03" },
  { min: 20, label: "Typical · 20–80%", color: "#f1f5f9", ink: "#334155" },
  { min: 5, label: "Quieter · 5–20%", color: "#bae6fd", ink: "#0c4a6e" },
  { min: 2, label: "Very quiet · 2–5%", color: "#7dd3fc", ink: "#0c4a6e" },
  { min: 0, label: "Quietest · bottom 2%", color: "#38bdf8", ink: "#082f49" },
] as const;

export function weddingDatePopularity(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const target = new Date(`${date}T12:00:00Z`);
  if (!Number.isFinite(target.getTime()) || target.toISOString().slice(0, 10) !== date) return null;
  const occurrence = Math.ceil(target.getUTCDate() / 7);
  const matching = rows.filter(row => row.day.getUTCMonth() === target.getUTCMonth() && row.day.getUTCDay() === target.getUTCDay());
  // A future fifth occurrence absent in 2025 uses the last matching weekday, explicitly labelled.
  const row = matching.find(row => Math.ceil(row.day.getUTCDate() / 7) === occurrence) ?? matching.at(-1);
  if (!row) return null;
  const percentile = 100 * counts.filter(count => count < row.count).length / counts.length;
  return { ...row, percentile, band: popularityBands.find(band => percentile >= band.min)!, fallback: Math.ceil(row.day.getUTCDate() / 7) !== occurrence };
}
