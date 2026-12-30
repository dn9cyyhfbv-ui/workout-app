"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusPanel } from "@/components/status-panel";
import { useTraining } from "@/components/training-provider";
import { api } from "@/lib/format";
import type { AppSnapshot, Experience, Units } from "@/lib/types";

export default function SettingsPage() {
  const { snapshot, loading, error, refresh, setSnapshot } = useTraining();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (loading || error || !snapshot) {
    return <StatusPanel loading={loading} error={error} onRetry={() => void refresh()} />;
  }

  async function save(patch: { units?: Units; experience?: Experience }) {
    setSaving(true);
    setMessage(null);
    try {
      const next = await api<AppSnapshot>("/api/profile", {
        method: "POST",
        body: JSON.stringify(patch),
      });
      setSnapshot(next);
      setMessage("Saved.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs tracking-[0.18em] text-primary uppercase">Settings</p>
        <h1 className="font-heading text-4xl">Units and training age</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>iPhone</CardTitle>
          <CardDescription>
            Open Meso in Safari, tap Share, then Add to Home Screen. It launches full screen from the icon.
          </CardDescription>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Load units</CardTitle>
          <CardDescription>Used for suggested jumps and the log.</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Button
            variant={snapshot.profile.units === "lb" ? "default" : "outline"}
            disabled={saving}
            onClick={() => void save({ units: "lb" })}
          >
            Pounds
          </Button>
          <Button
            variant={snapshot.profile.units === "kg" ? "default" : "outline"}
            disabled={saving}
            onClick={() => void save({ units: "kg" })}
          >
            Kilograms
          </Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Training age</CardTitle>
          <CardDescription>This scales starting volume landmarks for the next block.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {(["beginner", "intermediate", "advanced"] as Experience[]).map((level) => (
            <Button
              key={level}
              variant={snapshot.profile.experience === level ? "default" : "outline"}
              disabled={saving}
              onClick={() => void save({ experience: level })}
            >
              {level}
            </Button>
          ))}
        </CardContent>
      </Card>
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
    </div>
  );
}
