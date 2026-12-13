-- Reno Portfolio v2 — run this entire script in Supabase SQL Editor.
-- Before enabling admin access, replace the example email in the final INSERT.

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz not null default now()
);

create or replace function public.is_portfolio_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users au
    where lower(au.email) = lower(coalesce(auth.jwt() ->> 'email',''))
  );
$$;

revoke all on function public.is_portfolio_admin() from public;
grant execute on function public.is_portfolio_admin() to authenticated;

create table if not exists public.site_profile (
  id integer primary key default 1 check (id = 1),
  display_name text not null default 'Reno',
  headline text not null default 'Web Developer & Digital Creator',
  bio text not null default '',
  contact_email text not null default '',
  avatar_url text,
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default '',
  description text not null default '',
  project_url text,
  image_url text,
  tags text[] not null default '{}',
  published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  category text not null,
  message text not null,
  status text not null default 'new' check (status in ('new','read','done')),
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
alter table public.site_profile enable row level security;
alter table public.projects enable row level security;
alter table public.requests enable row level security;

-- Only admins can read the allowlist; browser clients cannot add or remove admins.
drop policy if exists "Admins can read admin allowlist" on public.admin_users;
create policy "Admins can read admin allowlist" on public.admin_users
for select to authenticated using (public.is_portfolio_admin());

drop policy if exists "Public can read profile" on public.site_profile;
create policy "Public can read profile" on public.site_profile
for select to anon, authenticated using (true);
drop policy if exists "Admins manage profile" on public.site_profile;
create policy "Admins manage profile" on public.site_profile
for all to authenticated using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());

drop policy if exists "Public can read published projects" on public.projects;
create policy "Public can read published projects" on public.projects
for select to anon, authenticated using (published = true or public.is_portfolio_admin());
drop policy if exists "Admins manage projects" on public.projects;
create policy "Admins manage projects" on public.projects
for all to authenticated using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());

-- Requests are inserted only by the Vercel API using the service-role key.
-- Authenticated admins can read/update/delete them from the dashboard.
drop policy if exists "Admins manage requests" on public.requests;
create policy "Admins manage requests" on public.requests
for all to authenticated using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());

insert into public.site_profile (id,display_name,headline)
values (1,'Reno','Web Developer & Digital Creator')
on conflict (id) do nothing;

-- IMPORTANT: replace with the exact Google account email that owns this portfolio.
insert into public.admin_users(email)
values ('replace-with-your-google-email@gmail.com')
on conflict (email) do nothing;

-- Storage bucket: public image URLs, admin-only upload/update/delete.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('portfolio','portfolio',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists "Public can view portfolio images" on storage.objects;
create policy "Public can view portfolio images" on storage.objects
for select to anon, authenticated using (bucket_id='portfolio');

drop policy if exists "Admins upload portfolio images" on storage.objects;
create policy "Admins upload portfolio images" on storage.objects
for insert to authenticated with check (bucket_id='portfolio' and public.is_portfolio_admin());

drop policy if exists "Admins update portfolio images" on storage.objects;
create policy "Admins update portfolio images" on storage.objects
for update to authenticated using (bucket_id='portfolio' and public.is_portfolio_admin())
with check (bucket_id='portfolio' and public.is_portfolio_admin());

drop policy if exists "Admins delete portfolio images" on storage.objects;
create policy "Admins delete portfolio images" on storage.objects
for delete to authenticated using (bucket_id='portfolio' and public.is_portfolio_admin());

-- Restrict table grants. RLS remains the final authorization layer.
grant select on public.site_profile, public.projects to anon, authenticated;
grant insert, update, delete on public.site_profile, public.projects to authenticated;
grant select, update, delete on public.requests to authenticated;
grant select on public.admin_users to authenticated;
