import { isActivityId, isEffort } from "@/lib/activities";
import { json, refuseCrossSite, requireOwner } from "@/lib/auth";
import { isDay } from "@/lib/dates";
import { getSnapshot, saveSession } from "@/lib/store";
import type { Effort, LiftEntry } from "@/lib/types";

function numberOrNull(value: unknown): number | null {
  if (value == null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const auth = await requireOwner(request);
  if (auth instanceof Response) return auth;
  const body = (await request.json()) as {
    day?: string;
    activity?: string;
    effort?: string | null;
    miles?: unknown;
    paceSeconds?: unknown;
    lifts?: {
      exerciseId?: string;
      weight?: unknown;
      sets?: unknown;
      reps?: unknown;
      effort?: string | null;
    }[];
  };
  if (!body.day || !isDay(body.day)) return json({ error: "Pick a day." }, 400);
  if (!body.activity || !isActivityId(body.activity)) return json({ error: "Pick an activity." }, 400);
  const effort: Effort | null = body.effort && isEffort(body.effort) ? body.effort : null;
  const lifts: LiftEntry[] = (body.lifts ?? []).flatMap((lift) => {
    if (!lift.exerciseId) return [];
    return [
      {
        exerciseId: lift.exerciseId,
        exerciseName: "",
        weight: numberOrNull(lift.weight),
        sets: numberOrNull(lift.sets),
        reps: numberOrNull(lift.reps),
        effort: lift.effort && isEffort(lift.effort) ? lift.effort : null,
      },
    ];
  });
  try {
    await saveSession(auth.owner, {
      day: body.day,
      activity: body.activity,
      effort,
      miles: numberOrNull(body.miles),
      paceSeconds: numberOrNull(body.paceSeconds),
      lifts,
    });
    return json(await getSnapshot(auth.owner, auth.identity.name || "Lifter", auth.identity.simulated));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not save the session." }, 400);
  }
}
