"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusPanel } from "@/components/status-panel";
import { useTraining } from "@/components/training-provider";
import { formatDate, formatWeight } from "@/lib/format";

export default function HistoryPage() {
  const { snapshot, loading, error, refresh } = useTraining();

  if (loading || error || !snapshot) {
    return <StatusPanel loading={loading} error={error} onRetry={() => void refresh()} />;
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs tracking-[0.18em] text-primary uppercase">Log</p>
        <h1 className="font-heading text-4xl">Sessions and records</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Estimated 1RM</CardTitle>
          <CardDescription>Best Epley estimate from completed working sets.</CardDescription>
        </CardHeader>
        <CardContent>
          {snapshot.records.length === 0 ? (
            <p className="text-sm text-muted-foreground">Finish a workout and your first records will land here.</p>
          ) : (
            <div className="space-y-2">
              {snapshot.records.map((record) => (
                <div key={record.exerciseId} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2">
                  <div>
                    <p className="font-medium">{record.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatWeight(record.weight, snapshot.profile.units)} × {record.reps}
                    </p>
                  </div>
                  <p className="font-heading text-2xl">{Math.round(record.e1rm)}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Completed sessions</CardTitle>
        </CardHeader>
        <CardContent>
          {snapshot.history.length === 0 ? (
            <p className="text-sm text-muted-foreground">No sessions logged yet. Start today’s workout when you are ready.</p>
          ) : (
            <div className="space-y-2">
              {snapshot.history.map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2">
                  <div>
                    <p className="font-medium">
                      {item.dayName}
                      {item.isDeload ? " · deload" : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.week ? `Week ${item.week} · ` : ""}
                      {formatDate(item.completedAt ?? item.startedAt)}
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    <p>
                      {item.setCount} {item.setCount === 1 ? "set" : "sets"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {Math.round(item.volume)} {snapshot.profile.units} volume
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
