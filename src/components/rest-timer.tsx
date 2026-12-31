"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

export function RestTimer() {
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const minutes = Math.floor(seconds / 60);
  const rest = String(seconds % 60).padStart(2, "0");

  return (
    <section className="rounded-3xl border border-white/10 bg-black/30 p-4">
      <p className="text-xs tracking-[0.18em] text-amber-300 uppercase">Rest</p>
      <p className="font-heading text-6xl leading-none">
        {minutes}:{rest}
      </p>
      <p className="mt-2 text-sm text-zinc-400">Start this when a set ends. It counts how long you wait.</p>
      <div className="mt-3 flex gap-2">
        <Button type="button" onClick={() => setRunning((value) => !value)}>
          {running ? "Pause" : seconds > 0 ? "Resume" : "Start rest"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setRunning(false);
            setSeconds(0);
          }}
        >
          Reset
        </Button>
      </div>
    </section>
  );
}
