export const diaryDetails = [
  { key: "ecstatic", label: "Ecstatic", group: "Mood", icon: "✦", color: "#fde68a" },
  { key: "happy", label: "Happy", group: "Mood", icon: "☺", color: "#fed7aa" },
  { key: "calm", label: "Calm", group: "Mood", icon: "◡", color: "#ccfbf1" },
  { key: "surprised", label: "Surprised", group: "Mood", icon: "○", color: "#e9d5ff" },
  { key: "sad", label: "Sad", group: "Mood", icon: "⌢", color: "#bae6fd" },
  { key: "overwhelmed", label: "Overwhelmed", group: "Mood", icon: "≈", color: "#fecdd3" },
  { key: "period-start", label: "Period started", group: "Period", icon: "●", color: "#fecdd3" },
  { key: "period-light", label: "Light flow", group: "Period", icon: "◔", color: "#ffe4e6" },
  { key: "period-medium", label: "Medium flow", group: "Period", icon: "◑", color: "#fecdd3" },
  { key: "period-heavy", label: "Heavy flow", group: "Period", icon: "●", color: "#fda4af" },
  { key: "period-end", label: "Period ended", group: "Period", icon: "◇", color: "#ffe4e6" },
  { key: "energised", label: "Energised", group: "Energy", icon: "ϟ", color: "#d9f99d" },
  { key: "steady", label: "Steady", group: "Energy", icon: "≈", color: "#ccfbf1" },
  { key: "tired", label: "Tired", group: "Energy", icon: "☾", color: "#ddd6fe" },
] as const;
export type DiaryDetailKey = typeof diaryDetails[number]["key"];
export function readDiaryDetails(value: unknown): DiaryDetailKey[] {
  if (!Array.isArray(value)) return [];
  return diaryDetails.filter(detail => value.includes(detail.key)).map(detail => detail.key);
}
export function diaryDetailsText(keys: readonly DiaryDetailKey[]): string {
  return diaryDetails.filter(detail => keys.includes(detail.key)).map(detail => `${detail.group}: ${detail.label}`).join(" · ");
}
export function diaryDetailsFromContent(content: Record<string, unknown>): DiaryDetailKey[] {
  return readDiaryDetails(content.diary_detail_keys);
}
