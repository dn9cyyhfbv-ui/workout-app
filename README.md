# Outwork

Outwork is a simple training board. The point is to lift more than last time.

## Use it

1. On the board, set your usual week and put lifts on Upper, Lower, Push, Pull, Chest, and Back.
2. Each day shows the activity. Change it from the dropdown if the day is different.
3. Mark the day green when it is done, or red when it is missed.
4. Open the session to log the work. Lifting days take the exercise, weight, sets, reps, and easy / medium / hard. Runs take miles, pace, and effort. Soccer takes effort only.
5. Each week shows total weight lifted and total miles run.

Voice can fill the same fields. On a lifting day, the rest timer counts how long you wait between sets.

## Run locally

```bash
npm install
npm run dev
```

The dev server listens on [http://127.0.0.1:43147](http://127.0.0.1:43147).

Local data lives in `.pglite/`. When `DATABASE_URL` is set, the app uses Postgres instead.

## iPhone

After it is published, open the link in Safari, tap Share, then Add to Home Screen.
