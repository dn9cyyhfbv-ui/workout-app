"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusPanel } from "@/components/status-panel";
import { useTraining } from "@/components/training-provider";

export default function BlockPage() {
  const { snapshot, loading, error, refresh } = useTraining();

  if (loading || error || !snapshot) {
    return <StatusPanel loading={loading} error={error} onRetry={() => void refresh()} />;
  }

  if (!snapshot.meso) {
    return (
      <div className="space-y-4">
        <h1 className="font-heading text-4xl">No block running</h1>
        <p className="text-muted-foreground">Start a program and this page will show weekly RIR, volume, and landmarks.</p>
        <Button nativeButton={false} render={<Link href="/programs" />}>Choose a program</Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs tracking-[0.18em] text-primary uppercase">Mesocycle</p>
        <h1 className="font-heading text-4xl">{snapshot.meso.name}</h1>
        <p className="mt-2 text-muted-foreground">
          Week {snapshot.meso.currentWeek} of {snapshot.meso.weeks}. Effort tightens as the block goes on, then the last week deloads.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {snapshot.weekPlan.map((week) => (
          <Card key={week.week} className={week.week === snapshot.meso?.currentWeek ? "ring-primary" : ""}>
            <CardHeader>
              <CardTitle>Week {week.week}</CardTitle>
              <CardDescription>{week.label}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="font-heading text-3xl">{week.isDeload ? "Deload" : `${week.rir} RIR`}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Volume landmarks</CardTitle>
          <CardDescription>
            MV maintains, MEV is the growth floor, MAV is the productive range, MRV is the recovery ceiling. Direct sets only.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {snapshot.volume.map((row) => {
            const max = row.landmarks.mrv || 1;
            return (
              <div key={row.muscle}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span>
                    {row.label}
                    {row.priority ? " · priority" : ""}
                  </span>
                  <span className="text-muted-foreground">{row.weeklySets} sets</span>
                </div>
                <div className="relative h-3 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="absolute inset-y-0 left-0 bg-primary/80"
                    style={{ width: `${Math.min(100, (row.weeklySets / max) * 100)}%` }}
                  />
                  <span className="absolute inset-y-0 w-px bg-white/50" style={{ left: `${(row.landmarks.mev / max) * 100}%` }} />
                  <span className="absolute inset-y-0 w-px bg-white/30" style={{ left: `${(row.landmarks.mavHigh / max) * 100}%` }} />
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  MV {row.landmarks.mv} · MEV {row.landmarks.mev} · MAV {row.landmarks.mavLow}–{row.landmarks.mavHigh} · MRV {row.landmarks.mrv}
                </p>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Days in this split</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 md:grid-cols-2">
          {snapshot.meso.program.days.map((day) => (
            <div key={day.name} className="rounded-xl bg-white/5 p-3">
              <p className="font-medium">{day.name}</p>
              <p className="text-xs text-muted-foreground">{day.exercises.length} lifts</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
