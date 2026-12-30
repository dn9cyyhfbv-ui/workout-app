import { sql } from "./db";
import { EXERCISE_BY_ID, EXERCISES } from "./exercises";
import { newId } from "./ids";
import { isMuscleId, landmarksFor, MUSCLE_LABEL, MUSCLES } from "./muscles";
import { TEMPLATE_BY_ID, TEMPLATES } from "./programs";
import {
  clampSets,
  distributeSets,
  epley,
  nextPrescription,
  startingWeeklySets,
  targetRir,
  volumeDelta,
  weekLabel,
} from "./progression";
import type {
  AppSnapshot,
  Equipment,
  Exercise,
  Experience,
  HistoryItem,
  LoggedSet,
  Mesocycle,
  MesoProgram,
  MuscleFeedback,
  MuscleId,
  PersonalRecord,
  Profile,
  ProgramDay,
  SessionExercise,
  Technique,
  Units,
  VolumeRow,
  WorkoutSession,
} from "./types";

type ProfileRow = {
  owner: string;
  units: Units;
  experience: Experience;
  display_name: string;
};

type MesoRow = {
  id: string;
  name: string;
  template_id: string;
  weeks: number;
  current_week: number;
  status: "active" | "completed";
  experience: Experience;
  priority_muscles: MuscleId[] | string;
  program: MesoProgram | string;
  started_at: string | Date;
};

type SessionRow = {
  id: string;
  meso_id: string | null;
  week: number;
  day_index: number;
  day_name: string;
  status: "in_progress" | "completed";
  is_deload: boolean;
  target_rir: number;
  started_at: string | Date;
  completed_at: string | Date | null;
  notes: string;
};

type SessionExerciseRow = {
  id: string;
  session_id: string;
  exercise_id: string;
  sort_order: number;
  muscle: MuscleId;
  technique: Technique;
  rest_seconds: number;
  target_sets: number;
  rep_min: number;
  rep_max: number;
  suggested_weight: number | null;
  notes: string;
};

type SetRow = {
  id: string;
  session_exercise_id: string;
  set_index: number;
  weight: number | null;
  reps: number | null;
  rir: number | null;
  completed: boolean;
  is_warmup: boolean;
  drop_weight: number | null;
  drop_reps: number | null;
  rest_pause_reps: number | null;
};

type CustomRow = {
  id: string;
  name: string;
  muscle: MuscleId;
  equipment: Equipment;
  cues: string;
};

function asIso(value: string | Date | null): string | null {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function parseJson<T>(value: T | string): T {
  return typeof value === "string" ? (JSON.parse(value) as T) : value;
}

function mapProfile(row: ProfileRow): Profile {
  return {
    owner: row.owner,
    units: row.units,
    experience: row.experience,
    displayName: row.display_name,
  };
}

function mapMeso(row: MesoRow): Mesocycle {
  return {
    id: row.id,
    name: row.name,
    templateId: row.template_id,
    weeks: Number(row.weeks),
    currentWeek: Number(row.current_week),
    status: row.status,
    experience: row.experience,
    priorityMuscles: parseJson<MuscleId[]>(row.priority_muscles),
    program: parseJson<MesoProgram>(row.program),
    startedAt: asIso(row.started_at) ?? new Date().toISOString(),
  };
}

export async function ensureProfile(owner: string, displayName: string): Promise<Profile> {
  const existing = await sql<ProfileRow>("select * from profiles where owner = $1", [owner]);
  if (existing[0]) return mapProfile(existing[0]);
  await sql(
    "insert into profiles (owner, display_name) values ($1, $2) on conflict (owner) do nothing",
    [owner, displayName],
  );
  const created = await sql<ProfileRow>("select * from profiles where owner = $1", [owner]);
  return mapProfile(created[0]);
}

export async function updateProfile(
  owner: string,
  patch: { units?: Units; experience?: Experience },
): Promise<Profile> {
  const current = await ensureProfile(owner, "");
  const units = patch.units ?? current.units;
  const experience = patch.experience ?? current.experience;
  await sql(
    "update profiles set units = $2, experience = $3, updated_at = now() where owner = $1",
    [owner, units, experience],
  );
  return { ...current, units, experience };
}

async function customExercises(owner: string): Promise<Exercise[]> {
  const rows = await sql<CustomRow>(
    "select id, name, muscle, equipment, cues from custom_exercises where owner = $1 order by created_at desc",
    [owner],
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    muscle: row.muscle,
    equipment: row.equipment,
    cues: row.cues ? row.cues.split("\n").filter(Boolean) : ["Move with control and stop with the target RIR."],
    restSeconds: 90,
    custom: true,
  }));
}

