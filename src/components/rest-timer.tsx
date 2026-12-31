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
    <section className="timer rounded-2xl border border-border bg-white p-4">
      <p className="text-xs tracking-[0.18em] text-primary uppercase">Rest</p>
      <p className="font-heading text-3xl leading-none">
        {minutes}:{rest}
      </p>
      <div className="flex gap-2">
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
