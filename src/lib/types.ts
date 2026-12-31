export type Units = "lb" | "kg";
export type Effort = "easy" | "medium" | "hard";
export type DayStatus = "done" | "missed";
export type ActivityId =
  | "upper"
  | "lower"
  | "push"
  | "pull"
  | "chest"
  | "back"
  | "soccer"
  | "short_run"
  | "long_run";

export type MuscleId =
  | "chest"
  | "back"
  | "quads"
  | "hamstrings"
  | "glutes"
  | "front_delts"
  | "side_delts"
  | "rear_delts"
  | "biceps"
  | "triceps"
  | "calves"
  | "abs"
  | "traps"
  | "forearms";

export type Equipment =
  | "barbell"
  | "dumbbell"
  | "cable"
  | "machine"
  | "bodyweight"
  | "ez_bar"
  | "smith";

export type Exercise = {
  id: string;
  name: string;
  muscle: MuscleId;
  equipment: Equipment;
  cues: string[];
  restSeconds: number;
  custom?: boolean;
};

export type LiftEntry = {
  exerciseId: string;
  exerciseName: string;
  weight: number | null;
  sets: number | null;
  reps: number | null;
  effort: Effort | null;
};

export type PreviousLift = {
  exerciseId: string;
  day: string;
  weight: number | null;
  sets: number | null;
  reps: number | null;
  effort: Effort | null;
};

export type PreviousRun = {
  activity: "short_run" | "long_run";
  day: string;
  miles: number | null;
  paceSeconds: number | null;
  effort: Effort | null;
};

export type DayLog = {
  day: string;
  activity: ActivityId;
  effort: Effort | null;
  miles: number | null;
  paceSeconds: number | null;
  lifts: LiftEntry[];
};

export type PlanDay = {
  day: string;
  activity: ActivityId | null;
  status: DayStatus | null;
};

export type AppSnapshot = {
  units: Units;
  exercises: Exercise[];
  split: Record<string, string[]>;
  weekTemplate: (ActivityId | null)[];
  days: PlanDay[];
  logs: DayLog[];
  previousLifts: PreviousLift[];
  previousRuns: PreviousRun[];
  simulated: boolean;
  viewerName: string;
};
