-- =====================================================================
-- WorkPol backend schema. Run ONCE in Supabase: SQL Editor > New query > paste > Run
-- Safe to re-run? No - run it once on a fresh project.
-- =====================================================================

-- ---------- tables ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'worker' check (role in ('worker','agency')),
  full_name text,
  phone text,
  age_group text check (age_group in ('under26','26plus')),
  documents text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.agencies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid unique references public.profiles(id) on delete cascade,  -- null = demo/placeholder agency
  name text not null,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.jobs (
  id bigint generated always as identity primary key,
  agency_id uuid not null references public.agencies(id) on delete cascade,
  title text not null,
  industry text not null,
  industry_icon text,
  region text not null,
  city text not null,
  schedule text,
  start_text text,
  pay_u26 numeric(6,2) not null check (pay_u26 > 0),
  pay_26 numeric(6,2) not null check (pay_26 > 0),
  contract text,
  accommodation boolean not null default false,
  accommodation_note text,
  gender text default 'Any gender',
  docs text[] not null default '{}',
  description text,
  highlights text[] not null default '{}',
  urgent boolean not null default false,
  featured boolean not null default false,
  status text not null default 'active' check (status in ('active','closed')),
  views integer not null default 0,
  applicants integer not null default 0,
  created_at timestamptz not null default now()
);
create index jobs_status_idx on public.jobs(status, created_at desc);
create index jobs_agency_idx on public.jobs(agency_id);

create table public.applications (
  id bigint generated always as identity primary key,
  job_id bigint not null references public.jobs(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'new' check (status in ('new','viewed','shortlisted','rejected','hired')),
  message text,
  created_at timestamptz not null default now(),
  unique (job_id, worker_id)
);
create index applications_worker_idx on public.applications(worker_id);

create table public.saved_jobs (
  worker_id uuid not null references public.profiles(id) on delete cascade,
  job_id bigint not null references public.jobs(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (worker_id, job_id)
);

create table public.swipes (
  worker_id uuid not null references public.profiles(id) on delete cascade,
  job_id bigint not null references public.jobs(id) on delete cascade,
  action text not null check (action in ('like','pass','save','apply')),
  created_at timestamptz not null default now(),
  primary key (worker_id, job_id)
);

create table public.alerts (
  id bigint generated always as identity primary key,
  worker_id uuid not null references public.profiles(id) on delete cascade,
  keyword text not null default '',
  region text not null default 'Any region',
  industry text not null default 'Any industry',
  created_at timestamptz not null default now()
);

-- ---------- create profile (+ agency) automatically when someone signs up ----------
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare r text;
begin
  r := case when new.raw_user_meta_data->>'role' = 'agency' then 'agency' else 'worker' end;
  insert into public.profiles (id, role, full_name, phone, age_group)
  values (new.id, r, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone',
          nullif(new.raw_user_meta_data->>'age_group', ''));
  if r = 'agency' then
    insert into public.agencies (owner_id, name)
    values (new.id, coalesce(nullif(new.raw_user_meta_data->>'agency_name', ''), 'My Agency'));
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- protect fields that only YOU (SQL editor / dashboard) may change ----------
-- agencies.verified, jobs.featured, jobs.views, jobs.applicants can't be changed from the app
create function public.protect_agency_fields() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null then
    if tg_op = 'INSERT' then new.verified := false;
    else new.verified := old.verified; new.owner_id := old.owner_id; end if;
  end if;
  return new;
end $$;
create trigger protect_agency before insert or update on public.agencies
  for each row execute function public.protect_agency_fields();

create function public.protect_job_fields() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and coalesce(current_setting('app.bypass', true), '') <> '1' then
    if tg_op = 'INSERT' then
      new.featured := false; new.views := 0; new.applicants := 0;
    else
      new.featured := old.featured; new.views := old.views; new.applicants := old.applicants; new.agency_id := old.agency_id;
    end if;
  end if;
  return new;
end $$;
create trigger protect_job before insert or update on public.jobs
  for each row execute function public.protect_job_fields();

-- keep jobs.applicants in sync
create function public.bump_applicants() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform set_config('app.bypass', '1', true);
  update public.jobs set applicants = applicants + 1 where id = new.job_id;
  perform set_config('app.bypass', '', true);
  return new;
end $$;
create trigger applications_bump after insert on public.applications
  for each row execute function public.bump_applicants();

-- count a view (anyone can call it; only increments)
create function public.increment_job_views(p_job_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('app.bypass', '1', true);
  update public.jobs set views = views + 1 where id = p_job_id and status = 'active';
  perform set_config('app.bypass', '', true);
end $$;
grant execute on function public.increment_job_views(bigint) to anon, authenticated;

-- let a user delete their own account (required by app stores)
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------- Row Level Security (who can see / change what) ----------
alter table public.profiles enable row level security;
alter table public.agencies enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;
alter table public.saved_jobs enable row level security;
alter table public.swipes enable row level security;
alter table public.alerts enable row level security;

-- helper checks (security definer = they read the tables without triggering RLS again, which avoids loops)
create function public.is_worker() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'worker') $$;
create function public.job_is_active(p_job bigint) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.jobs where id = p_job and status = 'active') $$;
create function public.owns_job(p_job bigint) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.jobs j join public.agencies g on g.id = j.agency_id where j.id = p_job and g.owner_id = auth.uid()) $$;
create function public.agency_sees_worker(p_worker uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.applications a join public.jobs j on j.id = a.job_id join public.agencies g on g.id = j.agency_id
                 where a.worker_id = p_worker and g.owner_id = auth.uid()) $$;
