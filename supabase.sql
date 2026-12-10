-- =====================================================
-- LUGAT: foydalanuvchilar jadvali (Supabase SQL Editor)
-- Parollar auth.users'da xavfsiz hash qilinib saqlanadi.
-- Bu jadval esa profil ma'lumotlari uchun.
-- =====================================================

create table if not exists public.profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  first_name       text not null check (char_length(first_name) between 2 and 50),
  last_name        text not null check (char_length(last_name)  between 2 and 50),
  birth_date       date not null check (birth_date < current_date),
  phone            text not null unique check (phone ~ '^998[0-9]{9}$'),
  target_language  text not null check (target_language in ('en','ru','de','ko','ja','es','fr','zh','tr','ar')),
  xp               integer not null default 0 check (xp >= 0),
  streak           integer not null default 0 check (streak >= 0),
  last_active_date date,
  created_at       timestamptz not null default now(),
  role             text not null default 'user' check (role in ('user', 'admin')),
  is_blocked       boolean not null default false
);

alter table public.profiles
  add column if not exists role text not null default 'user' check (role in ('user', 'admin')),
  add column if not exists is_blocked boolean not null default false;

-- Qator darajasidagi xavfsizlik: foydalanuvchi o'z profilini, admin barcha profillarni ko'radi
alter table public.profiles enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "Profilni faqat egasi ko'radi" on public.profiles;
drop policy if exists "Profilni egasi yoki admin ko'radi" on public.profiles;
create policy "Profilni egasi yoki admin ko'radi"
  on public.profiles for select to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Profilni faqat egasi yangilaydi" on public.profiles;
create policy "Profilni faqat egasi yangilaydi"
  on public.profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

-- Foydalanuvchi faqat ruxsat etilgan ustunlarni o'zgartira oladi (xp, streak emas)
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (first_name, last_name, birth_date, target_language) on public.profiles to authenticated;

create or replace function public.admin_update_user(
  p_id uuid,
  p_role text,
  p_blocked boolean,
  p_xp integer,
  p_streak integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin huquqi talab qilinadi';
  end if;
  if p_id is null or p_role is null or p_role not in ('user', 'admin')
    or p_blocked is null or p_xp is null or p_xp < 0
    or p_streak is null or p_streak < 0 then
    raise exception 'Foydalanuvchi ma''lumotlari noto''g''ri';
  end if;

  update public.profiles
  set role = p_role, is_blocked = p_blocked, xp = p_xp, streak = p_streak
  where id = p_id;
  if not found then
    raise exception 'Foydalanuvchi topilmadi';
  end if;
end;
$$;

revoke all on function public.admin_update_user(uuid, text, boolean, integer, integer) from public, anon;
grant execute on function public.admin_update_user(uuid, text, boolean, integer, integer) to authenticated;

-- Ro'yxatdan o'tganda profil avtomatik yaratiladi
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, first_name, last_name, birth_date, phone, target_language)
  values (
    new.id,
    new.raw_user_meta_data ->> 'first_name',
    new.raw_user_meta_data ->> 'last_name',
    (new.raw_user_meta_data ->> 'birth_date')::date,
    new.raw_user_meta_data ->> 'phone',
    new.raw_user_meta_data ->> 'target_language'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Birinchi adminni Supabase SQL Editor'da telefon raqami bo'yicha tayinlang:
-- update public.profiles set role = 'admin' where phone = '998901234567';

notify pgrst, 'reload schema';
