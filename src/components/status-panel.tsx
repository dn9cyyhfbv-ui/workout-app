"use client";

import { Button } from "@/components/ui/button";

export function StatusPanel({
  loading,
  error,
  onRetry,
}: {
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-white p-6">
        <p className="font-heading text-2xl">Loading the board</p>
        <p className="mt-2 text-sm text-muted-foreground">Pulling this week and your last sessions.</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="rounded-2xl border border-red-400/40 bg-white p-6">
        <p className="font-heading text-2xl">Could not load training</p>
        <p className="mt-2 text-sm text-muted-foreground">{error}</p>
        <Button className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }
  return null;
}
