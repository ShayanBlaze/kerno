  -- Kerno cloud progress sync schema (idempotent)

  create table if not exists public.profiles (
    id uuid primary key references auth.users on delete cascade,
    display_name text,
    xp integer not null default 0,
    streak_days integer not null default 0,
    last_active_date date,
    current_objective_id text not null default '103.1',
    updated_at timestamptz not null default now()
  );

  create table if not exists public.objective_progress (
    user_id uuid not null references auth.users on delete cascade,
    objective_id text not null,
    lesson_done boolean not null default false,
    lab_done boolean not null default false,
    flashcards_done boolean not null default false,
    interview_done boolean not null default false,
    completed_at timestamptz,
    xp_earned integer not null default 0,
    completed_mission_ids text[] not null default '{}',
    best_accuracy integer,
    updated_at timestamptz not null default now(),
    primary key (user_id, objective_id)
  );

  create table if not exists public.flashcard_state (
    user_id uuid not null references auth.users on delete cascade,
    card_id text not null,
    objective_id text not null,
    status text not null check (status in ('new', 'review', 'mastered')),
    next_review_at timestamptz,
    updated_at timestamptz not null default now(),
    primary key (user_id, card_id)
  );

  create table if not exists public.xp_logs (
    id bigint generated always as identity primary key,
    user_id uuid not null references auth.users on delete cascade,
    amount integer not null,
    source text not null,
    objective_id text,
    created_at timestamptz not null default now()
  );

  alter table public.profiles enable row level security;
  alter table public.objective_progress enable row level security;
  alter table public.flashcard_state enable row level security;
  alter table public.xp_logs enable row level security;

  drop policy if exists "profiles_select_own" on public.profiles;
  create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
  drop policy if exists "profiles_insert_own" on public.profiles;
  create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
  drop policy if exists "profiles_update_own" on public.profiles;
  create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
  drop policy if exists "profiles_delete_own" on public.profiles;
  create policy "profiles_delete_own" on public.profiles for delete using (auth.uid() = id);

  drop policy if exists "objective_progress_select_own" on public.objective_progress;
  create policy "objective_progress_select_own" on public.objective_progress for select using (auth.uid() = user_id);
  drop policy if exists "objective_progress_insert_own" on public.objective_progress;
  create policy "objective_progress_insert_own" on public.objective_progress for insert with check (auth.uid() = user_id);
  drop policy if exists "objective_progress_update_own" on public.objective_progress;
  create policy "objective_progress_update_own" on public.objective_progress for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
  drop policy if exists "objective_progress_delete_own" on public.objective_progress;
  create policy "objective_progress_delete_own" on public.objective_progress for delete using (auth.uid() = user_id);

  drop policy if exists "flashcard_state_select_own" on public.flashcard_state;
  create policy "flashcard_state_select_own" on public.flashcard_state for select using (auth.uid() = user_id);
  drop policy if exists "flashcard_state_insert_own" on public.flashcard_state;
  create policy "flashcard_state_insert_own" on public.flashcard_state for insert with check (auth.uid() = user_id);
  drop policy if exists "flashcard_state_update_own" on public.flashcard_state;
  create policy "flashcard_state_update_own" on public.flashcard_state for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
  drop policy if exists "flashcard_state_delete_own" on public.flashcard_state;
  create policy "flashcard_state_delete_own" on public.flashcard_state for delete using (auth.uid() = user_id);

  drop policy if exists "xp_logs_select_own" on public.xp_logs;
  create policy "xp_logs_select_own" on public.xp_logs for select using (auth.uid() = user_id);
  drop policy if exists "xp_logs_insert_own" on public.xp_logs;
  create policy "xp_logs_insert_own" on public.xp_logs for insert with check (auth.uid() = user_id);
  drop policy if exists "xp_logs_update_own" on public.xp_logs;
  create policy "xp_logs_update_own" on public.xp_logs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
  drop policy if exists "xp_logs_delete_own" on public.xp_logs;
  create policy "xp_logs_delete_own" on public.xp_logs for delete using (auth.uid() = user_id);

  create or replace function public.handle_new_user()
  returns trigger
  language plpgsql
  security definer
  set search_path = ''
  as $$
  begin
    insert into public.profiles (id, display_name)
    values (new.id, new.raw_user_meta_data ->> 'display_name')
    on conflict (id) do nothing;
    return new;
  end;
  $$;

  drop trigger if exists on_auth_user_created on auth.users;
  create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();
