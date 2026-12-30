"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusPanel } from "@/components/status-panel";
import { useTraining } from "@/components/training-provider";
import { api } from "@/lib/format";
import { MUSCLES } from "@/lib/muscles";
import type { AppSnapshot, Experience, MuscleId } from "@/lib/types";

export default function ProgramsPage() {
  const router = useRouter();
  const { snapshot, loading, error, refresh, setSnapshot } = useTraining();
  const [selected, setSelected] = useState<string | null>(null);
  const [weeks, setWeeks] = useState(5);
  const [experience, setExperience] = useState<Experience>("intermediate");
  const [priority, setPriority] = useState<MuscleId[]>([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const template = useMemo(
    () => snapshot?.templates.find((item) => item.id === selected) ?? snapshot?.templates[0],
    [snapshot, selected],
  );

  if (loading || error || !snapshot) {
    return <StatusPanel loading={loading} error={error} onRetry={() => void refresh()} />;
  }

  async function startBlock() {
    if (!template) return;
    setSaving(true);
    setFormError(null);
    try {
      const next = await api<AppSnapshot>("/api/mesocycles", {
        method: "POST",
        body: JSON.stringify({
          templateId: template.id,
          weeks,
          experience,
          priorityMuscles: priority,
        }),
      });
      setSnapshot(next);
      router.push("/");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not start the block.");
    } finally {
      setSaving(false);
    }
  }

  function toggleMuscle(id: MuscleId) {
    setPriority((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id].slice(0, 3)));
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs tracking-[0.18em] text-primary uppercase">Programs</p>
        <h1 className="font-heading text-4xl">Pick a split, then run the block</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Templates set the days and lifts. The mesocycle then decides sets, RIR, and weekly progression from your feedback.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {snapshot.templates.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSelected(item.id)}
            className={`rounded-2xl border p-4 text-left ${
              (selected ?? snapshot.templates[0].id) === item.id
                ? "border-primary bg-primary/10"
                : "border-white/10 bg-card"
            }`}
          >
            <p className="font-heading text-2xl">{item.name}</p>
            <p className="text-xs text-primary">
              {item.split} · {item.level}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">{item.summary}</p>
          </button>
        ))}
      </div>

      {template ? (
        <Card>
          <CardHeader>
            <CardTitle>Start {template.name}</CardTitle>
            <CardDescription>
              {snapshot.meso
                ? "Starting a new block closes the current one and any open workout."
                : "Week 1 starts near minimum effective volume, then climbs from your pump, soreness, and workload."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <label className="space-y-1 text-sm">
                Block length
                <select
                  className="h-9 w-full rounded-lg border border-input bg-transparent px-2"
                  value={weeks}
                  onChange={(event) => setWeeks(Number(event.target.value))}
                >
                  <option value={4}>4 weeks · 3 hard + deload</option>
                  <option value={5}>5 weeks · 4 hard + deload</option>
                  <option value={6}>6 weeks · 5 hard + deload</option>
                </select>
              </label>
              <label className="space-y-1 text-sm">
                Training age
                <select
                  className="h-9 w-full rounded-lg border border-input bg-transparent px-2"
                  value={experience}
                  onChange={(event) => setExperience(event.target.value as Experience)}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </label>
            </div>
            <div>
              <p className="mb-2 text-sm">Priority muscles, up to three</p>
              <div className="flex flex-wrap gap-2">
                {MUSCLES.map((muscle) => (
                  <button
                    key={muscle.id}
                    type="button"
                    onClick={() => toggleMuscle(muscle.id)}
                    className={`rounded-full px-3 py-1 text-xs ${
                      priority.includes(muscle.id) ? "bg-primary text-primary-foreground" : "bg-white/5"
                    }`}
                  >
                    {muscle.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              {template.days.map((day) => (
                <div key={day.name} className="rounded-xl bg-white/5 p-3">
                  <p className="font-medium">{day.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {day.exercises
                      .map((exercise) => snapshot.exercises.find((item) => item.id === exercise.exerciseId)?.name ?? exercise.exerciseId)
                      .join(" · ")}
                  </p>
                </div>
              ))}
            </div>
            {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
            <Button onClick={() => void startBlock()} disabled={saving}>
              {saving ? "Starting…" : "Start mesocycle"}
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
