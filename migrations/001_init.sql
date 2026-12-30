create table if not exists profiles (
  owner text primary key,
  units text not null default 'lb',
  experience text not null default 'intermediate',
  display_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists mesocycles (
  id text primary key,
  owner text not null,
  name text not null,
  template_id text not null,
  weeks integer not null,
  current_week integer not null default 1,
  status text not null default 'active',
  experience text not null,
  priority_muscles jsonb not null default '[]'::jsonb,
  program jsonb not null,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists mesocycles_owner_status_idx on mesocycles (owner, status);

create table if not exists sessions (
  id text primary key,
  owner text not null,
  meso_id text,
  week integer not null,
  day_index integer not null,
  day_name text not null,
  status text not null default 'in_progress',
  is_deload boolean not null default false,
  target_rir integer not null default 2,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  notes text not null default ''
);

create index if not exists sessions_owner_started_idx on sessions (owner, started_at desc);
create index if not exists sessions_meso_idx on sessions (meso_id, week, day_index);

create table if not exists session_exercises (
  id text primary key,
  session_id text not null,
  exercise_id text not null,
  sort_order integer not null,
  muscle text not null,
  technique text not null default 'straight',
  rest_seconds integer not null default 120,
  target_sets integer not null,
  rep_min integer not null,
  rep_max integer not null,
  suggested_weight double precision,
  notes text not null default ''
);

create index if not exists session_exercises_session_idx on session_exercises (session_id, sort_order);

create table if not exists logged_sets (
  id text primary key,
  session_exercise_id text not null,
  set_index integer not null,
  weight double precision,
  reps integer,
  rir integer,
  completed boolean not null default false,
  is_warmup boolean not null default false,
  drop_weight double precision,
  drop_reps integer,
  rest_pause_reps integer
);

create index if not exists logged_sets_exercise_idx on logged_sets (session_exercise_id, set_index);

create table if not exists muscle_feedback (
  id text primary key,
  session_id text not null,
  owner text not null,
  muscle text not null,
  pump integer not null,
  soreness integer not null,
  workload integer not null,
  joint_pain integer not null default 0
);

create index if not exists muscle_feedback_owner_idx on muscle_feedback (owner, muscle);

create table if not exists exercise_progress (
  owner text not null,
  exercise_id text not null,
  last_weight double precision,
  last_reps integer,
  last_rir integer,
  target_sets integer,
  updated_at timestamptz not null default now(),
  primary key (owner, exercise_id)
);

create table if not exists muscle_volume (
  owner text not null,
  meso_id text not null,
  muscle text not null,
  weekly_sets integer not null,
  primary key (owner, meso_id, muscle)
);

create table if not exists custom_exercises (
  id text primary key,
  owner text not null,
  name text not null,
  muscle text not null,
  equipment text not null,
  cues text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists custom_exercises_owner_idx on custom_exercises (owner);