export async function allExercises(owner: string): Promise<Exercise[]> {
  return [...(await customExercises(owner)), ...EXERCISES];
}

async function exerciseLookup(owner: string): Promise<Map<string, Exercise>> {
  const map = new Map(EXERCISE_BY_ID);
  for (const exercise of await customExercises(owner)) map.set(exercise.id, exercise);
  return map;
}

async function activeMeso(owner: string): Promise<Mesocycle | null> {
  const rows = await sql<MesoRow>(
    "select * from mesocycles where owner = $1 and status = 'active' order by started_at desc limit 1",
    [owner],
  );
  return rows[0] ? mapMeso(rows[0]) : null;
}

function frequencyByMuscle(program: MesoProgram, lookup: Map<string, Exercise>): Map<MuscleId, number> {
  const freq = new Map<MuscleId, number>();
  for (const day of program.days) {
    const seen = new Set<MuscleId>();
    for (const item of day.exercises) {
      const muscle = lookup.get(item.exerciseId)?.muscle;
      if (muscle) seen.add(muscle);
    }
    for (const muscle of seen) freq.set(muscle, (freq.get(muscle) ?? 0) + 1);
  }
  return freq;
}

async function weeklyVolume(owner: string, meso: Mesocycle): Promise<Map<MuscleId, number>> {
  const rows = await sql<{ muscle: MuscleId; weekly_sets: number }>(
    "select muscle, weekly_sets from muscle_volume where owner = $1 and meso_id = $2",
    [owner, meso.id],
  );
  return new Map(rows.map((row) => [row.muscle, Number(row.weekly_sets)]));
}

async function completedDaysThisWeek(owner: string, meso: Mesocycle): Promise<Set<number>> {
  const rows = await sql<{ day_index: number }>(
    "select day_index from sessions where owner = $1 and meso_id = $2 and week = $3 and status = 'completed'",
    [owner, meso.id, meso.currentWeek],
  );
  return new Set(rows.map((row) => Number(row.day_index)));
}

async function inProgressSession(owner: string): Promise<SessionRow | null> {
  const rows = await sql<SessionRow>(
    "select * from sessions where owner = $1 and status = 'in_progress' order by started_at desc limit 1",
    [owner],
  );
  return rows[0] ?? null;
}

async function lastPerformance(
  owner: string,
  exerciseId: string,
): Promise<{ weight: number; reps: number; rir: number | null } | null> {
  const rows = await sql<{ weight: number; reps: number; rir: number | null }>(
    `select ls.weight, ls.reps, ls.rir
     from logged_sets ls
     join session_exercises se on se.id = ls.session_exercise_id
     join sessions s on s.id = se.session_id
     where s.owner = $1 and se.exercise_id = $2 and ls.completed = true and ls.is_warmup = false
       and ls.weight is not null and ls.reps is not null
     order by s.started_at desc, ls.set_index desc
     limit 1`,
    [owner, exerciseId],
  );
  return rows[0] ?? null;
}

