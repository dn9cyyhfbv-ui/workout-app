import type { ProgramTemplate } from "./types";

function lift(
  exerciseId: string,
  sets: number,
  repMin: number,
  repMax: number,
  restSeconds: number,
  technique: "straight" | "drop" | "rest_pause" = "straight",
) {
  return { exerciseId, sets, repMin, repMax, restSeconds, technique };
}

export const TEMPLATES: ProgramTemplate[] = [
  {
    id: "ppl",
    name: "Push / Pull / Legs",
    split: "5 days",
    daysPerWeek: 5,
    level: "Intermediate",
    summary:
      "A classic physique split with a second upper day. Compounds first, then isolation work with a drop set or rest-pause finisher where it belongs.",
    days: [
      {
        name: "Push",
        exercises: [
          lift("bb-bench", 3, 6, 8, 180),
          lift("db-incline", 3, 8, 10, 150),
          lift("db-shoulder-press", 3, 8, 10, 120),
          lift("lateral-raise", 3, 12, 15, 75, "drop"),
          lift("rope-pushdown", 3, 10, 12, 75),
          lift("overhead-extension", 2, 10, 12, 90, "rest_pause"),
        ],
      },
      {
        name: "Pull",
        exercises: [
          lift("pull-up", 3, 6, 8, 150),
          lift("chest-row", 3, 8, 10, 120),
          lift("lat-pulldown", 3, 10, 12, 120),
          lift("face-pull", 3, 12, 15, 75),
          lift("incline-db-curl", 3, 8, 10, 90),
          lift("hammer-curl", 2, 10, 12, 75, "drop"),
        ],
      },
      {
        name: "Legs",
        exercises: [
          lift("back-squat", 3, 6, 8, 210),
          lift("rdl", 3, 8, 10, 180),
          lift("leg-press", 3, 10, 12, 150),
          lift("lying-leg-curl", 3, 10, 12, 90),
          lift("standing-calf", 3, 8, 12, 75),
          lift("cable-crunch", 3, 10, 15, 60),
        ],
      },
      {
        name: "Upper",
        exercises: [
          lift("smith-incline", 3, 8, 10, 150),
          lift("seated-cable-row", 3, 8, 10, 120),
          lift("cable-fly", 2, 12, 15, 90, "drop"),
          lift("cable-lateral", 3, 12, 15, 75),
          lift("reverse-pec-deck", 3, 12, 15, 75),
          lift("cable-curl", 2, 10, 12, 75),
          lift("close-grip-bench", 2, 8, 10, 150),
        ],
      },
      {
        name: "Lower",
        exercises: [
          lift("hack-squat", 3, 8, 10, 180),
          lift("hip-thrust", 3, 8, 10, 150),
          lift("bulgarian-split", 2, 8, 10, 120),
          lift("seated-leg-curl", 3, 10, 12, 90),
          lift("leg-extension", 2, 12, 15, 90, "rest_pause"),
          lift("seated-calf", 3, 10, 15, 75),
        ],
      },
    ],
  },
  {
    id: "upper-lower",
    name: "Upper / Lower",
    split: "4 days",
    daysPerWeek: 4,
    level: "All levels",
    summary:
      "Four sessions that hit every muscle twice a week. Easy to recover from, and a clean place to run a first mesocycle.",
    days: [
      {
        name: "Upper A",
        exercises: [
          lift("bb-bench", 3, 6, 8, 180),
          lift("chest-row", 3, 8, 10, 120),
          lift("db-shoulder-press", 3, 8, 10, 120),
          lift("lat-pulldown", 3, 10, 12, 120),
          lift("lateral-raise", 3, 12, 15, 75),
          lift("bb-curl", 2, 8, 10, 90),
          lift("rope-pushdown", 2, 10, 12, 75),
        ],
      },
      {
        name: "Lower A",
        exercises: [
          lift("back-squat", 3, 6, 8, 210),
          lift("rdl", 3, 8, 10, 180),
          lift("leg-press", 3, 10, 12, 150),
          lift("lying-leg-curl", 3, 10, 12, 90),
          lift("standing-calf", 3, 8, 12, 75),
          lift("hanging-leg-raise", 3, 8, 12, 75),
        ],
      },
      {
        name: "Upper B",
        exercises: [
          lift("db-incline", 3, 8, 10, 150),
          lift("pull-up", 3, 6, 8, 150),
          lift("seated-cable-row", 3, 8, 10, 120),
          lift("ohp", 3, 6, 8, 180),
          lift("cable-fly", 2, 12, 15, 90, "drop"),
          lift("face-pull", 3, 12, 15, 75),
          lift("overhead-extension", 2, 10, 12, 90),
          lift("hammer-curl", 2, 10, 12, 75),
        ],
      },
      {
        name: "Lower B",
        exercises: [
          lift("deadlift", 3, 5, 6, 210),
          lift("hack-squat", 3, 8, 10, 180),
          lift("hip-thrust", 3, 8, 10, 150),
          lift("walking-lunge", 2, 8, 10, 120),
          lift("seated-leg-curl", 3, 10, 12, 90),
          lift("seated-calf", 3, 10, 15, 75),
        ],
      },
    ],
  },
  {
    id: "full-body",
    name: "Full Body",
    split: "3 days",
    daysPerWeek: 3,
    level: "Beginner to intermediate",
    summary:
      "Three full-body days with enough frequency to grow and enough rest to recover. A strong default if the week is crowded.",
    days: [
      {
        name: "Full Body A",
        exercises: [
          lift("back-squat", 3, 6, 8, 210),
          lift("bb-bench", 3, 6, 8, 180),
          lift("chest-row", 3, 8, 10, 120),
          lift("rdl", 2, 8, 10, 180),
          lift("lateral-raise", 2, 12, 15, 75),
          lift("cable-crunch", 2, 10, 15, 60),
        ],
      },
      {
        name: "Full Body B",
        exercises: [
          lift("deadlift", 3, 5, 6, 210),
          lift("db-incline", 3, 8, 10, 150),
          lift("lat-pulldown", 3, 10, 12, 120),
          lift("leg-press", 2, 10, 12, 150),
          lift("db-shoulder-press", 2, 8, 10, 120),
          lift("bb-curl", 2, 8, 10, 90),
          lift("rope-pushdown", 2, 10, 12, 75),
        ],
      },
      {
        name: "Full Body C",
        exercises: [
          lift("hack-squat", 3, 8, 10, 180),
          lift("ohp", 3, 6, 8, 180),
          lift("pull-up", 3, 6, 8, 150),
          lift("hip-thrust", 2, 8, 10, 150),
          lift("cable-fly", 2, 12, 15, 90),
          lift("face-pull", 2, 12, 15, 75),
          lift("standing-calf", 2, 8, 12, 75),
        ],
      },
    ],
  },
  {
    id: "classic",
    name: "Classic physique",
    split: "5 days",
    daysPerWeek: 5,
    level: "Intermediate",
    summary:
      "Chest with back, then shoulders and arms, then legs, then two more upper sessions. Built for shape: side delts, lats, and arms get dedicated work.",
    days: [
      {
        name: "Chest & Back",
        exercises: [
          lift("bb-bench", 3, 6, 8, 180),
          lift("pull-up", 3, 6, 8, 150),
          lift("db-incline", 3, 8, 10, 150),
          lift("chest-row", 3, 8, 10, 120),
          lift("cable-fly", 2, 12, 15, 90, "drop"),
          lift("straight-arm-pulldown", 2, 12, 15, 90),
        ],
      },
      {
        name: "Shoulders & Arms",
        exercises: [
          lift("db-shoulder-press", 3, 8, 10, 120),
          lift("lateral-raise", 4, 12, 15, 75, "drop"),
          lift("reverse-pec-deck", 3, 12, 15, 75),
          lift("incline-db-curl", 3, 8, 10, 90),
          lift("overhead-extension", 3, 10, 12, 90),
          lift("hammer-curl", 2, 10, 12, 75),
          lift("rope-pushdown", 2, 10, 12, 75, "rest_pause"),
        ],
      },
      {
        name: "Legs",
        exercises: [
          lift("back-squat", 3, 6, 8, 210),
          lift("rdl", 3, 8, 10, 180),
          lift("leg-press", 3, 10, 12, 150),
          lift("lying-leg-curl", 3, 10, 12, 90),
          lift("walking-lunge", 2, 8, 10, 120),
          lift("standing-calf", 4, 8, 12, 75),
        ],
      },
      {
        name: "Push",
        exercises: [
          lift("smith-incline", 3, 8, 10, 150),
          lift("machine-chest", 3, 10, 12, 120),
          lift("ohp", 3, 6, 8, 180),
          lift("cable-lateral", 3, 12, 15, 75),
          lift("close-grip-bench", 3, 8, 10, 150),
          lift("cable-crunch", 3, 10, 15, 60),
        ],
      },
      {
        name: "Pull",
        exercises: [
          lift("bb-row", 3, 6, 8, 150),
          lift("lat-pulldown", 3, 10, 12, 120),
          lift("seated-cable-row", 3, 8, 10, 120),
          lift("face-pull", 3, 12, 15, 75),
          lift("cable-curl", 3, 10, 12, 75, "drop"),
          lift("shrug", 3, 10, 12, 75),
          lift("farmer-carry", 2, 1, 1, 90),
        ],
      },
    ],
  },
  {
    id: "powerbuilding",
    name: "Powerbuilding",
    split: "4 days",
    daysPerWeek: 4,
    level: "Intermediate",
    summary:
      "Heavy squat, bench, and deadlift work up front, then hypertrophy accessories. Strength stays on the bar while the mesocycle still chases size.",
    days: [
      {
        name: "Squat",
        exercises: [
          lift("back-squat", 4, 4, 6, 210),
          lift("rdl", 3, 6, 8, 180),
          lift("leg-press", 3, 8, 10, 150),
          lift("lying-leg-curl", 3, 8, 10, 90),
          lift("standing-calf", 3, 8, 12, 75),
        ],
      },
      {
        name: "Bench",
        exercises: [
          lift("bb-bench", 4, 4, 6, 180),
          lift("db-incline", 3, 8, 10, 150),
          lift("chest-row", 3, 6, 8, 120),
          lift("lateral-raise", 3, 12, 15, 75),
          lift("rope-pushdown", 3, 8, 10, 75),
        ],
      },
      {
        name: "Deadlift",
        exercises: [
          lift("deadlift", 4, 3, 5, 210),
          lift("pull-up", 3, 6, 8, 150),
          lift("bb-row", 3, 6, 8, 150),
          lift("face-pull", 3, 12, 15, 75),
          lift("bb-curl", 3, 8, 10, 90),
          lift("hanging-leg-raise", 3, 8, 12, 75),
        ],
      },
      {
        name: "Hypertrophy",
        exercises: [
          lift("hack-squat", 3, 8, 10, 180),
          lift("smith-incline", 3, 8, 10, 150),
          lift("lat-pulldown", 3, 10, 12, 120),
          lift("db-shoulder-press", 3, 8, 10, 120),
          lift("hip-thrust", 3, 8, 10, 150),
          lift("cable-curl", 2, 10, 12, 75, "drop"),
          lift("overhead-extension", 2, 10, 12, 90, "rest_pause"),
        ],
      },
    ],
  },
  {
    id: "arms-delts",
    name: "Arms & delts focus",
    split: "4 days",
    daysPerWeek: 4,
    level: "Intermediate",
    summary:
      "A specialization block: shoulders and arms get extra weekly sets while chest, back, and legs stay at maintenance-to-growth volume.",
    days: [
      {
        name: "Push + Delts",
        exercises: [
          lift("bb-bench", 2, 6, 8, 180),
          lift("db-shoulder-press", 3, 8, 10, 120),
          lift("lateral-raise", 4, 12, 15, 75, "drop"),
          lift("cable-lateral", 3, 12, 15, 75),
          lift("rope-pushdown", 3, 10, 12, 75),
          lift("overhead-extension", 3, 10, 12, 90, "rest_pause"),
        ],
      },
      {
        name: "Pull + Arms",
        exercises: [
          lift("lat-pulldown", 3, 8, 10, 120),
          lift("chest-row", 2, 8, 10, 120),
          lift("face-pull", 3, 12, 15, 75),
          lift("incline-db-curl", 3, 8, 10, 90),
          lift("cable-curl", 3, 10, 12, 75, "drop"),
          lift("hammer-curl", 3, 10, 12, 75),
        ],
      },
      {
        name: "Legs",
        exercises: [
          lift("back-squat", 3, 6, 8, 210),
          lift("rdl", 3, 8, 10, 180),
          lift("leg-extension", 2, 12, 15, 90),
          lift("seated-leg-curl", 2, 10, 12, 90),
          lift("standing-calf", 3, 8, 12, 75),
        ],
      },
      {
        name: "Shoulders & Arms",
        exercises: [
          lift("ohp", 3, 6, 8, 180),
          lift("reverse-pec-deck", 3, 12, 15, 75),
          lift("db-incline", 2, 8, 10, 150),
          lift("bb-curl", 3, 8, 10, 90),
          lift("close-grip-bench", 3, 8, 10, 150),
          lift("lateral-raise", 3, 15, 20, 75, "drop"),
          lift("wrist-curl", 2, 12, 15, 60),
        ],
      },
    ],
  },
];

export const TEMPLATE_BY_ID = new Map(TEMPLATES.map((template) => [template.id, template]));
