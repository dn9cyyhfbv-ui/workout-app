create table if not exists week_template (
  owner text not null,
  weekday integer not null,
  activity text,
  primary key (owner, weekday)
);

create table if not exists split_lifts (
  owner text not null,
  day_type text not null,
  exercise_ids jsonb not null default '[]'::jsonb,
  primary key (owner, day_type)
);

create table if not exists plan_days (
  owner text not null,
  day date not null,
  activity text,
  status text,
  primary key (owner, day)
);

create table if not exists day_logs (
  id text primary key,
  owner text not null,
  day date not null,
  activity text not null,
  effort text,
  miles double precision,
  pace_seconds integer,
  updated_at timestamptz not null default now(),
  unique (owner, day)
);

create index if not exists day_logs_owner_day_idx on day_logs (owner, day desc);

create table if not exists lift_entries (
  id text primary key,
  log_id text not null,
  exercise_id text not null,
  exercise_name text not null,
  weight double precision,
  sets integer,
  reps integer,
  effort text,
  sort_order integer not null default 0
);

create index if not exists lift_entries_log_idx on lift_entries (log_id, sort_order);
create index if not exists lift_entries_exercise_idx on lift_entries (exercise_id);
