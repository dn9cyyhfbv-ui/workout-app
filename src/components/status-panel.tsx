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
      <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
        <p className="font-heading text-3xl">Loading the board</p>
        <p className="mt-2 text-sm text-zinc-400">Pulling this week and your last sessions.</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="rounded-3xl border border-red-400/40 bg-white/5 p-6">
        <p className="font-heading text-3xl">Could not load training</p>
        <p className="mt-2 text-sm text-zinc-400">{error}</p>
        <Button className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }
  return null;
}
