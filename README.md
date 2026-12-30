# Meso

Meso is a workout tracker that runs a hypertrophy mesocycle and logs the session on the gym floor.

It combines two training styles:

- Mesocycles with RIR targets, volume landmarks (MV, MEV, MAV, MRV), pump / soreness / workload feedback, and a deload week.
- Programmed splits, rest timers, form cues, drop sets, rest-pause, exercise history, and estimated 1RM records.

## Run locally

```bash
npm install
npm run dev
```

The dev server listens on [http://127.0.0.1:43147](http://127.0.0.1:43147).

## iPhone

Meso is a home-screen web app. After it is published, open the link in Safari, tap Share, then Add to Home Screen. It launches full screen with the Meso icon.

Local data lives in `.pglite/`. When `DATABASE_URL` is set, the app uses Postgres instead.

## How a block works

1. Pick a split on Programs and start a 4, 5, or 6 week mesocycle.
2. Week 1 starts near minimum effective volume. Target RIR tightens as the weeks go on.
3. Log sets with load, reps, and RIR. The rest timer starts when you mark a set done.
4. After the session, rate pump, soreness, workload, and joint pain. Easy recovery adds sets. Lingering soreness or pain pulls volume back.
5. The last week is a deload: fewer sets, easier RIR, and small isolation work for traps and forearms comes off the card.