async function loadSession(owner: string, sessionId: string): Promise<WorkoutSession | null> {
  const sessions = await sql<SessionRow>("select * from sessions where id = $1 and owner = $2", [
    sessionId,
    owner,
  ]);
  const session = sessions[0];
  if (!session) return null;
  const lookup = await exerciseLookup(owner);
  const exercises = await sql<SessionExerciseRow>(
    "select * from session_exercises where session_id = $1 order by sort_order",
    [sessionId],
  );
  const sets = await sql<SetRow>(
    `select ls.*
     from logged_sets ls
     join session_exercises se on se.id = ls.session_exercise_id
     where se.session_id = $1
     order by ls.set_index`,
    [sessionId],
  );
  const mapped: SessionExercise[] = [];
  for (const row of exercises) {
    const meta = lookup.get(row.exercise_id);
    mapped.push({
      id: row.id,
      exerciseId: row.exercise_id,
      name: meta?.name ?? "Exercise",
      muscle: row.muscle,
      equipment: meta?.equipment ?? "machine",
      cues: meta?.cues ?? [],
      technique: row.technique,
      restSeconds: Number(row.rest_seconds),
      targetSets: Number(row.target_sets),
      repMin: Number(row.rep_min),
      repMax: Number(row.rep_max),
      suggestedWeight: row.suggested_weight == null ? null : Number(row.suggested_weight),
      previous: await lastPerformance(owner, row.exercise_id),
      sets: sets
        .filter((set) => set.session_exercise_id === row.id)
        .map(
          (set): LoggedSet => ({
            id: set.id,
            setIndex: Number(set.set_index),
            weight: set.weight == null ? null : Number(set.weight),
            reps: set.reps == null ? null : Number(set.reps),
            rir: set.rir == null ? null : Number(set.rir),
            completed: Boolean(set.completed),
            isWarmup: Boolean(set.is_warmup),
            dropWeight: set.drop_weight == null ? null : Number(set.drop_weight),
            dropReps: set.drop_reps == null ? null : Number(set.drop_reps),
            restPauseReps: set.rest_pause_reps == null ? null : Number(set.rest_pause_reps),
          }),
        ),
    });
  }
  return {
    id: session.id,
    mesoId: session.meso_id,
    week: Number(session.week),
    dayIndex: Number(session.day_index),
    dayName: session.day_name,
    status: session.status,
    isDeload: Boolean(session.is_deload),
    targetRir: Number(session.target_rir),
    startedAt: asIso(session.started_at) ?? new Date().toISOString(),
    completedAt: asIso(session.completed_at),
    notes: session.notes,
    exercises: mapped,
  };
}

async function historyFor(owner: string): Promise<HistoryItem[]> {
  const rows = await sql<{
    id: string;
    day_name: string;
    week: number;
    started_at: string | Date;
    completed_at: string | Date | null;
    is_deload: boolean;
    set_count: string | number;
    volume: string | number | null;
  }>(
    `select s.id, s.day_name, s.week, s.started_at, s.completed_at, s.is_deload,
            count(ls.id) filter (where ls.completed and not ls.is_warmup) as set_count,
            coalesce(sum(ls.weight * ls.reps) filter (where ls.completed and not ls.is_warmup), 0) as volume
     from sessions s
     left join session_exercises se on se.session_id = s.id
     left join logged_sets ls on ls.session_exercise_id = se.id
     where s.owner = $1 and s.status = 'completed'
     group by s.id
     order by s.started_at desc
     limit 40`,
    [owner],
  );
  return rows.map((row) => ({
    id: row.id,
    dayName: row.day_name,
    week: Number(row.week),
    startedAt: asIso(row.started_at) ?? "",
    completedAt: asIso(row.completed_at),
    setCount: Number(row.set_count),
    volume: Number(row.volume ?? 0),
    isDeload: Boolean(row.is_deload),
  }));
}

async function recordsFor(owner: string, lookup: Map<string, Exercise>): Promise<PersonalRecord[]> {
  const rows = await sql<{
    exercise_id: string;
    weight: number;
    reps: number;
    started_at: string | Date;
  }>(
    `select se.exercise_id, ls.weight, ls.reps, s.started_at
     from logged_sets ls
     join session_exercises se on se.id = ls.session_exercise_id
     join sessions s on s.id = se.session_id
     where s.owner = $1 and ls.completed = true and ls.is_warmup = false
       and ls.weight is not null and ls.reps is not null and ls.weight > 0 and ls.reps > 0`,
    [owner],
  );
  const best = new Map<string, PersonalRecord>();
  for (const row of rows) {
    const e1rm = epley(Number(row.weight), Number(row.reps));
    const current = best.get(row.exercise_id);
    if (!current || e1rm > current.e1rm) {
      best.set(row.exercise_id, {
        exerciseId: row.exercise_id,
        name: lookup.get(row.exercise_id)?.name ?? row.exercise_id,
        weight: Number(row.weight),
        reps: Number(row.reps),
        e1rm,
        achievedAt: asIso(row.started_at) ?? "",
      });
    }
  }
  return [...best.values()].sort((a, b) => b.e1rm - a.e1rm).slice(0, 12);
}

