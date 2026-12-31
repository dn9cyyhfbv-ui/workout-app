"use client";

import { Mic } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { RestTimer } from "@/components/rest-timer";
import { StatusPanel } from "@/components/status-panel";
import { VoicePanel } from "@/components/voice-panel";
import { useTraining } from "@/components/training-provider";
import { ACTIVITIES, ACTIVITY_LABEL, EFFORTS, activityKind, isLiftDay } from "@/lib/activities";
import { formatDayLabel, formatPace, parsePace, toDay, weekdayIndex } from "@/lib/dates";
import { api } from "@/lib/format";
import type { ActivityId, AppSnapshot, Effort, LiftEntry } from "@/lib/types";
import { parseVoice } from "@/lib/voice";

type DraftLift = {
  exerciseId: string;
  weight: string;
  sets: string;
  reps: string;
  effort: Effort | "";
};

function activityFor(snapshot: AppSnapshot, day: string): ActivityId | null {
  const planned = snapshot.days.find((item) => item.day === day);
  if (planned?.activity) return planned.activity;
  return snapshot.weekTemplate[weekdayIndex(day)] ?? null;
}

function previousLift(snapshot: AppSnapshot, exerciseId: string, day: string) {
  const earlier = snapshot.logs
    .filter((log) => log.day < day)
    .flatMap((log) =>
      log.lifts
        .filter((lift) => lift.exerciseId === exerciseId && (lift.weight != null || lift.sets != null || lift.reps != null))
        .map((lift) => ({ ...lift, day: log.day })),
    );
  return earlier.at(-1) ?? null;
}

function previousRun(snapshot: AppSnapshot, activity: "short_run" | "long_run", day: string) {
  return [...snapshot.logs].reverse().find((log) => log.activity === activity && log.day < day) ?? null;
}

function liftsFrom(snapshot: AppSnapshot, day: string, activity: ActivityId | null): DraftLift[] {
  const log = snapshot.logs.find((item) => item.day === day);
  if (log?.lifts.length) {
    return log.lifts.map((lift) => ({
      exerciseId: lift.exerciseId,
      weight: lift.weight?.toString() ?? "",
      sets: lift.sets?.toString() ?? "",
      reps: lift.reps?.toString() ?? "",
      effort: lift.effort ?? "",
    }));
  }
  const ids = activity && isLiftDay(activity) ? (snapshot.split[activity] ?? []) : [];
  return ids.map((exerciseId) => ({ exerciseId, weight: "", sets: "", reps: "", effort: "" }));
}

export default function SessionPage() {
  const params = useSearchParams();
  const day = params.get("day") || toDay(new Date());
  const { snapshot, loading, error, refresh, setSnapshot } = useTraining();

  if (loading || error || !snapshot) {
    return <StatusPanel loading={loading} error={error} onRetry={() => void refresh()} />;
  }

  return <SessionForm key={day} day={day} snapshot={snapshot} setSnapshot={setSnapshot} />;
}

