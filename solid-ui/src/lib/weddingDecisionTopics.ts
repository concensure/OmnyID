/** Optional prompts, never inferred commitments or legal requirements. IDs are persistent. */
export const decisionTopicGroups = ["Ceremony", "Music", "Weather & logistics", "Guest access"] as const;
export type DecisionTopicGroup = typeof decisionTopicGroups[number];
export type DecisionTopic = { id: string; group: DecisionTopicGroup; title: string; terms: string[]; prompt: string; choices: string[] };
const topic = (key: string, group: DecisionTopicGroup, title: string, terms: string[], prompt: string, choices: string[]): DecisionTopic => ({ id: `coverage-topic:${key}`, group, title, terms, prompt, choices });
export const decisionTopics: readonly DecisionTopic[] = [
  topic("ceremony-readings", "Ceremony", "Readings & traditions", ["ritual", "culture", "family"], "Would you like a reading or tradition, and who will take part? Check timing with your celebrant.", ["Personal reading", "Family tradition", "Keep it simple"]),
  topic("ceremony-vows", "Ceremony", "Personal vows", ["promises", "speech"], "Decide whether to write personal vows and how to prepare them with your celebrant. This does not confirm legal requirements.", ["Write our own", "Ask our celebrant", "No personal vows"]),
  topic("ceremony-order", "Ceremony", "Ceremony running order", ["entrance", "rehearsal", "processional"], "Agree who enters when, who holds the rings and who cues each moment.", ["Review with celebrant", "Plan a rehearsal"]),
  topic("ceremony-songs", "Music", "Ceremony entrance & exit songs", ["processional", "recessional", "aisle"], "Choose entrance and exit music, then check who starts and stops each track. A DJ is optional.", ["Recorded songs", "Live performance", "No music"]),
  topic("reception-music", "Music", "Reception music", ["playlist", "dj", "band", "dinner", "dancing"], "Choose the atmosphere and how the music will be played. Choosing a playlist does not require booking a performer.", ["Our playlist", "DJ", "Live music", "No music"]),
  topic("first-dance", "Music", "First dance song", ["dance", "song"], "Choose a song and timing, or intentionally skip this moment.", ["Choose a song", "Group dance", "Skip the first dance"]),
  topic("guest-song-requests", "Music", "Guest song requests", ["playlist", "requests", "do not play"], "Decide whether to collect requests and who checks them against your do-not-play list.", ["Collect requests", "Curated playlist only"]),
  topic("music-playback", "Music", "Music playback & sound check", ["speaker", "microphone", "power", "offline", "sound"], "Confirm speakers, power, an offline backup and a person to cue tracks with the venue or performer.", ["Venue equipment", "Performer equipment", "Arrange our own"]),
  topic("weather-backup", "Weather & logistics", "Wet weather & heat backup", ["rain", "outdoor", "shade", "wind"], "If any part is outdoors, agree a covered alternative, the decision time and who tells guests. Confirm venue arrangements directly.", ["Venue backup", "Arrange a backup", "Entirely indoors"]),
  topic("day-contacts", "Weather & logistics", "Wedding day contact & handover", ["coordinator", "supplier", "timeline", "delivery"], "Choose who handles arrivals and questions so you can enjoy the day. Agree what they need to know.", ["Venue coordinator", "Planner", "Trusted person"]),
  topic("pack-down", "Weather & logistics", "Pack-down & belongings", ["cleanup", "gifts", "returns", "hire"], "Agree who collects gifts, personal items and hired equipment, and check collection times.", ["Venue arrangement", "Vendor arrangement", "Friends or family"]),
  topic("step-free-route", "Guest access", "Step-free arrival & seating", ["accessibility", "wheelchair", "entrance", "parking"], "Ask the venue about the actual route, facilities and seating. Invite guests to share needs privately; do not assume access is confirmed.", ["Check with venue", "Arrange assistance"]),
  topic("quiet-space", "Guest access", "Quiet space & sensory comfort", ["sensory", "noise", "break", "lighting"], "Consider a quieter place and clear directions for anyone who needs a break.", ["Venue quiet room", "Designated quiet area", "Review guest needs"]),
  topic("dietary-handover", "Guest access", "Dietary requirements handover", ["allergies", "meal", "catering"], "Confirm how guest dietary information reaches the caterer and who checks acknowledgements. Keep individual health details in the private guest tools.", ["Confirm with caterer", "Confirm with venue"]),
];

export function topicMatches(item: { id: string; actionMetadata?: Record<string, unknown> | null }, id: string): boolean {
  // Search aliases are for discovery only, never automatic merging or exclusion.
  return item.id === id || item.actionMetadata?.coverage_topic_id === id;
}
export function findDecisionTopic(id: string): DecisionTopic | undefined { return decisionTopics.find(topic => topic.id === id); }