function volumeRows(
  meso: Mesocycle | null,
  volume: Map<MuscleId, number>,
  experience: Experience,
): VolumeRow[] {
  if (!meso) return [];
  return MUSCLES.filter((muscle) => (volume.get(muscle.id) ?? 0) > 0).map((muscle) => ({
    muscle: muscle.id,
    label: muscle.label,
    weeklySets: volume.get(muscle.id) ?? 0,
    landmarks: landmarksFor(muscle.id, experience),
    priority: meso.priorityMuscles.includes(muscle.id),
  }));
}

export async function getSnapshot(
  owner: string,
  viewerName: string,
  simulated: boolean,
): Promise<AppSnapshot> {
  const profile = await ensureProfile(owner, viewerName);
  const meso = await activeMeso(owner);
  const lookup = await exerciseLookup(owner);
  const open = await inProgressSession(owner);
  const activeSession = open ? await loadSession(owner, open.id) : null;
  let nextDay: AppSnapshot["nextDay"] = null;
  let volume = new Map<MuscleId, number>();
  if (meso) {
    volume = await weeklyVolume(owner, meso);
    const done = await completedDaysThisWeek(owner, meso);
    const index = meso.program.days.findIndex((_, dayIndex) => !done.has(dayIndex));
    if (index >= 0) {
      const day = meso.program.days[index];
      nextDay = { dayIndex: index, name: day.name, exerciseCount: day.exercises.length };
    }
  }
  return {
    profile,
    meso,
    activeSession,
    nextDay,
    weekPlan: meso
      ? Array.from({ length: meso.weeks }, (_, i) => {
          const week = i + 1;
          return {
            week,
            rir: targetRir(week, meso.weeks),
            isDeload: week === meso.weeks,
            label: weekLabel(week, meso.weeks),
          };
        })
      : [],
    volume: volumeRows(meso, volume, profile.experience),
    history: await historyFor(owner),
    records: await recordsFor(owner, lookup),
    exercises: await allExercises(owner),
    templates: TEMPLATES,
    simulated,
    viewerName,
  };
}

export async function startMesocycle(
  owner: string,
  input: {
    templateId: string;
    weeks: number;
    experience: Experience;
    priorityMuscles: MuscleId[];
  },
): Promise<Mesocycle> {
  const template = TEMPLATE_BY_ID.get(input.templateId);
  if (!template) throw new Error("Unknown program");
  const weeks = [4, 5, 6].includes(input.weeks) ? input.weeks : 5;
  const lookup = await exerciseLookup(owner);
  const program: MesoProgram = { days: template.days };
  await sql("update mesocycles set status = 'completed', completed_at = now() where owner = $1 and status = 'active'", [
    owner,
  ]);
  await sql("update sessions set status = 'completed', completed_at = now() where owner = $1 and status = 'in_progress'", [
    owner,
  ]);
  const id = newId();
  await sql(
    `insert into mesocycles (id, owner, name, template_id, weeks, current_week, status, experience, priority_muscles, program)
     values ($1, $2, $3, $4, $5, 1, 'active', $6, $7::jsonb, $8::jsonb)`,
    [
      id,
      owner,
      template.name,
      template.id,
      weeks,
      input.experience,
      JSON.stringify(input.priorityMuscles),
      JSON.stringify(program),
    ],
  );
  const freq = frequencyByMuscle(program, lookup);
  for (const muscle of MUSCLES) {
    const frequency = freq.get(muscle.id) ?? 0;
    if (frequency === 0) continue;
    const sets = startingWeeklySets(
      muscle.id,
      input.experience,
      input.priorityMuscles.includes(muscle.id),
      frequency,
    );
    await sql(
      "insert into muscle_volume (owner, meso_id, muscle, weekly_sets) values ($1, $2, $3, $4)",
      [owner, id, muscle.id, sets],
    );
  }
  await updateProfile(owner, { experience: input.experience });
  const created = await activeMeso(owner);
  if (!created) throw new Error("Could not start mesocycle");
  return created;
}

