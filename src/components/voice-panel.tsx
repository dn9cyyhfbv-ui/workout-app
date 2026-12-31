"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function VoicePanel({
  hint,
  onHeard,
}: {
  hint: string;
  onHeard: (text: string) => void;
}) {
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [error, setError] = useState<string | null>(null);

  function start() {
    const speechWindow = window as SpeechWindow;
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setError("This browser cannot hear voice commands. Type the same sentence below.");
      return;
    }
    const recognition = new Recognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript ?? "";
      setHeard(text);
      if (text) onHeard(text);
    };
    recognition.onerror = () => {
      setError("Could not hear that. Try again, or type it.");
      setListening(false);
    };
    recognition.onend = () => setListening(false);
    setError(null);
    setListening(true);
    recognition.start();
  }

  return (
    <section className="rounded-3xl border border-amber-300/20 bg-amber-300/8 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-heading text-2xl">Say it</p>
          <p className="mt-1 text-sm text-zinc-300">{hint}</p>
        </div>
        <Button type="button" onClick={start} disabled={listening}>
          {listening ? "Listening…" : "Talk"}
        </Button>
      </div>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (heard.trim()) onHeard(heard.trim());
        }}
      >
        <input
          value={heard}
          onChange={(event) => setHeard(event.target.value)}
          placeholder="Or type: bench press 185, 3 sets of 8, hard"
          className="h-11 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 text-sm"
        />
        <Button type="submit" variant="outline">
          Use
        </Button>
      </form>
      {error ? <p className="mt-2 text-sm text-red-300">{error}</p> : null}
    </section>
  );
}
