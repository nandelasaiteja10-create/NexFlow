-- NEXFLOW — Production PostgreSQL Schema for Supabase
-- Run this script in your Supabase Dashboard -> SQL Editor

create extension if not exists "pgcrypto";

-- ============================================================
-- 1. User Profiles (strictly tied to auth.users by UUID)
--    No plain-text passwords stored here — Supabase Auth handles credentials.
--    No automatic merging based only on matching email addresses.
-- ============================================================
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  avatar_url text,
  auth_provider text not null default 'email'
    check (auth_provider in ('email','google','linkedin_oidc','facebook')),
  company text not null default 'NEXFLOW Workspace',
  department text not null default 'Operations'
    check (department in ('Engineering','Operations','Marketing','Sales','Finance','HR')),
  role text not null default 'employee'
    check (role in ('admin','finance','employee')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keep updated_at current on every update
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_user_profiles_updated_at on public.user_profiles;
create trigger set_user_profiles_updated_at
  before update on public.user_profiles
  for each row execute procedure public.set_updated_at();

-- Auto-initialize user_profiles on any new Supabase Auth user (email or OAuth)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_provider text;
  v_name text;
  v_avatar text;
begin
  v_provider := coalesce(new.raw_app_meta_data->>'provider', 'email');
  if v_provider not in ('email','google','linkedin_oidc','facebook') then
    v_provider := 'email';
  end if;

  v_name := coalesce(
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'name',
    split_part(coalesce(new.email, 'user'), '@', 1)
  );

  v_avatar := coalesce(
    new.raw_user_meta_data->>'avatar_url',
    new.raw_user_meta_data->>'picture'
  );

  insert into public.user_profiles (id, full_name, email, avatar_url, auth_provider, company, department, role)
  values (
    new.id,
    v_name,
    coalesce(new.email, ''),
    v_avatar,
    v_provider,
    coalesce(new.raw_user_meta_data->>'company', 'NEXFLOW Workspace'),
    coalesce(new.raw_user_meta_data->>'department', 'Operations'),
    coalesce(new.raw_user_meta_data->>'role', 'employee')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Enable Row Level Security on user_profiles (users access ONLY their own row!)
alter table public.user_profiles enable row level security;

drop policy if exists "Users can read own user_profile" on public.user_profiles;
create policy "Users can read own user_profile" on public.user_profiles
  for select using (auth.uid() = id);

drop policy if exists "Users can insert own user_profile" on public.user_profiles;
create policy "Users can insert own user_profile" on public.user_profiles
  for insert with check (auth.uid() = id);

drop policy if exists "Users can update own user_profile" on public.user_profiles;
create policy "Users can update own user_profile" on public.user_profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id);

-- ============================================================
-- 2. Business Workflow Tables
-- ============================================================
create table if not exists public.invoices (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  vendor text not null,
  vendor_email text not null default '',
  department text not null,
  amount numeric(12,2) not null default 0,
  tax numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  issue_date date not null default current_date,
  due_date date not null default (current_date + 30),
  status text not null default 'pending'
    check (status in ('pending','approved','paid','flagged','rejected','overdue')),
  po_ref text,
  ocr_confidence numeric(5,2) not null default 95.0,
  duplicate_of text,
  duplicate_score numeric(5,2),
  ai_summary text not null default '',
  line_items jsonb not null default '[]'::jsonb,
  paid_date date,
  approved_by text,
  source text not null default 'manual',
  created_at timestamptz not null default now()
);

create table if not exists public.leave_requests (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  employee_name text not null,
  employee_id text not null,
  department text not null,
  type text not null check (type in ('Annual','Sick','Personal','Parental')),
  start_date date not null,
  end_date date not null,
  days integer not null check (days > 0),
  reason text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  balance_remaining integer not null default 14,
  team_overlap text,
  ai_recommendation text not null default 'approve',
  ai_note text not null default '',
  reviewed_by text,
  submitted_at date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.purchase_orders (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  vendor text not null,
  item text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  total numeric(12,2) not null,
  department text not null,
  requested_by text not null,
  status text not null default 'pending'
    check (status in ('draft','pending','approved','fulfilled','rejected')),
  budget_remaining numeric(12,2) not null default 25000,
  expected_delivery date not null default (current_date + 10),
  ai_risk_score text not null default 'Low' check (ai_risk_score in ('Low','Medium','High')),
  approved_by text,
  created_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id text primary key,
  customer text not null,
  company text not null,
  email text not null,
  subject text not null,
  message text not null,
  category text not null check (category in ('Billing','Technical','Account','Shipping','Refund')),
  priority text not null check (priority in ('Low','Medium','High','Urgent')),
  sentiment text not null check (sentiment in ('Positive','Neutral','Frustrated')),
  status text not null default 'open' check (status in ('open','in_progress','escalated','resolved')),
  sla_minutes_left integer not null default 120,
  ai_draft_reply text not null default '',
  ai_confidence integer not null default 92,
  last_reply text,
  resolved_by text,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id text primary key,
  invoice_id text references public.invoices(id) on delete set null,
  vendor text not null,
  amount numeric(12,2) not null,
  method text not null,
  date date not null default current_date,
  status text not null check (status in ('Settled','Processing','Scheduled','Blocked')),
  reference text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  timestamp timestamptz not null default now(),
  actor text not null,
  role text not null,
  channel text not null,
  action text not null,
  target text not null,
  department text,
  outcome text not null check (outcome in ('executed','denied','flagged','drafted','reverted')),
  details text not null default ''
);

-- Enable RLS on workflow tables
alter table public.invoices enable row level security;
alter table public.leave_requests enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.support_tickets enable row level security;
alter table public.payments enable row level security;
alter table public.audit_logs enable row level security;

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.user_profiles where id = auth.uid();
$$;

drop policy if exists "Authenticated users read invoices" on public.invoices;
create policy "Authenticated users read invoices" on public.invoices
  for select using (auth.role() = 'authenticated');
drop policy if exists "Authenticated users insert invoices" on public.invoices;
create policy "Authenticated users insert invoices" on public.invoices
  for insert with check (auth.role() = 'authenticated');
drop policy if exists "Admin or Finance update invoices" on public.invoices;
create policy "Admin or Finance update invoices" on public.invoices
  for update using (public.current_user_role() in ('admin','finance'));

drop policy if exists "Authenticated users read leave" on public.leave_requests;
create policy "Authenticated users read leave" on public.leave_requests
  for select using (auth.role() = 'authenticated');
drop policy if exists "Authenticated users submit leave" on public.leave_requests;
create policy "Authenticated users submit leave" on public.leave_requests
  for insert with check (auth.role() = 'authenticated');
drop policy if exists "Admin updates leave" on public.leave_requests;
create policy "Admin updates leave" on public.leave_requests
  for update using (public.current_user_role() = 'admin');

drop policy if exists "Authenticated users read POs" on public.purchase_orders;
create policy "Authenticated users read POs" on public.purchase_orders
  for select using (auth.role() = 'authenticated');
drop policy if exists "Authenticated users create POs" on public.purchase_orders;
create policy "Authenticated users create POs" on public.purchase_orders
  for insert with check (auth.role() = 'authenticated');
drop policy if exists "Admin or Finance update POs" on public.purchase_orders;
create policy "Admin or Finance update POs" on public.purchase_orders
  for update using (public.current_user_role() in ('admin','finance'));

drop policy if exists "Authenticated users manage tickets" on public.support_tickets;
create policy "Authenticated users manage tickets" on public.support_tickets
  for all using (auth.role() = 'authenticated');

drop policy if exists "Authenticated users read payments" on public.payments;
create policy "Authenticated users read payments" on public.payments
  for select using (auth.role() = 'authenticated');
drop policy if exists "Admin or Finance insert payments" on public.payments;
create policy "Admin or Finance insert payments" on public.payments
  for insert with check (public.current_user_role() in ('admin','finance'));

drop policy if exists "Authenticated users append audit logs" on public.audit_logs;
create policy "Authenticated users append audit logs" on public.audit_logs
  for insert with check (auth.role() = 'authenticated');
drop policy if exists "Admin or Finance read audit logs" on public.audit_logs;
create policy "Admin or Finance read audit logs" on public.audit_logs
  for select using (public.current_user_role() in ('admin','finance'));

-- Enable Supabase Realtime safely
do $$
declare
  tbl text;
begin
  foreach tbl in array array['user_profiles','invoices','leave_requests','purchase_orders','support_tickets','audit_logs'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end;
$$;