function prescribeDay(
  day: ProgramDay,
  lookup: Map<string, Exercise>,
  volume: Map<MuscleId, number>,
  deload: boolean,
  experience: Experience,
): { exerciseId: string; sets: number; muscle: MuscleId; item: ProgramDay["exercises"][number] }[] {
  const byMuscle = new Map<MuscleId, ProgramDay["exercises"]>();
  for (const item of day.exercises) {
    const muscle = lookup.get(item.exerciseId)?.muscle;
    if (!muscle) continue;
    const list = byMuscle.get(muscle) ?? [];
    list.push(item);
    byMuscle.set(muscle, list);
  }
  const result: { exerciseId: string; sets: number; muscle: MuscleId; item: ProgramDay["exercises"][number] }[] = [];
  for (const item of day.exercises) {
    const muscle = lookup.get(item.exerciseId)?.muscle;
    if (!muscle) continue;
    if (deload && (muscle === "traps" || muscle === "forearms")) continue;
    const siblings = byMuscle.get(muscle) ?? [item];
    const weekly = clampSets(volume.get(muscle) ?? siblings.length * 2, muscle, experience, deload);
    const dayShare = Math.max(1, Math.round(weekly / Math.max(1, siblings.length > 0 ? 2 : 1)));
    const distributed = distributeSets(Math.max(siblings.length, Math.min(weekly, dayShare * siblings.length)), siblings.length);
    const index = siblings.findIndex((entry) => entry.exerciseId === item.exerciseId);
    const sets = deload ? Math.max(1, Math.round((distributed[index] ?? item.sets) * 0.7)) : distributed[index] ?? item.sets;
    result.push({ exerciseId: item.exerciseId, sets, muscle, item });
  }
  return result;
}

