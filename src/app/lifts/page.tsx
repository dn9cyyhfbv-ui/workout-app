"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StatusPanel } from "@/components/status-panel";
import { useTraining } from "@/components/training-provider";
import { api } from "@/lib/format";
import { MUSCLE_LABEL, MUSCLES } from "@/lib/muscles";
import type { Equipment, Exercise, MuscleId, WorkoutSession } from "@/lib/types";

export default function LiftsPage() {
  const router = useRouter();
  const { snapshot, loading, error, refresh } = useTraining();
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState<MuscleId | "all">("all");
  const [picked, setPicked] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [customMuscle, setCustomMuscle] = useState<MuscleId>("chest");
  const [equipment, setEquipment] = useState<Equipment>("dumbbell");
  const [cues, setCues] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.exercises.filter((exercise) => {
      const matchesMuscle = muscle === "all" || exercise.muscle === muscle;
      const matchesQuery = exercise.name.toLowerCase().includes(query.toLowerCase());
      return matchesMuscle && matchesQuery;
    });
  }, [snapshot, muscle, query]);

  if (loading || error || !snapshot) {
    return <StatusPanel loading={loading} error={error} onRetry={() => void refresh()} />;
  }

  async function saveCustom() {
    setBusy(true);
    setFormError(null);
    try {
      await api<Exercise>("/api/exercises", {
        method: "POST",
        body: JSON.stringify({ name, muscle: customMuscle, equipment, cues }),
      });
      setName("");
      setCues("");
      await refresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save the lift.");
    } finally {
      setBusy(false);
    }
  }

  async function startOpenSession() {
    setBusy(true);
    setFormError(null);
    try {
      await api<WorkoutSession>("/api/sessions", {
        method: "POST",
        body: JSON.stringify({ exerciseIds: picked }),
      });
      await refresh();
      router.push("/workout");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not start the session.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs tracking-[0.18em] text-primary uppercase">Lifts</p>
        <h1 className="font-heading text-4xl">Library and open sessions</h1>
        <p className="mt-2 text-muted-foreground">
          Search the library, add a custom lift, or start a one-off session when you are off the program.
        </p>
      </div>

      <div className="flex flex-col gap-2 md:flex-row">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search lifts" />
        <select
          className="h-9 rounded-lg border border-input bg-transparent px-2 text-sm"
          value={muscle}
          onChange={(event) => setMuscle(event.target.value as MuscleId | "all")}
        >
          <option value="all">All muscles</option>
          {MUSCLES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      {picked.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-white/5 p-3">
          <p className="text-sm">{picked.length} selected for an open session</p>
          <Button size="sm" onClick={() => void startOpenSession()} disabled={busy}>
            Start open session
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setPicked([])}>
            Clear
          </Button>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">No lifts match that search.</p>
      ) : (
        <div className="grid gap-2 md:grid-cols-2">
          {filtered.map((exercise) => {
            const selected = picked.includes(exercise.id);
            return (
              <div key={exercise.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-card px-3 py-3">
                <Link href={`/lifts/${exercise.id}`} className="min-w-0">
                  <p className="truncate font-medium">{exercise.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {MUSCLE_LABEL[exercise.muscle]} · {exercise.equipment.replace("_", " ")}
                    {exercise.custom ? " · custom" : ""}
                  </p>
                </Link>
                <Button
                  size="sm"
                  variant={selected ? "default" : "outline"}
                  onClick={() =>
                    setPicked((current) =>
                      current.includes(exercise.id)
                        ? current.filter((id) => id !== exercise.id)
                        : [...current, exercise.id].slice(0, 12),
                    )
                  }
                >
                  {selected ? "Added" : "Add"}
                </Button>
              </div>
            );
          })}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Custom lift</CardTitle>
          <CardDescription>Use this when the gym has a machine the library does not name.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Lift name" />
          <select
            className="h-9 rounded-lg border border-input bg-transparent px-2 text-sm"
            value={customMuscle}
            onChange={(event) => setCustomMuscle(event.target.value as MuscleId)}
          >
            {MUSCLES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <select
            className="h-9 rounded-lg border border-input bg-transparent px-2 text-sm"
            value={equipment}
            onChange={(event) => setEquipment(event.target.value as Equipment)}
          >
            <option value="barbell">Barbell</option>
            <option value="dumbbell">Dumbbell</option>
            <option value="cable">Cable</option>
            <option value="machine">Machine</option>
            <option value="bodyweight">Bodyweight</option>
            <option value="ez_bar">EZ bar</option>
            <option value="smith">Smith</option>
          </select>
          <Input value={cues} onChange={(event) => setCues(event.target.value)} placeholder="Form cue" />
          {formError ? <p className="text-sm text-destructive md:col-span-2">{formError}</p> : null}
          <Button onClick={() => void saveCustom()} disabled={busy || !name.trim()}>
            Save lift
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
