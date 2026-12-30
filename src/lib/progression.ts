import { landmarksFor } from "./muscles";
import type { Equipment, Experience, MuscleId, Units } from "./types";

export function targetRir(week: number, weeks: number): number {
  const accumulation = weeks - 1;
  if (week >= weeks) return 4;
  if (accumulation <= 3) {
    return [3, 2, 1][week - 1] ?? 1;
  }
  if (accumulation === 4) {
    return [3, 2, 2, 1][week - 1] ?? 1;
  }
  return [3, 3, 2, 1, 0][week - 1] ?? 0;
}

export function weekLabel(week: number, weeks: number): string {
  if (week >= weeks) return "Deload";
  if (week === 1) return "Find the groove";
  if (week === weeks - 1) return "Peak week";
  return "Add work";
}

export function startingWeeklySets(
  muscle: MuscleId,
  experience: Experience,
  priority: boolean,
  frequency: number,
): number {
  const marks = landmarksFor(muscle, experience);
  const base = Math.max(marks.mev, frequency > 0 ? frequency * 2 : 0);
  const boosted = priority ? Math.min(marks.mrv, base + 2) : base;
  if (frequency === 0) return 0;
  return Math.max(frequency, boosted);
}

export function volumeDelta(feedback: {
  pump: number;
  soreness: number;
  workload: number;
  jointPain: number;
}): number {
  if (feedback.jointPain >= 2 || feedback.soreness >= 3 || feedback.workload >= 3) return -1;
  if (feedback.pump <= 1 && feedback.soreness <= 1 && feedback.workload <= 1) return 1;
  return 0;
}

export function clampSets(sets: number, muscle: MuscleId, experience: Experience, deload: boolean): number {
  const marks = landmarksFor(muscle, experience);
  if (deload) return Math.max(marks.mv, Math.round(sets * 0.5));
  return Math.min(marks.mrv, Math.max(marks.mv || 1, sets));
}

export function incrementFor(equipment: Equipment, units: Units): number {
  if (units === "kg") {
    if (equipment === "dumbbell") return 2;
    if (equipment === "barbell" || equipment === "smith" || equipment === "ez_bar") return 2.5;
    return 2.5;
  }
  if (equipment === "dumbbell") return 5;
  if (equipment === "barbell" || equipment === "smith" || equipment === "ez_bar") return 5;
  return 5;
}

export function roundToIncrement(weight: number, increment: number): number {
  return Math.round(weight / increment) * increment;
}

export function nextPrescription(input: {
  lastWeight: number | null;
  lastReps: number | null;
  lastRir: number | null;
  targetReps: number;
  targetRir: number;
  equipment: Equipment;
  units: Units;
  deload: boolean;
}): { weight: number | null; reps: number; note: string } {
  const { lastWeight, lastReps, lastRir, targetReps, targetRir, equipment, units, deload } = input;
  if (lastWeight == null || lastReps == null) {
    return { weight: null, reps: targetReps, note: "Pick a load that leaves the target RIR." };
  }
  if (deload) {
    const eased = roundToIncrement(lastWeight * 0.9, incrementFor(equipment, units));
    return { weight: Math.max(incrementFor(equipment, units), eased), reps: targetReps, note: "Deload load, about 90% of last week." };
  }
  const hitReps = lastReps >= targetReps;
  const hitEffort = lastRir == null || lastRir <= targetRir + 1;
  if (!hitReps || !hitEffort) {
    return { weight: lastWeight, reps: targetReps, note: "Hold the load and own the reps." };
  }
  const increment = incrementFor(equipment, units);
  const bumped = lastWeight + increment;
  const jump = (bumped - lastWeight) / lastWeight;
  if (jump > 0.06 && lastReps < targetReps + 2) {
    return {
      weight: lastWeight,
      reps: lastReps + 1,
      note: "The next jump is large, so add a rep before adding load.",
    };
  }
  return { weight: bumped, reps: targetReps, note: "Load goes up a small step from last session." };
}

export function epley(weight: number, reps: number): number {
  if (reps <= 1) return weight;
  return weight * (1 + reps / 30);
}

export function distributeSets(total: number, slots: number): number[] {
  if (slots <= 0) return [];
  const base = Math.floor(total / slots);
  let remainder = total % slots;
  return Array.from({ length: slots }, () => {
    const extra = remainder > 0 ? 1 : 0;
    remainder -= extra;
    return Math.max(1, base + extra);
  });
}
