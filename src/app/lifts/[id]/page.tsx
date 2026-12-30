"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useTraining } from "@/components/training-provider";
import { api, formatDate, formatWeight } from "@/lib/format";
import { MUSCLE_LABEL } from "@/lib/muscles";
import type { Exercise } from "@/lib/types";

type HistoryResponse = {
  exercise: Exercise;
  sets: { at: string; weight: number; reps: number; rir: number | null; dayName: string; e1rm: number }[];
};

export default function LiftDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { snapshot } = useTraining();
  const [data, setData] = useState<HistoryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void api<HistoryResponse>(`/api/exercises/${id}`)
      .then(setData)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load this lift."));
  }, [id]);

  if (error) {
    return (
      <div className="space-y-3">
        <p className="text-destructive">{error}</p>
        <Button nativeButton={false} variant="outline" render={<Link href="/lifts" />}>
          Back to lifts
        </Button>
      </div>
    );
  }

  if (!data) {
    return <p className="text-muted-foreground">Loading lift history…</p>;
  }

  const best = data.sets.reduce((max, set) => Math.max(max, set.e1rm), 0);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs tracking-[0.18em] text-primary uppercase">{MUSCLE_LABEL[data.exercise.muscle]}</p>
        <h1 className="font-heading text-4xl">{data.exercise.name}</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Form cues</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {data.exercise.cues.map((cue) => (
            <p key={cue} className="text-sm text-muted-foreground">
              {cue}
            </p>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>History</CardTitle>
          <CardDescription>
            {best ? `Best estimated 1RM ${Math.round(best)} ${snapshot?.profile.units ?? "lb"}` : "No completed sets yet."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {data.sets.length === 0 ? (
            <p className="text-sm text-muted-foreground">Log this lift in a workout and the sets will show up here.</p>
          ) : (
            data.sets.map((set, index) => (
              <div key={`${set.at}-${index}`} className="flex justify-between rounded-xl bg-white/5 px-3 py-2 text-sm">
                <span>
                  {formatWeight(set.weight, snapshot?.profile.units ?? "lb")} × {set.reps}
                  {set.rir != null ? ` @ ${set.rir} RIR` : ""}
                </span>
                <span className="text-muted-foreground">{formatDate(set.at)}</span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
