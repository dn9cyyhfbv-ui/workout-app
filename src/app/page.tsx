"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InstallHint } from "@/components/install-hint";
import { StatusPanel } from "@/components/status-panel";
import { useTraining } from "@/components/training-provider";
import { api } from "@/lib/format";
import type { WorkoutSession } from "@/lib/types";

export default function TodayPage() {
  const router = useRouter();
  const { snapshot, loading, error, refresh, setSnapshot } = useTraining();
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  async function startWorkout() {
    setStarting(true);
    setStartError(null);
    try {
      const session = await api<WorkoutSession>("/api/sessions", { method: "POST", body: "{}" });
      if (snapshot) setSnapshot({ ...snapshot, activeSession: session });
      router.push("/workout");
    } catch (err) {
      setStartError(err instanceof Error ? err.message : "Could not start the workout.");
      setStarting(false);
    }
  }

  if (loading || error || !snapshot) {
    return <StatusPanel loading={loading} error={error} onRetry={() => void refresh()} />;
  }

  const week = snapshot.weekPlan.find((item) => item.week === snapshot.meso?.currentWeek);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs tracking-[0.18em] text-primary uppercase">Today</p>
        <h1 className="font-heading text-4xl md:text-5xl">
          {snapshot.activeSession
            ? "Workout in progress"
            : snapshot.nextDay
              ? snapshot.nextDay.name
              : snapshot.meso
                ? "Week complete"
                : "Start a block"}
        </h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Prescribe the week from volume landmarks and RIR, then log every set the way you would on the gym floor.
        </p>
      </div>

      <InstallHint />

      {snapshot.simulated ? (
        <p className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-muted-foreground">
          Local preview is using a simulated viewer, so this log is stored on this machine only.
        </p>
      ) : null}

      {!snapshot.meso ? (
        <Card>
          <CardHeader>
            <CardTitle>No mesocycle yet</CardTitle>
            <CardDescription>
              Choose a split, set the block length, and Meso will start you near minimum effective volume.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button nativeButton={false} render={<Link href="/programs" />}>Browse programs</Button>
            <Button nativeButton={false} variant="outline" render={<Link href="/lifts" />}>
              Open session
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>
                {snapshot.meso.name} · Week {snapshot.meso.currentWeek}
              </CardTitle>
              <CardDescription>
                {week?.isDeload
                  ? "Deload week. Volume and load come down so the next block starts fresh."
                  : `Target ${week?.rir ?? 2} RIR. ${week?.label}.`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {snapshot.activeSession ? (
                <div className="rounded-xl bg-white/5 p-4">
                  <p className="font-medium">{snapshot.activeSession.dayName}</p>
                  <p className="text-sm text-muted-foreground">
                    {snapshot.activeSession.exercises.length} lifts · resume where you left off
                  </p>
                  <Button nativeButton={false} className="mt-3" render={<Link href="/workout" />}>
                    Resume workout
                  </Button>
                </div>
              ) : snapshot.nextDay ? (
                <div className="rounded-xl bg-white/5 p-4">
                  <p className="font-medium">{snapshot.nextDay.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {snapshot.nextDay.exerciseCount} programmed lifts, with last session’s loads filled in when you have them.
                  </p>
                  <Button className="mt-3" onClick={() => void startWorkout()} disabled={starting}>
                    {starting ? "Starting…" : "Start workout"}
                  </Button>
                  {startError ? <p className="mt-2 text-sm text-destructive">{startError}</p> : null}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Every session this week is logged. The next week opens automatically after the last day.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>This week’s volume</CardTitle>
              <CardDescription>Direct sets against your landmarks.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {snapshot.volume.slice(0, 6).map((row) => {
                const pct = Math.min(100, Math.round((row.weeklySets / row.landmarks.mrv) * 100));
                return (
                  <div key={row.muscle}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span>
                        {row.label}
                        {row.priority ? " · priority" : ""}
                      </span>
                      <span className="text-muted-foreground">
                        {row.weeklySets} / MRV {row.landmarks.mrv}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
              <Button nativeButton={false} variant="outline" render={<Link href="/block" />}>
                Open the block
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {snapshot.history[0] ? (
        <Card>
          <CardHeader>
            <CardTitle>Last session</CardTitle>
            <CardDescription>
              {snapshot.history[0].dayName} · {snapshot.history[0].setCount} working{" "}
              {snapshot.history[0].setCount === 1 ? "set" : "sets"}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : null}
    </div>
  );
}
