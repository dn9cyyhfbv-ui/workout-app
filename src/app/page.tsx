"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusPanel } from "@/components/status-panel";
import { VoicePanel } from "@/components/voice-panel";
import { useTraining } from "@/components/training-provider";
import { ACTIVITIES, ACTIVITY_LABEL, LIFT_DAYS, isLiftDay } from "@/lib/activities";
import { addDays, formatDayLabel, mondayOf, toDay, weekdayIndex } from "@/lib/dates";
import { api } from "@/lib/format";
import type { ActivityId, AppSnapshot, DayStatus } from "@/lib/types";
import { parseVoice } from "@/lib/voice";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function activityFor(snapshot: AppSnapshot, day: string): ActivityId | null {
  const planned = snapshot.days.find((item) => item.day === day);
  if (planned?.activity) return planned.activity;
  return snapshot.weekTemplate[weekdayIndex(day)] ?? null;
}

function statusFor(snapshot: AppSnapshot, day: string): DayStatus | null {
  return snapshot.days.find((item) => item.day === day)?.status ?? null;
}

function weekTotals(snapshot: AppSnapshot, monday: string) {
  let weight = 0;
  let miles = 0;
  for (let index = 0; index < 7; index += 1) {
    const day = addDays(monday, index);
    const log = snapshot.logs.find((item) => item.day === day);
    if (!log) continue;
    miles += log.miles ?? 0;
    for (const lift of log.lifts) {
      if (lift.weight == null || lift.sets == null || lift.reps == null) continue;
      weight += lift.weight * lift.sets * lift.reps;
    }
  }
  return { weight, miles };
}

