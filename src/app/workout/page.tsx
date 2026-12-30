"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusPanel } from "@/components/status-panel";
import { useTraining } from "@/components/training-provider";
import { api, formatWeight, techniqueLabel } from "@/lib/format";
import { MUSCLE_LABEL } from "@/lib/muscles";
import type { AppSnapshot, MuscleFeedback, MuscleId, SessionExercise, WorkoutSession } from "@/lib/types";

const PUMP = ["No pump", "Modest", "Good pump", "Skin-splitting"];
const SORENESS = ["Never sore", "Healed early", "Healed on time", "Still sore"];
const WORKLOAD = ["Easy", "Solid", "Pushing limits", "Too much"];
const PAIN = ["None", "Mild", "Painful", "Stop the lift"];

export default function WorkoutPage() {
  const router = useRouter();
  const { snapshot, loading, error, refresh, setSnapshot } = useTraining();
  const [sessionOverride, setSessionOverride] = useState<WorkoutSession | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [restLeft, setRestLeft] = useState(0);
  const [showCues, setShowCues] = useState(false);
  const [swapOpen, setSwapOpen] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [feedback, setFeedback] = useState<Record<string, MuscleFeedback>>({});
  const [notes, setNotes] = useState("");
  const [pageError, setPageError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (restLeft <= 0) return;
    const timer = window.setTimeout(() => setRestLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [restLeft]);

  const session = sessionOverride ?? snapshot?.activeSession ?? null;
  const exercise = session?.exercises.find((item) => item.id === activeId) ?? session?.exercises[0];
  const muscles = useMemo(() => {
    const ids = new Set<MuscleId>();
    session?.exercises.forEach((item) => ids.add(item.muscle));
    return [...ids];
  }, [session]);

  if (loading || error || !snapshot) {
    return <StatusPanel loading={loading} error={error} onRetry={() => void refresh()} />;
  }

  if (saved) {
    return (
      <div className="space-y-2">
        <h1 className="font-heading text-4xl">Session saved</h1>
        <p className="text-muted-foreground">Opening your log.</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="space-y-3">
        <h1 className="font-heading text-4xl">No open workout</h1>
        <p className="text-muted-foreground">Start today’s session from the Today page, or build an open session from Lifts.</p>
        <Button onClick={() => router.push("/")}>Go to Today</Button>
      </div>
    );
  }

  async function saveSet(setId: string, patch: Record<string, unknown>, startRest = false) {
    setPageError(null);
    try {
      const next = await api<WorkoutSession>(`/api/sets/${setId}`, {
        method: "POST",
        body: JSON.stringify(patch),
      });
      setSessionOverride(next);
      if (startRest && exercise) setRestLeft(exercise.restSeconds);
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Could not save the set.");
    }
  }

  async function addSet() {
    if (!exercise) return;
    const next = await api<WorkoutSession>(`/api/session-exercises/${exercise.id}/sets`, { method: "POST", body: "{}" });
    setSessionOverride(next);
  }

  async function dropSet(setId: string) {
    const next = await api<WorkoutSession>(`/api/sets/${setId}`, { method: "DELETE" });
    setSessionOverride(next);
  }

  async function swap(exerciseId: string) {
    if (!exercise) return;
    const next = await api<WorkoutSession>(`/api/session-exercises/${exercise.id}/swap`, {
      method: "POST",
      body: JSON.stringify({ exerciseId }),
    });
    setSessionOverride(next);
    setSwapOpen(false);
  }

  async function finish() {
    if (!session) return;
    setFinishing(true);
    setPageError(null);
    try {
      const payload = muscles.map(
        (muscle) =>
          feedback[muscle] ?? {
            muscle,
            pump: 2,
            soreness: 1,
            workload: 2,
            jointPain: 0,
          },
      );
      const next = await api<AppSnapshot>(`/api/sessions/${session.id}/finish`, {
        method: "POST",
        body: JSON.stringify({ feedback: payload, notes }),
      });
      setSaved(true);
      setSnapshot(next);
      router.push("/history");
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Could not finish the workout.");
    } finally {
      setFinishing(false);
    }
  }

  const completed = session.exercises.reduce(
    (count, item) => count + item.sets.filter((set) => set.completed).length,
    0,
  );
  const total = session.exercises.reduce((count, item) => count + item.sets.length, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs tracking-[0.18em] text-primary uppercase">
            {session.isDeload ? "Deload" : `Week ${session.week || "open"}`} · {session.targetRir} RIR
          </p>
          <h1 className="font-heading text-4xl">{session.dayName}</h1>
          <p className="text-sm text-muted-foreground">
            {completed}/{total} sets logged
          </p>
        </div>
        {restLeft > 0 ? (
          <button
            type="button"
            onClick={() => setRestLeft(0)}
            className="rounded-2xl bg-primary px-4 py-2 text-primary-foreground"
          >
            <p className="text-[11px] uppercase">Rest</p>
            <p className="font-heading text-3xl leading-none">
              {Math.floor(restLeft / 60)}:{String(restLeft % 60).padStart(2, "0")}
            </p>
          </button>
        ) : null}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {session.exercises.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setActiveId(item.id);
              setShowCues(false);
              setSwapOpen(false);
            }}
            className={`shrink-0 rounded-full px-3 py-1 text-xs ${
              item.id === exercise?.id ? "bg-primary text-primary-foreground" : "bg-white/5"
            }`}
          >
            {item.name}
          </button>
        ))}
      </div>

      {exercise ? (
        <ExerciseLogger
          exercise={exercise}
          units={snapshot.profile.units}
          targetRir={session.targetRir}
          showCues={showCues}
          onToggleCues={() => setShowCues((value) => !value)}
          onSaveSet={saveSet}
          onAddSet={() => void addSet()}
          onRemoveSet={(id) => void dropSet(id)}
          onSwap={() => setSwapOpen((value) => !value)}
        />
      ) : null}

      {swapOpen && exercise ? (
        <div className="rounded-2xl border border-white/10 bg-card p-3">
          <p className="mb-2 text-sm">Swap for another {MUSCLE_LABEL[exercise.muscle].toLowerCase()} lift</p>
          <div className="grid max-h-56 gap-1 overflow-y-auto">
            {snapshot.exercises
              .filter((item) => item.muscle === exercise.muscle && item.id !== exercise.exerciseId)
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="rounded-lg px-2 py-2 text-left text-sm hover:bg-white/5"
                  onClick={() => void swap(item.id)}
                >
                  {item.name}
                </button>
              ))}
          </div>
        </div>
      ) : null}

      <div className="rounded-2xl border border-white/10 bg-card p-4">
        <p className="font-heading text-2xl">How did that muscle respond?</p>
        <p className="mb-3 text-sm text-muted-foreground">
          Soreness is from the last time you trained it. Low pump and easy work add sets next time. Lingering soreness or joint pain pulls volume back.
        </p>
        <div className="space-y-4">
          {muscles.map((muscle) => {
            const current = feedback[muscle] ?? { muscle, pump: 2, soreness: 1, workload: 2, jointPain: 0 };
            return (
              <div key={muscle} className="space-y-2">
                <p className="font-medium">{MUSCLE_LABEL[muscle]}</p>
                <ScoreRow
                  label="Pump"
                  options={PUMP}
                  value={current.pump}
                  onChange={(pump) => setFeedback((prev) => ({ ...prev, [muscle]: { ...current, pump } }))}
                />
                <ScoreRow
                  label="Soreness"
                  options={SORENESS}
                  value={current.soreness}
                  onChange={(soreness) => setFeedback((prev) => ({ ...prev, [muscle]: { ...current, soreness } }))}
                />
                <ScoreRow
                  label="Workload"
                  options={WORKLOAD}
                  value={current.workload}
                  onChange={(workload) => setFeedback((prev) => ({ ...prev, [muscle]: { ...current, workload } }))}
                />
                <ScoreRow
                  label="Joint pain"
                  options={PAIN}
                  value={current.jointPain}
                  onChange={(jointPain) => setFeedback((prev) => ({ ...prev, [muscle]: { ...current, jointPain } }))}
                />
              </div>
            );
          })}
        </div>
        <Input className="mt-4" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Session notes" />
        {pageError ? <p className="mt-2 text-sm text-destructive">{pageError}</p> : null}
        <Button className="mt-4 w-full" onClick={() => void finish()} disabled={finishing}>
          {finishing ? "Saving…" : "Finish workout"}
        </Button>
      </div>
    </div>
  );
}

