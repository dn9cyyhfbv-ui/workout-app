import { isActivityId, isEffort, isLiftDay } from "./activities";
import { sql } from "./db";
import { EXERCISES } from "./exercises";
import { newId } from "./ids";
import type {
  ActivityId,
  AppSnapshot,
  DayLog,
  DayStatus,
  Effort,
  Exercise,
  LiftEntry,
  PlanDay,
  PreviousLift,
  PreviousRun,
  Units,
} from "./types";

function asDay(value: string | Date): string {
  if (value instanceof Date) {
    const year = value.getUTCFullYear();
    const month = String(value.getUTCMonth() + 1).padStart(2, "0");
    const day = String(value.getUTCDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  return String(value).slice(0, 10);
}

function parseIds(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string");
  if (typeof value === "string") {
    try {
      return parseIds(JSON.parse(value));
    } catch {
      return [];
    }
  }
  return [];
}

async function customExercises(owner: string): Promise<Exercise[]> {
  const rows = await sql<{
    id: string;
    name: string;
    muscle: Exercise["muscle"];
    equipment: Exercise["equipment"];
    cues: string;
  }>("select id, name, muscle, equipment, cues from custom_exercises where owner = $1 order by created_at desc", [owner]);
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    muscle: row.muscle,
    equipment: row.equipment,
    cues: row.cues ? [row.cues] : [],
    restSeconds: 90,
    custom: true,
  }));
}

export async function allExercises(owner: string): Promise<Exercise[]> {
  return [...(await customExercises(owner)), ...EXERCISES];
}

async function exerciseLookup(owner: string): Promise<Map<string, Exercise>> {
  return new Map((await allExercises(owner)).map((exercise) => [exercise.id, exercise]));
}

export async function ensureProfile(owner: string, displayName: string): Promise<Units> {
  const existing = await sql<{ units: Units }>("select units from profiles where owner = $1", [owner]);
  if (existing[0]) return existing[0].units === "kg" ? "kg" : "lb";
  await sql("insert into profiles (owner, display_name) values ($1, $2)", [owner, displayName]);
  return "lb";
}

export async function getSnapshot(owner: string, viewerName: string, simulated: boolean): Promise<AppSnapshot> {
  const units = await ensureProfile(owner, viewerName);
  const exercises = await allExercises(owner);

  const splitRows = await sql<{ day_type: string; exercise_ids: unknown }>(
    "select day_type, exercise_ids from split_lifts where owner = $1",
    [owner],
  );
  const split: Record<string, string[]> = {};
  for (const row of splitRows) split[row.day_type] = parseIds(row.exercise_ids);

  const templateRows = await sql<{ weekday: number; activity: string | null }>(
    "select weekday, activity from week_template where owner = $1",
    [owner],
  );
  const weekTemplate: (ActivityId | null)[] = [null, null, null, null, null, null, null];
  for (const row of templateRows) {
    if (row.weekday >= 0 && row.weekday <= 6 && row.activity && isActivityId(row.activity)) {
      weekTemplate[row.weekday] = row.activity;
    }
  }

  const dayRows = await sql<{ day: string | Date; activity: string | null; status: string | null }>(
    "select day, activity, status from plan_days where owner = $1 order by day",
    [owner],
  );
  const days: PlanDay[] = dayRows.map((row) => ({
    day: asDay(row.day),
    activity: row.activity && isActivityId(row.activity) ? row.activity : null,
    status: row.status === "done" || row.status === "missed" ? row.status : null,
  }));

  const logRows = await sql<{
    id: string;
    day: string | Date;
    activity: string;
    effort: string | null;
    miles: number | null;
    pace_seconds: number | null;
  }>("select id, day, activity, effort, miles, pace_seconds from day_logs where owner = $1 order by day", [owner]);

  const liftRows = await sql<{
    log_id: string;
    exercise_id: string;
    exercise_name: string;
    weight: number | null;
    sets: number | null;
    reps: number | null;
    effort: string | null;
  }>(
    `select le.log_id, le.exercise_id, le.exercise_name, le.weight, le.sets, le.reps, le.effort
     from lift_entries le
     join day_logs dl on dl.id = le.log_id
     where dl.owner = $1
     order by le.sort_order`,
    [owner],
  );

  const logs: DayLog[] = logRows
    .filter((row) => isActivityId(row.activity))
    .map((row) => ({
      day: asDay(row.day),
      activity: row.activity as ActivityId,
      effort: row.effort && isEffort(row.effort) ? row.effort : null,
      miles: row.miles == null ? null : Number(row.miles),
      paceSeconds: row.pace_seconds == null ? null : Number(row.pace_seconds),
      lifts: liftRows
        .filter((lift) => lift.log_id === row.id)
        .map(
          (lift): LiftEntry => ({
            exerciseId: lift.exercise_id,
            exerciseName: lift.exercise_name,
            weight: lift.weight == null ? null : Number(lift.weight),
            sets: lift.sets == null ? null : Number(lift.sets),
            reps: lift.reps == null ? null : Number(lift.reps),
            effort: lift.effort && isEffort(lift.effort) ? lift.effort : null,
          }),
        ),
    }));

  const previousLifts: PreviousLift[] = [];
  const seenLift = new Set<string>();
  for (const log of [...logs].reverse()) {
    for (const lift of log.lifts) {
      if (seenLift.has(lift.exerciseId)) continue;
      seenLift.add(lift.exerciseId);
      previousLifts.push({
        exerciseId: lift.exerciseId,
        day: log.day,
        weight: lift.weight,
        sets: lift.sets,
        reps: lift.reps,
        effort: lift.effort,
      });
    }
  }

  const previousRuns: PreviousRun[] = [];
  for (const activity of ["short_run", "long_run"] as const) {
    const last = [...logs].reverse().find((log) => log.activity === activity);
    if (!last) continue;
    previousRuns.push({
      activity,
      day: last.day,
      miles: last.miles,
      paceSeconds: last.paceSeconds,
      effort: last.effort,
    });
  }

  return {
    units,
    exercises,
    split,
    weekTemplate,
    days,
    logs,
    previousLifts,
    previousRuns,
    simulated,
    viewerName,
  };
}

