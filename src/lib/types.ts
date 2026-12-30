export type Units = "lb" | "kg";
export type Experience = "beginner" | "intermediate" | "advanced";
export type Technique = "straight" | "drop" | "rest_pause";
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

export type ProgramExercise = {
  exerciseId: string;
  sets: number;
  repMin: number;
  repMax: number;
  restSeconds: number;
  technique: Technique;
};

export type ProgramDay = {
  name: string;
  exercises: ProgramExercise[];
};

export type ProgramTemplate = {
  id: string;
  name: string;
  split: string;
  daysPerWeek: number;
  summary: string;
  level: string;
  days: ProgramDay[];
};

export type MesoProgram = {
  days: ProgramDay[];
};

export type Landmarks = {
  mv: number;
  mev: number;
  mavLow: number;
  mavHigh: number;
  mrv: number;
};

export type Profile = {
  owner: string;
  units: Units;
  experience: Experience;
  displayName: string;
};

export type Mesocycle = {
  id: string;
  name: string;
  templateId: string;
  weeks: number;
  currentWeek: number;
  status: "active" | "completed";
  experience: Experience;
  priorityMuscles: MuscleId[];
  program: MesoProgram;
  startedAt: string;
};

export type LoggedSet = {
  id: string;
  setIndex: number;
  weight: number | null;
  reps: number | null;
  rir: number | null;
  completed: boolean;
  isWarmup: boolean;
  dropWeight: number | null;
  dropReps: number | null;
  restPauseReps: number | null;
};

export type SessionExercise = {
  id: string;
  exerciseId: string;
  name: string;
  muscle: MuscleId;
  equipment: Equipment;
  cues: string[];
  technique: Technique;
  restSeconds: number;
  targetSets: number;
  repMin: number;
  repMax: number;
  suggestedWeight: number | null;
  previous: { weight: number; reps: number; rir: number | null } | null;
  sets: LoggedSet[];
};

export type WorkoutSession = {
  id: string;
  mesoId: string | null;
  week: number;
  dayIndex: number;
  dayName: string;
  status: "in_progress" | "completed";
  isDeload: boolean;
  targetRir: number;
  startedAt: string;
  completedAt: string | null;
  notes: string;
  exercises: SessionExercise[];
};

export type MuscleFeedback = {
  muscle: MuscleId;
  pump: number;
  soreness: number;
  workload: number;
  jointPain: number;
};

export type HistoryItem = {
  id: string;
  dayName: string;
  week: number;
  startedAt: string;
  completedAt: string | null;
  setCount: number;
  volume: number;
  isDeload: boolean;
};

export type PersonalRecord = {
  exerciseId: string;
  name: string;
  weight: number;
  reps: number;
  e1rm: number;
  achievedAt: string;
};

export type VolumeRow = {
  muscle: MuscleId;
  label: string;
  weeklySets: number;
  landmarks: Landmarks;
  priority: boolean;
};

export type AppSnapshot = {
  profile: Profile;
  meso: Mesocycle | null;
  activeSession: WorkoutSession | null;
  nextDay: { dayIndex: number; name: string; exerciseCount: number } | null;
  weekPlan: { week: number; rir: number; isDeload: boolean; label: string }[];
  volume: VolumeRow[];
  history: HistoryItem[];
  records: PersonalRecord[];
  exercises: Exercise[];
  templates: ProgramTemplate[];
  simulated: boolean;
  viewerName: string;
};
