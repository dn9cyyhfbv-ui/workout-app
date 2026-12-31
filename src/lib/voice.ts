import { ACTIVITIES, isActivityId } from "./activities";
import type { ActivityId, Effort, Exercise } from "./types";

export type VoiceCommand =
  | { type: "activity"; activity: ActivityId }
  | { type: "status"; status: "done" | "missed" }
  | { type: "lift"; exerciseId: string; exerciseName: string; weight: number | null; sets: number | null; reps: number | null; effort: Effort | null }
  | { type: "run"; miles: number | null; paceSeconds: number | null; effort: Effort | null }
  | { type: "effort"; effort: Effort }
  | { type: "unknown"; text: string };

const NUMBER_WORDS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  hundred: 100,
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9:.\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function wordsToNumbers(text: string): string {
  const parts = text.split(" ");
  const out: string[] = [];
  let current: number | null = null;
  const flush = () => {
    if (current != null) out.push(String(current));
    current = null;
  };
  for (const part of parts) {
    if (part === "hundred" && current != null) {
      current *= 100;
      continue;
    }
    const value = NUMBER_WORDS[part];
    if (value == null) {
      flush();
      out.push(part);
      continue;
    }
    if (current == null) current = value;
    else if (current >= 20 && current % 10 === 0 && value < 10) current += value;
    else {
      flush();
      current = value;
    }
  }
  flush();
  return out.join(" ");
}

function effortFrom(text: string): Effort | null {
  if (/\bhard\b/.test(text)) return "hard";
  if (/\bmedium\b|\bmoderate\b/.test(text)) return "medium";
  if (/\beasy\b/.test(text)) return "easy";
  return null;
}

function activityFrom(text: string): ActivityId | null {
  if (/\bshort run\b/.test(text)) return "short_run";
  if (/\blong run\b/.test(text)) return "long_run";
  for (const activity of ACTIVITIES) {
    const label = activity.label.toLowerCase();
    if (text.includes(label) || text.includes(activity.id.replace("_", " "))) return activity.id;
  }
  return null;
}

function matchExercise(text: string, exercises: Exercise[]): Exercise | null {
  const ranked = exercises
    .map((exercise) => {
      const name = normalize(exercise.name);
      const hit = text.includes(name) || name.split(" ").every((word) => word.length < 3 || text.includes(word));
      return { exercise, score: hit ? name.length : 0 };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
  return ranked[0]?.exercise ?? null;
}

export function parseVoice(raw: string, exercises: Exercise[]): VoiceCommand {
  const text = wordsToNumbers(normalize(raw));
  if (!text) return { type: "unknown", text: raw };

  if (/\b(done|completed|finished|green)\b/.test(text) && !/\bnot\b/.test(text)) {
    return { type: "status", status: "done" };
  }
  if (/\b(missed|skipped|red|did not|didn't)\b/.test(text)) {
    return { type: "status", status: "missed" };
  }

  const exercise = matchExercise(text, exercises);
  if (exercise) {
    const setsReps = text.match(/(\d+)\s*(?:sets?|x|by)\s*(?:of\s*)?(\d+)/);
    const weightMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:lb|lbs|pounds|kg|kilos)?/);
    const effort = effortFrom(text);
    let weight: number | null = null;
    let sets: number | null = setsReps ? Number(setsReps[1]) : null;
    let reps: number | null = setsReps ? Number(setsReps[2]) : null;
    if (weightMatch) {
      const value = Number(weightMatch[1]);
      if (sets == null || value !== sets) weight = value;
    }
    if (sets == null) {
      const lone = [...text.matchAll(/\b(\d+)\b/g)].map((match) => Number(match[1]));
      if (lone.length >= 2 && weight == null) {
        sets = lone[0] ?? null;
        reps = lone[1] ?? null;
      }
    }
    return { type: "lift", exerciseId: exercise.id, exerciseName: exercise.name, weight, sets, reps, effort };
  }

  const milesMatch = text.match(/(\d+(?:\.\d+)?)\s*miles?/);
  const paceMatch = text.match(/(\d{1,2}):(\d{2})/) ?? text.match(/(\d+(?:\.\d+)?)\s*(?:min|minute)/);
  if (milesMatch || paceMatch || /\brun\b/.test(text)) {
    const miles = milesMatch ? Number(milesMatch[1]) : null;
    let paceSeconds: number | null = null;
    if (paceMatch) {
      paceSeconds = paceMatch[2] != null ? Number(paceMatch[1]) * 60 + Number(paceMatch[2]) : Math.round(Number(paceMatch[1]) * 60);
    }
    return { type: "run", miles, paceSeconds, effort: effortFrom(text) };
  }

  const activity = activityFrom(text);
  if (activity && isActivityId(activity)) return { type: "activity", activity };

  const effort = effortFrom(text);
  if (effort) return { type: "effort", effort };

  return { type: "unknown", text: raw };
}
