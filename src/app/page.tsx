"use client";

import { ArrowRight, Check, X, ChevronLeft, ChevronRight, Mic, SlidersHorizontal, Dumbbell, Footprints, Goal, Plus } from "lucide-react";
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
  const current = activityFor(board, today);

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
      setMessage(command.status === "done" ? "Today is marked red." : "Today is marked missed.");
      return;
    }
    setMessage("On the board, say the activity or whether today is done. Log the session on the Session page.");
  }

  const splitIds = board.split[splitDay] ?? [];

  return (
    <div className="space-y-6">
      <section className="hero">
        <p>Today · {formatDayLabel(today)}</p>
        <h1>{current ? ACTIVITY_LABEL[current] : "Plan your workout"}</h1>
        <Link href={`/session?day=${today}`}>{board.logs.some(log => log.day === today) ? "View session" : "Start session"} <ArrowRight size={17}/></Link>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-2xl">Training board</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setWeekStart(addDays(weekStart, -7))}>
            <ChevronLeft aria-label="Earlier" />
          </Button>
          <Button variant="outline" onClick={() => setWeekStart(mondayOf(today))}>
            This week
          </Button>
          <Button variant="outline" onClick={() => setWeekStart(addDays(weekStart, 7))}>
            <ChevronRight aria-label="Later" />
          </Button>
        </div>
      </div>

      <details className="voice"><summary><Mic size={16}/> Voice entry</summary><VoicePanel hint="Say “today is upper” or “mark today done.”" onHeard={(text) => void hear(text)} /></details>
      <div className="space-y-4">
        {weeks.map((monday, weekIndex) => {
          const totals = weekTotals(board, monday);
          return (
            <section key={monday} className="week">
              <div className="days">
                {WEEKDAYS.map((label, index) => {
                  const day = addDays(monday, index);
                  const activity = activityFor(board, day);
                  const status = statusFor(board, day);
                  const Icon = !activity ? Plus : isLiftDay(activity) ? Dumbbell : activity === "soccer" ? Goal : Footprints;
                  return (
                    <article key={day} className="day" data-state={status} aria-current={day === today ? "date" : undefined}>
                      <Link href={`/session?day=${day}`} aria-label={`Log session for ${formatDayLabel(day)}`}>
                        <span>{label} {formatDayLabel(day).split(", ")[1]}</span>
                        <Icon size={22} strokeWidth={1.7}/>
                      </Link>
                      <select className="activity-select" aria-label={`Activity for ${day}`}
                        value={activity ?? ""}
                        disabled={busy}
                        onChange={(event) =>
                          void save({ day, activity: event.target.value === "" ? null : event.target.value })
                        }
                      >
                        <option value="">Set activity</option>
                        {ACTIVITIES.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                      <div className="marks">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void save({ day, status: status === "done" ? null : "done" })}
                          aria-label="Done" aria-pressed={status === "done"}
                        >
                          <Check size={16}/>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void save({ day, status: status === "missed" ? null : "missed" })}
                          aria-label="Missed" aria-pressed={status === "missed"}
                        >
                          <X size={16}/>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
              <aside className="rounded-2xl border border-border bg-black p-4">
                <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">Week {weekIndex + 1}</p>
                <p className="mt-3 font-heading text-2xl leading-none">{Math.round(totals.weight).toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">{board.units} lifted</p>
                <p className="mt-4 font-heading text-2xl leading-none">{totals.miles ? totals.miles.toFixed(1) : "0"}</p>
                <p className="text-xs text-muted-foreground">miles run</p>
              </aside>
            </section>
          );
        })}
      </div>

      <details className="settings">
        <summary><SlidersHorizontal size={17}/> Edit weekly split</summary>
      <section className="rounded-2xl border border-border bg-black p-4">
        <h2 className="font-heading text-2xl">Usual week</h2>
        <p className="mt-1 text-sm text-muted-foreground">Set the activity each weekday starts with. Any day on the board can still be changed.</p>
        <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-7">
          {WEEKDAYS.map((label, index) => (
            <label key={label} className="text-xs text-muted-foreground">
              {label}
              <select
                className="mt-1 h-10 w-full rounded-xl border border-border bg-black px-2 text-sm text-foreground"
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

      <section className="rounded-2xl border border-border bg-black p-4">
        <h2 className="font-heading text-2xl">My split</h2>
        <p className="mt-1 text-sm text-muted-foreground">Put the lifts you want on each lifting day. The session page starts from this list.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {LIFT_DAYS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSplitDay(item.id)}
              className={`rounded-full px-3 py-1 text-sm ${splitDay === item.id ? "bg-primary text-white" : "bg-neutral-900"}`}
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
                    selected ? "border-primary bg-red-950" : "border-border bg-neutral-950"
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
            className="h-11 flex-1 rounded-xl border border-border bg-black px-3 text-sm"
          />
          <Button type="submit" variant="outline" disabled={busy}>
            Add lift
          </Button>
        </form>
      </section>

      </details>
      {board.simulated && <p className="text-xs text-muted-foreground">Local preview · Workouts stay on this server.</p>}
      {message ? <p className="text-sm text-primary">{message}</p> : null}
    </div>
  );
}