async function insertSessionExercises(
  owner: string,
  sessionId: string,
  prescribed: { exerciseId: string; sets: number; muscle: MuscleId; item: ProgramDay["exercises"][number] }[],
  lookup: Map<string, Exercise>,
  profile: Profile,
  targetRirValue: number,
  deload: boolean,
) {
  let order = 0;
  for (const entry of prescribed) {
    const meta = lookup.get(entry.exerciseId);
    const previous = await lastPerformance(owner, entry.exerciseId);
    const next = nextPrescription({
      lastWeight: previous?.weight ?? null,
      lastReps: previous?.reps ?? null,
      lastRir: previous?.rir ?? null,
      targetReps: entry.item.repMin,
      targetRir: targetRirValue,
      equipment: meta?.equipment ?? "machine",
      units: profile.units,
      deload,
    });
    const exerciseRowId = newId();
    await sql(
      `insert into session_exercises
        (id, session_id, exercise_id, sort_order, muscle, technique, rest_seconds, target_sets, rep_min, rep_max, suggested_weight, notes)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        exerciseRowId,
        sessionId,
        entry.exerciseId,
        order,
        entry.muscle,
        entry.item.technique,
        entry.item.restSeconds,
        entry.sets,
        next.reps,
        Math.max(entry.item.repMax, next.reps),
        next.weight,
        next.note,
      ],
    );
    for (let setIndex = 0; setIndex < entry.sets; setIndex += 1) {
      await sql(
        `insert into logged_sets (id, session_exercise_id, set_index, weight, reps, rir, completed, is_warmup)
         values ($1, $2, $3, $4, $5, $6, false, false)`,
        [newId(), exerciseRowId, setIndex, next.weight, next.reps, targetRirValue],
      );
    }
    order += 1;
  }
}

export async function startProgramSession(owner: string): Promise<WorkoutSession> {
  const open = await inProgressSession(owner);
  if (open) {
    const existing = await loadSession(owner, open.id);
    if (existing) return existing;
  }
  const meso = await activeMeso(owner);
  if (!meso) throw new Error("Start a mesocycle first");
  const done = await completedDaysThisWeek(owner, meso);
  const dayIndex = meso.program.days.findIndex((_, index) => !done.has(index));
  if (dayIndex < 0) throw new Error("This week is already complete");
  const profile = await ensureProfile(owner, "");
  const lookup = await exerciseLookup(owner);
  const volume = await weeklyVolume(owner, meso);
  const deload = meso.currentWeek >= meso.weeks;
  const rir = targetRir(meso.currentWeek, meso.weeks);
  const day = meso.program.days[dayIndex];
  const sessionId = newId();
  await sql(
    `insert into sessions (id, owner, meso_id, week, day_index, day_name, status, is_deload, target_rir)
     values ($1, $2, $3, $4, $5, $6, 'in_progress', $7, $8)`,
    [sessionId, owner, meso.id, meso.currentWeek, dayIndex, day.name, deload, rir],
  );
  const prescribed = prescribeDay(day, lookup, volume, deload, profile.experience);
  await insertSessionExercises(owner, sessionId, prescribed, lookup, profile, rir, deload);
  const session = await loadSession(owner, sessionId);
  if (!session) throw new Error("Could not start session");
  return session;
}

export async function startQuickSession(owner: string, exerciseIds: string[]): Promise<WorkoutSession> {
  const open = await inProgressSession(owner);
  if (open) throw new Error("Finish the open workout first");
  if (exerciseIds.length === 0) throw new Error("Pick at least one exercise");
  const profile = await ensureProfile(owner, "");
  const lookup = await exerciseLookup(owner);
  const sessionId = newId();
  await sql(
    `insert into sessions (id, owner, meso_id, week, day_index, day_name, status, is_deload, target_rir)
     values ($1, $2, null, 0, 0, 'Open session', 'in_progress', false, 2)`,
    [sessionId, owner],
  );
  const prescribed = exerciseIds.flatMap((exerciseId) => {
    const meta = lookup.get(exerciseId);
    if (!meta) return [];
    return [
      {
        exerciseId,
        sets: 3,
        muscle: meta.muscle,
        item: {
          exerciseId,
          sets: 3,
          repMin: 8,
          repMax: 12,
          restSeconds: meta.restSeconds,
          technique: "straight" as const,
        },
      },
    ];
  });
  await insertSessionExercises(owner, sessionId, prescribed, lookup, profile, 2, false);
  const session = await loadSession(owner, sessionId);
  if (!session) throw new Error("Could not start session");
  return session;
}

export async function getSession(owner: string, sessionId: string): Promise<WorkoutSession | null> {
  return loadSession(owner, sessionId);
}

export async function updateSet(
  owner: string,
  setId: string,
  patch: {
    weight?: number | null;
    reps?: number | null;
    rir?: number | null;
    completed?: boolean;
    dropWeight?: number | null;
    dropReps?: number | null;
    restPauseReps?: number | null;
  },
): Promise<WorkoutSession> {
  const rows = await sql<{ session_id: string }>(
    `select s.id as session_id
     from logged_sets ls
     join session_exercises se on se.id = ls.session_exercise_id
     join sessions s on s.id = se.session_id
     where ls.id = $1 and s.owner = $2`,
    [setId, owner],
  );
  if (!rows[0]) throw new Error("Set not found");
  const current = await sql<SetRow>("select * from logged_sets where id = $1", [setId]);
  const set = current[0];
  await sql(
    `update logged_sets
     set weight = $2, reps = $3, rir = $4, completed = $5, drop_weight = $6, drop_reps = $7, rest_pause_reps = $8
     where id = $1`,
    [
      setId,
      patch.weight === undefined ? set.weight : patch.weight,
      patch.reps === undefined ? set.reps : patch.reps,
      patch.rir === undefined ? set.rir : patch.rir,
      patch.completed === undefined ? set.completed : patch.completed,
      patch.dropWeight === undefined ? set.drop_weight : patch.dropWeight,
      patch.dropReps === undefined ? set.drop_reps : patch.dropReps,
      patch.restPauseReps === undefined ? set.rest_pause_reps : patch.restPauseReps,
    ],
  );
  const session = await loadSession(owner, rows[0].session_id);
  if (!session) throw new Error("Session not found");
  return session;
}

export async function addSet(owner: string, sessionExerciseId: string): Promise<WorkoutSession> {
  const rows = await sql<{ session_id: string; target_sets: number }>(
    `select s.id as session_id, se.target_sets
     from session_exercises se
     join sessions s on s.id = se.session_id
     where se.id = $1 and s.owner = $2 and s.status = 'in_progress'`,
    [sessionExerciseId, owner],
  );
  if (!rows[0]) throw new Error("Exercise not found");
  const last = await sql<SetRow>(
    "select * from logged_sets where session_exercise_id = $1 order by set_index desc limit 1",
    [sessionExerciseId],
  );
  const nextIndex = (last[0]?.set_index ?? -1) + 1;
  await sql(
    `insert into logged_sets (id, session_exercise_id, set_index, weight, reps, rir, completed, is_warmup)
     values ($1, $2, $3, $4, $5, $6, false, false)`,
    [newId(), sessionExerciseId, nextIndex, last[0]?.weight ?? null, last[0]?.reps ?? null, last[0]?.rir ?? 2],
  );
  await sql("update session_exercises set target_sets = target_sets + 1 where id = $1", [sessionExerciseId]);
  const session = await loadSession(owner, rows[0].session_id);
  if (!session) throw new Error("Session not found");
  return session;
}

export async function removeSet(owner: string, setId: string): Promise<WorkoutSession> {
  const rows = await sql<{ session_id: string; session_exercise_id: string }>(
    `select s.id as session_id, se.id as session_exercise_id
     from logged_sets ls
     join session_exercises se on se.id = ls.session_exercise_id
     join sessions s on s.id = se.session_id
     where ls.id = $1 and s.owner = $2 and s.status = 'in_progress'`,
    [setId, owner],
  );
  if (!rows[0]) throw new Error("Set not found");
  await sql("delete from logged_sets where id = $1", [setId]);
  await sql("update session_exercises set target_sets = greatest(target_sets - 1, 1) where id = $1", [
    rows[0].session_exercise_id,
  ]);
  const session = await loadSession(owner, rows[0].session_id);
  if (!session) throw new Error("Session not found");
  return session;
}

export async function swapExercise(
  owner: string,
  sessionExerciseId: string,
  exerciseId: string,
): Promise<WorkoutSession> {
  const lookup = await exerciseLookup(owner);
  const meta = lookup.get(exerciseId);
  if (!meta) throw new Error("Unknown exercise");
  const rows = await sql<{ session_id: string }>(
    `select s.id as session_id
     from session_exercises se
     join sessions s on s.id = se.session_id
     where se.id = $1 and s.owner = $2 and s.status = 'in_progress'`,
    [sessionExerciseId, owner],
  );
  if (!rows[0]) throw new Error("Exercise not found");
  const previous = await lastPerformance(owner, exerciseId);
  await sql(
    "update session_exercises set exercise_id = $2, muscle = $3, suggested_weight = $4, notes = $5 where id = $1",
    [
      sessionExerciseId,
      exerciseId,
      meta.muscle,
      previous?.weight ?? null,
      previous ? "Loaded from your last time on this lift." : "New lift: pick a load that leaves the target RIR.",
    ],
  );
  await sql(
    "update logged_sets set weight = $2, reps = coalesce(reps, 8), completed = false where session_exercise_id = $1",
    [sessionExerciseId, previous?.weight ?? null],
  );
  const session = await loadSession(owner, rows[0].session_id);
  if (!session) throw new Error("Session not found");
  return session;
}

export async function finishSession(
  owner: string,
  sessionId: string,
  feedback: MuscleFeedback[],
  notes: string,
): Promise<AppSnapshot> {
  const session = await loadSession(owner, sessionId);
  if (!session) throw new Error("Session not found");
  if (session.status !== "in_progress") throw new Error("Session already finished");
  const completedSets = session.exercises.flatMap((exercise) =>
    exercise.sets.filter((set) => set.completed && !set.isWarmup && set.weight != null && set.reps != null),
  );
  if (completedSets.length === 0) throw new Error("Log at least one working set");

  await sql("update sessions set status = 'completed', completed_at = now(), notes = $3 where id = $1 and owner = $2", [
    sessionId,
    owner,
    notes.slice(0, 500),
  ]);

  for (const exercise of session.exercises) {
    const working = exercise.sets.filter((set) => set.completed && !set.isWarmup && set.weight != null && set.reps != null);
    const last = working[working.length - 1];
    if (!last || last.weight == null || last.reps == null) continue;
    await sql(
      `insert into exercise_progress (owner, exercise_id, last_weight, last_reps, last_rir, target_sets, updated_at)
       values ($1, $2, $3, $4, $5, $6, now())
       on conflict (owner, exercise_id) do update
       set last_weight = excluded.last_weight, last_reps = excluded.last_reps, last_rir = excluded.last_rir,
           target_sets = excluded.target_sets, updated_at = now()`,
      [owner, exercise.exerciseId, last.weight, last.reps, last.rir, working.length],
    );
  }

  if (session.mesoId) {
    const meso = await activeMeso(owner);
    const profile = await ensureProfile(owner, "");
    if (meso && meso.id === session.mesoId && !session.isDeload) {
      const volume = await weeklyVolume(owner, meso);
      for (const entry of feedback) {
        if (!isMuscleId(entry.muscle)) continue;
        await sql(
          `insert into muscle_feedback (id, session_id, owner, muscle, pump, soreness, workload, joint_pain)
           values ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [newId(), sessionId, owner, entry.muscle, entry.pump, entry.soreness, entry.workload, entry.jointPain],
        );
        const current = volume.get(entry.muscle) ?? 0;
        const next = clampSets(current + volumeDelta(entry), entry.muscle, profile.experience, false);
        await sql(
          `insert into muscle_volume (owner, meso_id, muscle, weekly_sets) values ($1, $2, $3, $4)
           on conflict (owner, meso_id, muscle) do update set weekly_sets = excluded.weekly_sets`,
          [owner, meso.id, entry.muscle, next],
        );
      }
    }
    if (meso && meso.id === session.mesoId) {
      const done = await completedDaysThisWeek(owner, meso);
      if (done.size >= meso.program.days.length) {
        if (meso.currentWeek >= meso.weeks) {
          await sql("update mesocycles set status = 'completed', completed_at = now() where id = $1 and owner = $2", [
            meso.id,
            owner,
          ]);
        } else {
          await sql("update mesocycles set current_week = current_week + 1 where id = $1 and owner = $2", [
            meso.id,
            owner,
          ]);
        }
      }
    }
  }

  return getSnapshot(owner, "", false);
}

