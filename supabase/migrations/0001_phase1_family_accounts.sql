create extension if not exists pgcrypto;

create table public.parent_profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '',
 created_at timestamptz not null default now()
);
create table public.families (
 id uuid primary key default gen_random_uuid(),
 name text not null check(char_length(name) between 1 and 80),
 created_by uuid not null unique references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
create table public.child_profiles (
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null references public.families(id) on delete cascade,
 display_name text not null check(char_length(display_name) between 1 and 40),
 birth_year integer,
 avatar text not null default '🌟',
 pin_hash text not null,
 created_at timestamptz not null default now()
);
create index child_profiles_family_idx on public.child_profiles(family_id);

alter table public.parent_profiles enable row level security;
alter table public.families enable row level security;
alter table public.child_profiles enable row level security;

create policy "parent reads own profile" on public.parent_profiles for select to authenticated using(id=auth.uid());
create policy "parent updates own profile" on public.parent_profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy "parent reads own family" on public.families for select to authenticated using(created_by=auth.uid());
create policy "parent creates own family" on public.families for insert to authenticated with check(created_by=auth.uid());
create policy "parent updates own family" on public.families for update to authenticated using(created_by=auth.uid()) with check(created_by=auth.uid());
create policy "parent reads own children" on public.child_profiles for select to authenticated using(exists(select 1 from public.families f where f.id=family_id and f.created_by=auth.uid()));

create or replace function public.on_parent_signup()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 insert into public.parent_profiles(id,display_name)
 values(new.id,coalesce(new.raw_user_meta_data->>'parent_name',''))
 on conflict(id) do nothing;
 return new;
end; $$;
drop trigger if exists create_parent_profile on auth.users;
create trigger create_parent_profile after insert on auth.users for each row execute procedure public.on_parent_signup();

create or replace function public.parent_add_child(p_family_id uuid,p_display_name text,p_birth_year integer,p_avatar text,p_pin text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare child_id uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if not exists(select 1 from public.families where id=p_family_id and created_by=auth.uid()) then raise exception 'Family access denied'; end if;
 if p_display_name is null or char_length(trim(p_display_name)) not between 1 and 40 then raise exception 'Invalid child name'; end if;
 if p_pin !~ '^[0-9]{6}$' then raise exception 'PIN must be six digits'; end if;
 if p_birth_year is not null and p_birth_year not between 2000 and extract(year from now())::int then raise exception 'Invalid birth year'; end if;
 insert into public.child_profiles(family_id,display_name,birth_year,avatar,pin_hash)
 values(p_family_id,trim(p_display_name),p_birth_year,coalesce(nullif(p_avatar,''),'🌟'),public.crypt(p_pin,public.gen_salt('bf',12)))
 returning id into child_id;
 return child_id;
end; $$;
revoke all on function public.parent_add_child(uuid,text,integer,text,text) from public,anon;
grant execute on function public.parent_add_child(uuid,text,integer,text,text) to authenticated;
revoke all on table public.child_profiles from anon,authenticated;
grant select (id,family_id,display_name,birth_year,avatar,created_at) on public.child_profiles to authenticated;
grant select,insert,update on public.families to authenticated;
grant select,update on public.parent_profiles to authenticated;
