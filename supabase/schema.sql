-- Quizora: paste this into Supabase → SQL Editor → New query → Run.
create table if not exists public.games (
  id            text primary key,
  created_at    timestamptz not null default now(),
  host_id       text not null,
  host_name     text not null,
  guest_id      text,
  guest_name    text,
  settings      jsonb not null,
  offered       jsonb not null,
  host_veto     text,
  guest_veto    text,
  rounds        jsonb,
  host_results  jsonb not null default '{}'::jsonb,
  guest_results jsonb not null default '{}'::jsonb
);

alter table public.games enable row level security;

-- MVP: no logins, anyone with the code can read/join/update a game.
drop policy if exists "games read" on public.games;
drop policy if exists "games insert" on public.games;
drop policy if exists "games update" on public.games;
create policy "games read"   on public.games for select using (true);
create policy "games insert" on public.games for insert with check (true);
create policy "games update" on public.games for update using (true);

-- Live updates when the opponent joins or finishes a round.
do $$ begin
  alter publication supabase_realtime add table public.games;
exception when duplicate_object then null; end $$;

-- Player profiles (added later): one row per nickname, shared across devices.
create table if not exists public.players (
  id         text primary key,
  name       text not null,
  name_key   text not null unique,
  created_at timestamptz not null default now(),
  last_seen  timestamptz not null default now()
);
alter table public.players enable row level security;
drop policy if exists "players read" on public.players;
drop policy if exists "players insert" on public.players;
drop policy if exists "players update" on public.players;
create policy "players read"   on public.players for select using (true);
create policy "players insert" on public.players for insert with check (true);
create policy "players update" on public.players for update using (true);

-- Review mode (added later): keep/remove votes and notes on single questions.
create table if not exists public.feedback (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  player_id   text,
  player_name text,
  game        text not null,            -- game type, e.g. 'flags'
  category    text,                     -- category id, e.g. 'bk-flags'
  item        text not null,            -- stable question id, e.g. 'flags:fra'
  verdict     text not null check (verdict in ('keep', 'remove')),
  note        text check (char_length(note) <= 500),
  lang        text,
  question    jsonb                     -- what the player saw, for context
);
create index if not exists feedback_item on public.feedback (item);
alter table public.feedback enable row level security;
drop policy if exists "feedback read" on public.feedback;
drop policy if exists "feedback insert" on public.feedback;
create policy "feedback read"   on public.feedback for select using (true);
create policy "feedback insert" on public.feedback for insert with check (true);
-- Synced duels use Realtime broadcast channels (duel-<game id>) and need no table.
