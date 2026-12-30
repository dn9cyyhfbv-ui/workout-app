import type { Experience, Landmarks, MuscleId } from "./types";

export const MUSCLES: { id: MuscleId; label: string }[] = [
  { id: "chest", label: "Chest" },
  { id: "back", label: "Back" },
  { id: "quads", label: "Quads" },
  { id: "hamstrings", label: "Hamstrings" },
  { id: "glutes", label: "Glutes" },
  { id: "front_delts", label: "Front delts" },
  { id: "side_delts", label: "Side delts" },
  { id: "rear_delts", label: "Rear delts" },
  { id: "biceps", label: "Biceps" },
  { id: "triceps", label: "Triceps" },
  { id: "calves", label: "Calves" },
  { id: "abs", label: "Abs" },
  { id: "traps", label: "Traps" },
  { id: "forearms", label: "Forearms" },
];

export const MUSCLE_LABEL: Record<MuscleId, string> = Object.fromEntries(
  MUSCLES.map((m) => [m.id, m.label]),
) as Record<MuscleId, string>;

const BASE: Record<MuscleId, Landmarks> = {
  chest: { mv: 4, mev: 8, mavLow: 12, mavHigh: 18, mrv: 22 },
  back: { mv: 8, mev: 10, mavLow: 14, mavHigh: 20, mrv: 25 },
  quads: { mv: 6, mev: 8, mavLow: 12, mavHigh: 16, mrv: 20 },
  hamstrings: { mv: 4, mev: 6, mavLow: 10, mavHigh: 14, mrv: 20 },
  glutes: { mv: 0, mev: 4, mavLow: 6, mavHigh: 12, mrv: 16 },
  front_delts: { mv: 0, mev: 0, mavLow: 6, mavHigh: 8, mrv: 12 },
  side_delts: { mv: 6, mev: 8, mavLow: 14, mavHigh: 20, mrv: 26 },
  rear_delts: { mv: 6, mev: 8, mavLow: 14, mavHigh: 20, mrv: 26 },
  biceps: { mv: 5, mev: 8, mavLow: 12, mavHigh: 18, mrv: 26 },
  triceps: { mv: 4, mev: 6, mavLow: 10, mavHigh: 14, mrv: 18 },
  calves: { mv: 6, mev: 8, mavLow: 12, mavHigh: 16, mrv: 20 },
  abs: { mv: 0, mev: 0, mavLow: 12, mavHigh: 18, mrv: 25 },
  traps: { mv: 0, mev: 4, mavLow: 10, mavHigh: 16, mrv: 26 },
  forearms: { mv: 2, mev: 4, mavLow: 8, mavHigh: 14, mrv: 20 },
};

export function landmarksFor(muscle: MuscleId, experience: Experience): Landmarks {
  const base = BASE[muscle];
  if (experience === "beginner") {
    return {
      mv: base.mv,
      mev: Math.max(base.mv, Math.round(base.mev * 0.75) || base.mev),
      mavLow: Math.max(4, Math.round(base.mavLow * 0.8)),
      mavHigh: Math.max(6, Math.round(base.mavHigh * 0.8)),
      mrv: Math.max(8, Math.round(base.mrv * 0.8)),
    };
  }
  if (experience === "advanced") {
    return {
      mv: base.mv,
      mev: Math.round(base.mev * 1.15) || base.mev,
      mavLow: Math.round(base.mavLow * 1.1),
      mavHigh: Math.round(base.mavHigh * 1.1),
      mrv: Math.round(base.mrv * 1.1),
    };
  }
  return base;
}

export function isMuscleId(value: string): value is MuscleId {
  return MUSCLES.some((m) => m.id === value);
}