export default function BoardPage() {
  const { snapshot, loading, error, refresh, setSnapshot } = useTraining();
  const today = toDay(new Date());
  const [weekStart, setWeekStart] = useState(() => mondayOf(today));
  const [splitDay, setSplitDay] = useState<ActivityId>("upper");
  const [customName, setCustomName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const weeks = useMemo(() => [weekStart, addDays(weekStart, 7), addDays(weekStart, 14)], [weekStart]);

  if (loading || error || !snapshot) {
    return <StatusPanel loading={loading} error={error} onRetry={() => void refresh()} />;
  }

  const board = snapshot;

  async function save(body: Record<string, unknown>) {
    setBusy(true);
    setMessage(null);
    try {
      const next = await api<AppSnapshot>("/api/plan", { method: "POST", body: JSON.stringify(body) });
      setSnapshot(next);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save that day.");
    } finally {
      setBusy(false);
    }
  }

  async function saveSplit(exerciseIds: string[], custom?: string) {
    setBusy(true);
    setMessage(null);
    try {
      const next = await api<AppSnapshot>("/api/split", {
        method: "POST",
        body: JSON.stringify({ dayType: splitDay, exerciseIds, customName: custom }),
      });
      setSnapshot(next);
      setCustomName("");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save the split.");
    } finally {
      setBusy(false);
    }
  }

  async function hear(text: string) {
    const command = parseVoice(text, board.exercises);
    if (command.type === "activity") {
      await save({ day: today, activity: command.activity });
      setMessage(`Today is ${ACTIVITY_LABEL[command.activity]}.`);
      return;
    }
    if (command.type === "status") {
      await save({ day: today, status: command.status });
      setMessage(command.status === "done" ? "Today is marked green." : "Today is marked red.");
      return;
    }
    setMessage("On the board, say the activity or whether today is done. Log the session on the Session page.");
  }

  const splitIds = board.split[splitDay] ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs tracking-[0.2em] text-amber-300 uppercase">Week board</p>
          <h1 className="font-heading text-5xl leading-none md:text-6xl">What you train</h1>
          <p className="mt-2 max-w-xl text-zinc-300">
            Pick the day, do the work, and beat last time. Green means it got done. Red means it did not.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setWeekStart(addDays(weekStart, -7))}>
            Earlier
          </Button>
          <Button variant="outline" onClick={() => setWeekStart(mondayOf(today))}>
            This week
          </Button>
          <Button variant="outline" onClick={() => setWeekStart(addDays(weekStart, 7))}>
            Later
          </Button>
        </div>
      </div>

      {board.simulated ? (
        <p className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-zinc-400">
          Local preview is using a simulated viewer, so this log stays on this machine.
        </p>
      ) : null}

      <VoicePanel hint="Say “today is upper” or “mark today done.”" onHeard={(text) => void hear(text)} />

      <div className="space-y-4">
        {weeks.map((monday, weekIndex) => {
          const totals = weekTotals(board, monday);
          return (
            <section key={monday} className="grid gap-3 lg:grid-cols-[1fr_9.5rem]">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {WEEKDAYS.map((label, index) => {
                  const day = addDays(monday, index);
                  const activity = activityFor(board, day);
                  const status = statusFor(board, day);
                  const tone =
                    status === "done"
                      ? "border-emerald-400/70 bg-emerald-500/20"
                      : status === "missed"
                        ? "border-red-400/70 bg-red-500/20"
                        : day === today
                          ? "border-amber-300/70 bg-amber-300/10"
                          : "border-white/10 bg-white/5";
                  return (
                    <article key={day} className={`flex min-h-44 flex-col rounded-3xl border p-3 ${tone}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[11px] tracking-[0.16em] text-zinc-400 uppercase">{label}</p>
                          <p className="font-heading text-2xl leading-none">{formatDayLabel(day).split(", ")[1] ?? day}</p>
                        </div>
                        {day === today ? <span className="rounded-full bg-amber-300 px-2 py-0.5 text-[10px] text-black">Today</span> : null}
                      </div>
                      <p className="mt-3 font-heading text-2xl leading-none">{activity ? ACTIVITY_LABEL[activity] : "Open"}</p>
                      <select
                        className="mt-2 h-9 rounded-xl border border-white/10 bg-black/30 px-2 text-xs"
                        value={activity ?? ""}
                        disabled={busy}
                        onChange={(event) =>
                          void save({ day, activity: event.target.value === "" ? null : event.target.value })
                        }
                      >
                        <option value="">Choose activity</option>
                        {ACTIVITIES.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                      <div className="mt-auto flex gap-1 pt-3">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void save({ day, status: status === "done" ? null : "done" })}
                          className={`h-8 flex-1 rounded-full text-xs ${status === "done" ? "bg-emerald-400 text-black" : "bg-emerald-400/15 text-emerald-200"}`}
                        >
                          Done
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void save({ day, status: status === "missed" ? null : "missed" })}
                          className={`h-8 flex-1 rounded-full text-xs ${status === "missed" ? "bg-red-400 text-black" : "bg-red-400/15 text-red-200"}`}
                        >
                          Missed
                        </button>
                      </div>
                      <Link href={`/session?day=${day}`} className="mt-2 flex h-10 items-center justify-center rounded-full bg-white/10 text-sm text-amber-100">
                        Log session
                      </Link>
                    </article>
                  );
                })}
              </div>
              <aside className="rounded-3xl border border-white/10 bg-black/30 p-4">
                <p className="text-[11px] tracking-[0.16em] text-zinc-400 uppercase">Week {weekIndex + 1}</p>
                <p className="mt-3 font-heading text-4xl leading-none">{Math.round(totals.weight).toLocaleString()}</p>
                <p className="text-xs text-zinc-400">{board.units} lifted</p>
                <p className="mt-4 font-heading text-4xl leading-none">{totals.miles ? totals.miles.toFixed(1) : "0"}</p>
                <p className="text-xs text-zinc-400">miles run</p>
              </aside>
            </section>
          );
        })}
      </div>

      <section className="rounded-3xl border border-white/10 bg-white/5 p-4">
        <h2 className="font-heading text-3xl">Usual week</h2>
        <p className="mt-1 text-sm text-zinc-400">Set the activity each weekday starts with. Any day on the board can still be changed.</p>
        <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-7">
          {WEEKDAYS.map((label, index) => (
            <label key={label} className="text-xs text-zinc-400">
              {label}
              <select
                className="mt-1 h-10 w-full rounded-xl border border-white/10 bg-black/30 px-2 text-sm text-white"
                value={board.weekTemplate[index] ?? ""}
                disabled={busy}
                onChange={(event) =>
                  void save({ weekday: index, activity: event.target.value === "" ? null : event.target.value })
                }
              >
                <option value="">Open</option>
                {ACTIVITIES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-white/10 bg-white/5 p-4">
        <h2 className="font-heading text-3xl">My split</h2>
        <p className="mt-1 text-sm text-zinc-400">Put the lifts you want on each lifting day. The session page starts from this list.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {LIFT_DAYS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSplitDay(item.id)}
              className={`rounded-full px-3 py-1 text-sm ${splitDay === item.id ? "bg-amber-300 text-black" : "bg-white/10"}`}
            >
              {item.label}
            </button>
          ))}
        </div>
        {isLiftDay(splitDay) ? (
          <div className="mt-4 grid gap-2 md:grid-cols-2">
            {board.exercises.map((exercise) => {
              const selected = splitIds.includes(exercise.id);
              return (
                <button
                  key={exercise.id}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void saveSplit(
                      selected ? splitIds.filter((id) => id !== exercise.id) : [...splitIds, exercise.id],
                    )
                  }
                  className={`rounded-2xl border px-3 py-2 text-left text-sm ${
                    selected ? "border-amber-300 bg-amber-300/15" : "border-white/10 bg-black/20"
                  }`}
                >
                  {exercise.name}
                </button>
              );
            })}
          </div>
        ) : null}
        <form
          className="mt-3 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (customName.trim()) void saveSplit(splitIds, customName.trim());
          }}
        >
          <input
            value={customName}
            onChange={(event) => setCustomName(event.target.value)}
            placeholder="Add a lift that is not on the list"
            className="h-11 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 text-sm"
          />
          <Button type="submit" variant="outline" disabled={busy}>
            Add lift
          </Button>
        </form>
      </section>

      {message ? <p className="text-sm text-amber-200">{message}</p> : null}
    </div>
  );
}