grant execute on function public.is_worker(), public.job_is_active(bigint), public.owns_job(bigint), public.agency_sees_worker(uuid) to authenticated;

-- profiles: you see/edit your own; an agency sees the profiles of people who applied to its jobs
create policy profiles_self_select on public.profiles for select using (id = auth.uid());
create policy profiles_agency_select on public.profiles for select using (public.agency_sees_worker(id));
create policy profiles_self_update on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- agencies: names are public; owners edit their own
create policy agencies_read on public.agencies for select using (true);
create policy agencies_update on public.agencies for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- jobs: everyone sees active jobs; owners see all their own and manage them
create policy jobs_read on public.jobs for select using (
  status = 'active' or exists (select 1 from public.agencies g where g.id = jobs.agency_id and g.owner_id = auth.uid()));
create policy jobs_insert on public.jobs for insert with check (
  exists (select 1 from public.agencies g where g.id = agency_id and g.owner_id = auth.uid()));
create policy jobs_update on public.jobs for update using (
  exists (select 1 from public.agencies g where g.id = jobs.agency_id and g.owner_id = auth.uid()));
create policy jobs_delete on public.jobs for delete using (
  exists (select 1 from public.agencies g where g.id = jobs.agency_id and g.owner_id = auth.uid()));

-- applications: workers create/read their own; the job's agency reads and updates status
create policy apps_worker_insert on public.applications for insert with check (
  worker_id = auth.uid() and public.is_worker() and public.job_is_active(job_id));
create policy apps_worker_select on public.applications for select using (worker_id = auth.uid());
create policy apps_agency_select on public.applications for select using (public.owns_job(job_id));
create policy apps_agency_update on public.applications for update using (public.owns_job(job_id));

-- saved_jobs / swipes / alerts: strictly private to the owner
create policy saved_all on public.saved_jobs for all using (worker_id = auth.uid()) with check (worker_id = auth.uid());
create policy swipes_all on public.swipes for all using (worker_id = auth.uid()) with check (worker_id = auth.uid());
create policy alerts_all on public.alerts for all using (worker_id = auth.uid()) with check (worker_id = auth.uid());