export async function savePlanDay(
  owner: string,
  input: { day: string; activity?: ActivityId | null; status?: DayStatus | null },
): Promise<void> {
  const current = await sql<{ activity: string | null; status: string | null }>(
    "select activity, status from plan_days where owner = $1 and day = $2",
    [owner, input.day],
  );
  const activity = input.activity === undefined ? (current[0]?.activity ?? null) : input.activity;
  const status = input.status === undefined ? (current[0]?.status ?? null) : input.status;
  await sql(
    `insert into plan_days (owner, day, activity, status)
     values ($1, $2, $3, $4)
     on conflict (owner, day) do update set activity = excluded.activity, status = excluded.status`,
    [owner, input.day, activity, status],
  );
}

export async function saveWeekTemplate(owner: string, weekday: number, activity: ActivityId | null): Promise<void> {
  await sql(
    `insert into week_template (owner, weekday, activity)
     values ($1, $2, $3)
     on conflict (owner, weekday) do update set activity = excluded.activity`,
    [owner, weekday, activity],
  );
}

export async function saveSplit(owner: string, dayType: ActivityId, exerciseIds: string[]): Promise<void> {
  if (!isLiftDay(dayType)) throw new Error("Pick a lifting day.");
  const lookup = await exerciseLookup(owner);
  const ids = exerciseIds.filter((id) => lookup.has(id)).slice(0, 16);
  await sql(
    `insert into split_lifts (owner, day_type, exercise_ids)
     values ($1, $2, $3::jsonb)
     on conflict (owner, day_type) do update set exercise_ids = excluded.exercise_ids`,
    [owner, dayType, JSON.stringify(ids)],
  );
}

export async function saveSession(
  owner: string,
  input: {
    day: string;
    activity: ActivityId;
    effort: Effort | null;
    miles: number | null;
    paceSeconds: number | null;
    lifts: LiftEntry[];
  },
): Promise<void> {
  const lookup = await exerciseLookup(owner);
  const existing = await sql<{ id: string }>("select id from day_logs where owner = $1 and day = $2", [owner, input.day]);
  const logId = existing[0]?.id ?? newId();
  if (existing[0]) {
    await sql(
      `update day_logs
       set activity = $3, effort = $4, miles = $5, pace_seconds = $6, updated_at = now()
       where id = $1 and owner = $2`,
      [logId, owner, input.activity, input.effort, input.miles, input.paceSeconds],
    );
    await sql("delete from lift_entries where log_id = $1", [logId]);
  } else {
    await sql(
      `insert into day_logs (id, owner, day, activity, effort, miles, pace_seconds)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [logId, owner, input.day, input.activity, input.effort, input.miles, input.paceSeconds],
    );
  }

  if (isLiftDay(input.activity)) {
    let order = 0;
    for (const lift of input.lifts) {
      const meta = lookup.get(lift.exerciseId);
      if (!meta) continue;
      if (lift.weight == null && lift.sets == null && lift.reps == null && lift.effort == null) continue;
      await sql(
        `insert into lift_entries (id, log_id, exercise_id, exercise_name, weight, sets, reps, effort, sort_order)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          newId(),
          logId,
          meta.id,
          meta.name,
          lift.weight,
          lift.sets,
          lift.reps,
          lift.effort,
          order,
        ],
      );
      order += 1;
    }
  }

  await savePlanDay(owner, { day: input.day, activity: input.activity, status: "done" });
}

export async function addCustomExercise(owner: string, name: string): Promise<Exercise> {
  const trimmed = name.trim().slice(0, 80);
  if (!trimmed) throw new Error("Name the lift.");
  const id = `custom-${newId()}`;
  await sql(
    "insert into custom_exercises (id, owner, name, muscle, equipment, cues) values ($1, $2, $3, 'chest', 'machine', '')",
    [id, owner, trimmed],
  );
  return {
    id,
    name: trimmed,
    muscle: "chest",
    equipment: "machine",
    cues: [],
    restSeconds: 90,
    custom: true,
  };
}