export async function addCustomExercise(
  owner: string,
  input: { name: string; muscle: MuscleId; equipment: Equipment; cues: string },
): Promise<Exercise> {
  const name = input.name.trim().slice(0, 80);
  if (!name) throw new Error("Name is required");
  if (!isMuscleId(input.muscle)) throw new Error("Unknown muscle");
  const id = `custom-${newId()}`;
  await sql(
    "insert into custom_exercises (id, owner, name, muscle, equipment, cues) values ($1, $2, $3, $4, $5, $6)",
    [id, owner, name, input.muscle, input.equipment, input.cues.trim().slice(0, 500)],
  );
  return {
    id,
    name,
    muscle: input.muscle,
    equipment: input.equipment,
    cues: input.cues.trim() ? [input.cues.trim()] : ["Move with control and stop with the target RIR."],
    restSeconds: 90,
    custom: true,
  };
}

export async function exerciseHistory(owner: string, exerciseId: string) {
  const lookup = await exerciseLookup(owner);
  const exercise = lookup.get(exerciseId);
  if (!exercise) return null;
  const rows = await sql<{
    started_at: string | Date;
    weight: number;
    reps: number;
    rir: number | null;
    day_name: string;
  }>(
    `select s.started_at, ls.weight, ls.reps, ls.rir, s.day_name
     from logged_sets ls
     join session_exercises se on se.id = ls.session_exercise_id
     join sessions s on s.id = se.session_id
     where s.owner = $1 and se.exercise_id = $2 and s.status = 'completed'
       and ls.completed = true and ls.is_warmup = false and ls.weight is not null and ls.reps is not null
     order by s.started_at desc, ls.set_index asc
     limit 40`,
    [owner, exerciseId],
  );
  return {
    exercise,
    sets: rows.map((row) => ({
      at: asIso(row.started_at) ?? "",
      weight: Number(row.weight),
      reps: Number(row.reps),
      rir: row.rir == null ? null : Number(row.rir),
      dayName: row.day_name,
      e1rm: epley(Number(row.weight), Number(row.reps)),
    })),
  };
}

export { MUSCLE_LABEL };