function SessionForm({
  day,
  snapshot,
  setSnapshot,
}: {
  day: string;
  snapshot: AppSnapshot;
  setSnapshot: (snapshot: AppSnapshot) => void;
}) {
  const log = snapshot.logs.find((item) => item.day === day);
  const [activity, setActivity] = useState<ActivityId | "">(log?.activity ?? activityFor(snapshot, day) ?? "");
  const [lifts, setLifts] = useState<DraftLift[]>(() => liftsFrom(snapshot, day, log?.activity ?? activityFor(snapshot, day)));
  const [miles, setMiles] = useState(log?.miles?.toString() ?? "");
  const [pace, setPace] = useState(log?.paceSeconds != null ? formatPace(log.paceSeconds) : "");
  const [effort, setEffort] = useState<Effort | "">(log?.effort ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const kind = activity ? activityKind(activity) : null;
  const lastRun = useMemo(() => {
    if (activity !== "short_run" && activity !== "long_run") return null;
    return previousRun(snapshot, activity, day);
  }, [activity, day, snapshot]);

  function updateLift(index: number, patch: Partial<DraftLift>) {
    setLifts((current) => current.map((lift, liftIndex) => (liftIndex === index ? { ...lift, ...patch } : lift)));
  }

  async function save() {
    if (!activity) {
      setMessage("Choose the activity first.");
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const payloadLifts: LiftEntry[] = lifts
        .filter((lift) => lift.exerciseId && (lift.weight !== "" || lift.sets !== "" || lift.reps !== "" || lift.effort !== ""))
        .map((lift) => ({
          exerciseId: lift.exerciseId,
          exerciseName: "",
          weight: lift.weight === "" ? null : Number(lift.weight),
          sets: lift.sets === "" ? null : Number(lift.sets),
          reps: lift.reps === "" ? null : Number(lift.reps),
          effort: lift.effort || null,
        }));
      const next = await api<AppSnapshot>("/api/session", {
        method: "POST",
        body: JSON.stringify({
          day,
          activity,
          effort: effort || null,
          miles: miles === "" ? null : Number(miles),
          paceSeconds: parsePace(pace),
          lifts: payloadLifts,
        }),
      });
      setSnapshot(next);
      setMessage("Saved. That day is green on the board.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save the session.");
    } finally {
      setSaving(false);
    }
  }

  function hear(text: string) {
    const command = parseVoice(text, snapshot.exercises);
    if (command.type === "activity") {
      setActivity(command.activity);
      if (isLiftDay(command.activity) && lifts.length === 0) {
        setLifts(liftsFrom(snapshot, day, command.activity));
      }
      setMessage(`Activity set to ${ACTIVITY_LABEL[command.activity]}.`);
      return;
    }
    if (command.type === "lift") {
      setActivity((current) => current || "upper");
      setLifts((current) => {
        const index = current.findIndex((lift) => lift.exerciseId === command.exerciseId);
        const nextLift: DraftLift = {
          exerciseId: command.exerciseId,
          weight: command.weight?.toString() ?? "",
          sets: command.sets?.toString() ?? "",
          reps: command.reps?.toString() ?? "",
          effort: command.effort ?? "",
        };
        if (index >= 0) return current.map((lift, liftIndex) => (liftIndex === index ? { ...lift, ...nextLift } : lift));
        return [...current, nextLift];
      });
      setMessage(`Logged ${command.exerciseName}.`);
      return;
    }
    if (command.type === "run") {
      if (command.miles != null) setMiles(String(command.miles));
      if (command.paceSeconds != null) setPace(formatPace(command.paceSeconds));
      if (command.effort) setEffort(command.effort);
      setMessage("Run numbers filled in.");
      return;
    }
    if (command.type === "effort") {
      setEffort(command.effort);
      setMessage(`Marked ${command.effort}.`);
      return;
    }
    setMessage("Say the lift, the run, or how hard it felt.");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <p className="text-xs tracking-[0.2em] text-primary uppercase">Session</p>
        <h1 className="font-heading text-4xl leading-none">{formatDayLabel(day)}</h1>
        <p className="mt-2 text-muted-foreground">Compare each effort with your last session.</p>
      </div>

      <label className="block text-sm text-muted-foreground">
        Activity
        <select
          className="mt-1 h-12 w-full rounded-2xl border border-border bg-black px-3 text-base"
          value={activity}
          onChange={(event) => {
            const next = event.target.value as ActivityId | "";
            setActivity(next);
            if (next && isLiftDay(next) && lifts.every((lift) => !lift.weight && !lift.sets && !lift.reps)) {
              setLifts(liftsFrom({ ...snapshot, logs: snapshot.logs.filter((item) => item.day !== day) }, day, next));
            }
          }}
        >
          <option value="">Choose activity</option>
          {ACTIVITIES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </label>

      <details className="voice">
        <summary><Mic size={16}/> Voice entry</summary>
        <VoicePanel
          hint="Say a lift, a run, or soccer and how it felt. Example: incline dumbbell press 70, 3 sets of 8, medium."
          onHeard={hear}
        />
      </details>

      {kind === "lift" ? <RestTimer /> : null}

      {kind === "lift" ? (
        <div className="space-y-3">
          {lifts.map((lift, index) => {
            const previous = lift.exerciseId ? previousLift(snapshot, lift.exerciseId, day) : null;
            return (
              <article key={`${lift.exerciseId}-${index}`} className="rounded-2xl border border-border bg-black p-4">
                <select
                  className="h-11 w-full rounded-xl border border-border bg-black px-3"
                  value={lift.exerciseId}
                  onChange={(event) => updateLift(index, { exerciseId: event.target.value })}
                >
                  <option value="">Choose exercise</option>
                  {snapshot.exercises.map((exercise) => (
                    <option key={exercise.id} value={exercise.id}>
                      {exercise.name}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-sm text-primary">
                  {previous
                    ? `Last time: ${previous.weight ?? "—"} ${snapshot.units} · ${previous.sets ?? "—"} × ${previous.reps ?? "—"}${previous.effort ? ` · ${previous.effort}` : ""}`
                    : lift.exerciseId
                      ? "First time on this lift."
                      : "Pick the exercise to see last time."}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
                  <label>Weight ({snapshot.units})
                    <input
                      value={lift.weight}
                      onChange={(event) => updateLift(index, { weight: event.target.value })}
                      inputMode="decimal"
                      placeholder={`Weight ${snapshot.units}`}
                      className="h-12 rounded-xl border border-border bg-black px-3"
                    />
                  </label>
                  <label>Sets
                    <input
                      value={lift.sets}
                      onChange={(event) => updateLift(index, { sets: event.target.value })}
                      inputMode="numeric"
                      placeholder="Sets"
                      className="h-12 rounded-xl border border-border bg-black px-3"
                    />
                  </label>
                  <label>Reps
                    <input
                      value={lift.reps}
                      onChange={(event) => updateLift(index, { reps: event.target.value })}
                      inputMode="numeric"
                      placeholder="Reps"
                      className="h-12 rounded-xl border border-border bg-black px-3"
                    />
                  </label>
                  <label>Effort
                    <select
                      value={lift.effort}
                      onChange={(event) => updateLift(index, { effort: event.target.value as Effort | "" })}
                      className="h-12 rounded-xl border border-border bg-black px-3"
                    >
                      <option value="">Effort</option>
                      {EFFORTS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </article>
            );
          })}
          <Button
            type="button"
            variant="outline"
            onClick={() => setLifts((current) => [...current, { exerciseId: "", weight: "", sets: "", reps: "", effort: "" }])}
          >
            Add exercise
          </Button>
        </div>
      ) : null}

      {kind === "run" ? (
        <section className="rounded-2xl border border-border bg-black p-4">
          <p className="text-sm text-primary">
            {lastRun
              ? `Last ${activity === "short_run" ? "short" : "long"} run: ${lastRun.miles ?? "—"} miles at ${formatPace(lastRun.paceSeconds)}${lastRun.effort ? ` · ${lastRun.effort}` : ""}`
              : "No earlier run of this kind yet."}
          </p>
          <div className="mt-3 grid gap-2 md:grid-cols-3">
            <input
              value={miles}
              onChange={(event) => setMiles(event.target.value)}
              inputMode="decimal"
              placeholder="Miles"
              className="h-12 rounded-xl border border-border bg-black px-3"
            />
            <input
              value={pace}
              onChange={(event) => setPace(event.target.value)}
              placeholder="Pace, like 9:30"
              className="h-12 rounded-xl border border-border bg-black px-3"
            />
            <select
              value={effort}
              onChange={(event) => setEffort(event.target.value as Effort | "")}
              className="h-12 rounded-xl border border-border bg-black px-3"
            >
              <option value="">Effort</option>
              {EFFORTS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </section>
      ) : null}

      {kind === "soccer" ? (
        <section className="rounded-2xl border border-border bg-black p-4">
          <p className="text-sm text-muted-foreground">Soccer only needs how it felt.</p>
          <select
            value={effort}
            onChange={(event) => setEffort(event.target.value as Effort | "")}
            className="mt-3 h-12 w-full rounded-xl border border-border bg-black px-3"
          >
            <option value="">Effort</option>
            {EFFORTS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </section>
      ) : null}

      {message ? <p className="text-sm text-primary">{message}</p> : null}

      <div className="flex gap-2">
        <Button className="h-12 flex-1" onClick={() => void save()} disabled={saving}>
          {saving ? "Saving…" : "Save session"}
        </Button>
        <Button variant="outline" className="h-12" nativeButton={false} render={<Link href="/" />}>
          Board
        </Button>
      </div>
    </div>
  );
}
