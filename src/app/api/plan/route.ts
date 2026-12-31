import { isActivityId } from "@/lib/activities";
import { json, refuseCrossSite, requireOwner } from "@/lib/auth";
import { isDay } from "@/lib/dates";
import { getSnapshot, savePlanDay, saveWeekTemplate } from "@/lib/store";
import type { ActivityId, DayStatus } from "@/lib/types";

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const auth = await requireOwner(request);
  if (auth instanceof Response) return auth;
  const body = (await request.json()) as {
    day?: string;
    weekday?: number;
    activity?: string | null;
    status?: string | null;
  };
  const activity =
    body.activity == null || body.activity === ""
      ? null
      : isActivityId(body.activity)
        ? body.activity
        : undefined;
  if (activity === undefined) return json({ error: "Unknown activity." }, 400);

  try {
    if (body.weekday != null) {
      const weekday = Number(body.weekday);
      if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
        return json({ error: "Pick a weekday." }, 400);
      }
      await saveWeekTemplate(auth.owner, weekday, activity as ActivityId | null);
    } else {
      if (!body.day || !isDay(body.day)) return json({ error: "Pick a day." }, 400);
      const status: DayStatus | null | undefined =
        body.status === undefined
          ? undefined
          : body.status == null || body.status === ""
            ? null
            : body.status === "done" || body.status === "missed"
              ? body.status
              : undefined;
      if (body.status !== undefined && status === undefined) return json({ error: "Mark the day done or missed." }, 400);
      await savePlanDay(auth.owner, {
        day: body.day,
        activity: body.activity === undefined ? undefined : activity,
        status,
      });
    }
    return json(await getSnapshot(auth.owner, auth.identity.name || "Lifter", auth.identity.simulated));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not save the day." }, 400);
  }
}