function ScoreRow({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <p className="mb-1 text-xs text-muted-foreground">{label}</p>
      <div className="grid grid-cols-2 gap-1 md:grid-cols-4">
        {options.map((option, index) => (
          <button
            key={option}
            type="button"
            onClick={() => onChange(index)}
            className={`rounded-lg px-2 py-1 text-xs ${value === index ? "bg-primary text-primary-foreground" : "bg-white/5"}`}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

function ExerciseLogger({
  exercise,
  units,
  targetRir,
  showCues,
  onToggleCues,
  onSaveSet,
  onAddSet,
  onRemoveSet,
  onSwap,
}: {
  exercise: SessionExercise;
  units: "lb" | "kg";
  targetRir: number;
  showCues: boolean;
  onToggleCues: () => void;
  onSaveSet: (setId: string, patch: Record<string, unknown>, startRest?: boolean) => Promise<void>;
  onAddSet: () => void;
  onRemoveSet: (id: string) => void;
  onSwap: () => void;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-primary">{MUSCLE_LABEL[exercise.muscle]}</p>
          <h2 className="font-heading text-3xl">{exercise.name}</h2>
          <p className="text-sm text-muted-foreground">
            {exercise.targetSets} × {exercise.repMin}–{exercise.repMax} @ {targetRir} RIR · {techniqueLabel(exercise.technique)}
          </p>
          {exercise.previous ? (
            <p className="text-xs text-muted-foreground">
              Last time {formatWeight(exercise.previous.weight, units)} × {exercise.previous.reps}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">First time on this lift. Choose a load that leaves {targetRir} RIR.</p>
          )}
        </div>
        <div className="flex gap-1">
          <Button size="sm" variant="outline" onClick={onToggleCues}>
            Cues
          </Button>
          <Button size="sm" variant="outline" onClick={onSwap}>
            Swap
          </Button>
        </div>
      </div>
      {showCues ? (
        <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
          {exercise.cues.map((cue) => (
            <li key={cue}>{cue}</li>
          ))}
        </ul>
      ) : null}
      <div className="mt-4 space-y-2">
        {exercise.sets.map((set) => (
          <SetRow
            key={`${set.id}-${set.weight}-${set.reps}-${set.rir}-${set.completed}-${set.dropWeight}-${set.dropReps}-${set.restPauseReps}`}
            set={set}
            technique={exercise.technique}
            onSave={onSaveSet}
            onRemove={() => onRemoveSet(set.id)}
          />
        ))}
      </div>
      <Button className="mt-3" variant="outline" onClick={onAddSet}>
        Add set
      </Button>
    </div>
  );
}

function SetRow({
  set,
  technique,
  onSave,
  onRemove,
}: {
  set: SessionExercise["sets"][number];
  technique: SessionExercise["technique"];
  onSave: (setId: string, patch: Record<string, unknown>, startRest?: boolean) => Promise<void>;
  onRemove: () => void;
}) {
  const [weight, setWeight] = useState(set.weight?.toString() ?? "");
  const [reps, setReps] = useState(set.reps?.toString() ?? "");
  const [rir, setRir] = useState(set.rir?.toString() ?? "");
  const [dropWeight, setDropWeight] = useState(set.dropWeight?.toString() ?? "");
  const [dropReps, setDropReps] = useState(set.dropReps?.toString() ?? "");
  const [restPause, setRestPause] = useState(set.restPauseReps?.toString() ?? "");

  function numberOrNull(value: string) {
    if (value.trim() === "") return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return (
    <div className={`rounded-xl p-2 ${set.completed ? "bg-primary/15" : "bg-white/5"}`}>
      <div className="grid grid-cols-[1.5rem_1fr_1fr_1fr] items-center gap-2 md:grid-cols-[2rem_1fr_1fr_1fr_auto]">
        <p className="text-center text-sm text-muted-foreground">{set.setIndex + 1}</p>
        <Input className="h-11 text-base" value={weight} onChange={(event) => setWeight(event.target.value)} inputMode="decimal" placeholder="Load" />
        <Input className="h-11 text-base" value={reps} onChange={(event) => setReps(event.target.value)} inputMode="numeric" placeholder="Reps" />
        <Input className="h-11 text-base" value={rir} onChange={(event) => setRir(event.target.value)} inputMode="numeric" placeholder="RIR" />
        <Button
          className="col-span-4 h-11 md:col-span-1"
          variant={set.completed ? "secondary" : "default"}
          onClick={() =>
            void onSave(
              set.id,
              {
                weight: numberOrNull(weight),
                reps: numberOrNull(reps),
                rir: numberOrNull(rir),
                completed: !set.completed,
                dropWeight: numberOrNull(dropWeight),
                dropReps: numberOrNull(dropReps),
                restPauseReps: numberOrNull(restPause),
              },
              !set.completed,
            )
          }
        >
          {set.completed ? "Done" : "Log"}
        </Button>
      </div>
      {technique === "drop" ? (
        <div className="mt-2 grid grid-cols-2 gap-2 pl-8">
          <Input value={dropWeight} onChange={(event) => setDropWeight(event.target.value)} placeholder="Drop load" />
          <Input value={dropReps} onChange={(event) => setDropReps(event.target.value)} placeholder="Drop reps" />
        </div>
      ) : null}
      {technique === "rest_pause" ? (
        <div className="mt-2 pl-8">
          <Input value={restPause} onChange={(event) => setRestPause(event.target.value)} placeholder="Rest-pause extra reps" />
        </div>
      ) : null}
      <button type="button" className="mt-1 pl-8 text-[11px] text-muted-foreground" onClick={onRemove}>
        Remove set
      </button>
    </div>
  );
}
