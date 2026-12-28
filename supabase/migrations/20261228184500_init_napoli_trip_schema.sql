-- Sogni di Napoli (napoli-2027) Free-Tier Supabase Schema
-- Normalized tables with CHECK bounds, RLS scoped to trip_id = 'napoli-2027',
-- Realtime publication, and Storage bucket for Polaroids & custom pin photos.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.trip_spots (
  trip_id text not null default 'napoli-2027' check (trip_id = 'napoli-2027'),
  spot_id text not null check (spot_id ~ '^[a-z0-9_]{1,64}$'),
  visited boolean not null default false,
  day text check (day is null or day in ('fri', 'sat', 'sun', 'mon')),
  david_score smallint check (david_score is null or (david_score >= 1 and david_score <= 10)),
  ale_score smallint check (ale_score is null or (ale_score >= 1 and ale_score <= 10)),
  david_tag text check (david_tag is null or char_length(david_tag) <= 80),
  ale_tag text check (ale_tag is null or char_length(ale_tag) <= 80),
  polaroid_photo text check (polaroid_photo is null or char_length(polaroid_photo) <= 200000),
  polaroid_note text check (polaroid_note is null or char_length(polaroid_note) <= 180),
  polaroid_by text check (polaroid_by is null or polaroid_by in ('david', 'ale')),
  updated_at timestamptz not null default now(),
  primary key (trip_id, spot_id)
);

create table public.trip_quests (
  trip_id text not null default 'napoli-2027' check (trip_id = 'napoli-2027'),
  quest_id text not null check (quest_id ~ '^[a-zA-Z0-9_]{1,64}$'),
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (trip_id, quest_id)
);

create table public.trip_cipher (
  trip_id text primary key default 'napoli-2027' check (trip_id = 'napoli-2027'),
  c1 boolean not null default false,
  c2 boolean not null default false,
  c3 boolean not null default false,
  c4 boolean not null default false,
  c5 boolean not null default false,
  c6 boolean not null default false,
  secret_note text check (secret_note is null or char_length(secret_note) <= 400),
  updated_at timestamptz not null default now()
);

create table public.trip_vitals (
  trip_id text not null default 'napoli-2027' check (trip_id = 'napoli-2027'),
  day text not null check (day in ('fri', 'sat', 'sun', 'mon')),
  player text not null check (player in ('david', 'ale')),
  active_calories integer not null default 0 check (active_calories >= 0 and active_calories <= 10000),
  sleep_score smallint not null default 75 check (sleep_score >= 0 and sleep_score <= 100),
  stress_level smallint not null default 30 check (stress_level >= 0 and stress_level <= 100),
  steps integer check (steps is null or (steps >= 0 and steps <= 100000)),
  protein_grams smallint check (protein_grams is null or (protein_grams >= 0 and protein_grams <= 500)),
  updated_at timestamptz not null default now(),
  primary key (trip_id, day, player)
);

create table public.trip_routes (
  trip_id text not null default 'napoli-2027' check (trip_id = 'napoli-2027'),
  player text not null check (player in ('david', 'ale')),
  points jsonb not null check (jsonb_typeof(points) = 'array' and jsonb_array_length(points) >= 2 and jsonb_array_length(points) <= 800),
  total_km numeric(6,2) not null check (total_km >= 0 and total_km <= 500),
  file_name text not null check (char_length(file_name) >= 1 and char_length(file_name) <= 120),
  updated_at timestamptz not null default now(),
  primary key (trip_id, player)
);

create table public.trip_bookings (
  trip_id text not null default 'napoli-2027' check (trip_id = 'napoli-2027'),
  spot_id text not null check (spot_id ~ '^[a-zA-Z0-9_-]{1,64}$'),
  booked boolean,
  ref text check (ref is null or char_length(ref) <= 120),
  note text check (note is null or char_length(note) <= 240),
  updated_at timestamptz not null default now(),
  primary key (trip_id, spot_id)
);

create table public.trip_custom_pins (
  trip_id text not null default 'napoli-2027' check (trip_id = 'napoli-2027'),
  id text not null check (id ~ '^[a-zA-Z0-9_-]{1,64}$'),
  title text not null check (char_length(title) >= 1 and char_length(title) <= 80),
  category text not null check (category in ('pizza', 'coffee', 'gelato', 'eats', 'markets', 'wine', 'spas', 'sight')),
  lat double precision not null check (lat >= -90 and lat <= 90),
  lng double precision not null check (lng >= -180 and lng <= 180),
  note text check (note is null or char_length(note) <= 280),
  photo text check (photo is null or char_length(photo) <= 200000),
  created_by text check (created_by is null or created_by in ('david', 'ale')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (trip_id, id)
);

create table public.trip_logged_places (
  trip_id text not null default 'napoli-2027' check (trip_id = 'napoli-2027'),
  id text not null check (id ~ '^[a-zA-Z0-9_-]{1,64}$'),
  name text not null check (char_length(name) >= 1 and char_length(name) <= 100),
  note text check (note is null or char_length(note) <= 320),
  category text check (category is null or category in ('pizza', 'coffee', 'gelato', 'eats', 'markets', 'wine', 'spas', 'sight', 'other')),
  rating smallint check (rating is null or (rating >= 1 and rating <= 10)),
  logged_by text check (logged_by is null or logged_by in ('david', 'ale')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (trip_id, id)
);

create trigger trg_trip_spots_updated before update on public.trip_spots for each row execute function public.set_updated_at();
create trigger trg_trip_quests_updated before update on public.trip_quests for each row execute function public.set_updated_at();
create trigger trg_trip_cipher_updated before update on public.trip_cipher for each row execute function public.set_updated_at();
create trigger trg_trip_vitals_updated before update on public.trip_vitals for each row execute function public.set_updated_at();
create trigger trg_trip_routes_updated before update on public.trip_routes for each row execute function public.set_updated_at();
create trigger trg_trip_bookings_updated before update on public.trip_bookings for each row execute function public.set_updated_at();
create trigger trg_trip_custom_pins_updated before update on public.trip_custom_pins for each row execute function public.set_updated_at();
create trigger trg_trip_logged_places_updated before update on public.trip_logged_places for each row execute function public.set_updated_at();

grant select, insert, update on public.trip_spots to anon, authenticated;
grant select, insert, update on public.trip_quests to anon, authenticated;
grant select, insert, update on public.trip_cipher to anon, authenticated;
grant select, insert, update, delete on public.trip_vitals to anon, authenticated;
grant select, insert, update, delete on public.trip_routes to anon, authenticated;
grant select, insert, update, delete on public.trip_bookings to anon, authenticated;
grant select, insert, update, delete on public.trip_custom_pins to anon, authenticated;
grant select, insert, update, delete on public.trip_logged_places to anon, authenticated;

alter table public.trip_spots enable row level security;
alter table public.trip_quests enable row level security;
alter table public.trip_cipher enable row level security;
alter table public.trip_vitals enable row level security;
alter table public.trip_routes enable row level security;
alter table public.trip_bookings enable row level security;
alter table public.trip_custom_pins enable row level security;
alter table public.trip_logged_places enable row level security;

create policy "trip_spots_select" on public.trip_spots for select to anon, authenticated using (trip_id = 'napoli-2027');
create policy "trip_spots_insert" on public.trip_spots for insert to anon, authenticated with check (trip_id = 'napoli-2027');
create policy "trip_spots_update" on public.trip_spots for update to anon, authenticated using (trip_id = 'napoli-2027') with check (trip_id = 'napoli-2027');

create policy "trip_quests_select" on public.trip_quests for select to anon, authenticated using (trip_id = 'napoli-2027');
create policy "trip_quests_insert" on public.trip_quests for insert to anon, authenticated with check (trip_id = 'napoli-2027');
create policy "trip_quests_update" on public.trip_quests for update to anon, authenticated using (trip_id = 'napoli-2027') with check (trip_id = 'napoli-2027');

create policy "trip_cipher_select" on public.trip_cipher for select to anon, authenticated using (trip_id = 'napoli-2027');
create policy "trip_cipher_insert" on public.trip_cipher for insert to anon, authenticated with check (trip_id = 'napoli-2027');
create policy "trip_cipher_update" on public.trip_cipher for update to anon, authenticated using (trip_id = 'napoli-2027') with check (trip_id = 'napoli-2027');

create policy "trip_vitals_select" on public.trip_vitals for select to anon, authenticated using (trip_id = 'napoli-2027');
create policy "trip_vitals_insert" on public.trip_vitals for insert to anon, authenticated with check (trip_id = 'napoli-2027');
create policy "trip_vitals_update" on public.trip_vitals for update to anon, authenticated using (trip_id = 'napoli-2027') with check (trip_id = 'napoli-2027');
create policy "trip_vitals_delete" on public.trip_vitals for delete to anon, authenticated using (trip_id = 'napoli-2027');

create policy "trip_routes_select" on public.trip_routes for select to anon, authenticated using (trip_id = 'napoli-2027');
create policy "trip_routes_insert" on public.trip_routes for insert to anon, authenticated with check (trip_id = 'napoli-2027');
create policy "trip_routes_update" on public.trip_routes for update to anon, authenticated using (trip_id = 'napoli-2027') with check (trip_id = 'napoli-2027');
create policy "trip_routes_delete" on public.trip_routes for delete to anon, authenticated using (trip_id = 'napoli-2027');

create policy "trip_bookings_select" on public.trip_bookings for select to anon, authenticated using (trip_id = 'napoli-2027');
create policy "trip_bookings_insert" on public.trip_bookings for insert to anon, authenticated with check (trip_id = 'napoli-2027');
create policy "trip_bookings_update" on public.trip_bookings for update to anon, authenticated using (trip_id = 'napoli-2027') with check (trip_id = 'napoli-2027');
create policy "trip_bookings_delete" on public.trip_bookings for delete to anon, authenticated using (trip_id = 'napoli-2027');

create policy "trip_custom_pins_select" on public.trip_custom_pins for select to anon, authenticated using (trip_id = 'napoli-2027');
create policy "trip_custom_pins_insert" on public.trip_custom_pins for insert to anon, authenticated with check (trip_id = 'napoli-2027');
create policy "trip_custom_pins_update" on public.trip_custom_pins for update to anon, authenticated using (trip_id = 'napoli-2027') with check (trip_id = 'napoli-2027');
create policy "trip_custom_pins_delete" on public.trip_custom_pins for delete to anon, authenticated using (trip_id = 'napoli-2027');

create policy "trip_logged_places_select" on public.trip_logged_places for select to anon, authenticated using (trip_id = 'napoli-2027');
create policy "trip_logged_places_insert" on public.trip_logged_places for insert to anon, authenticated with check (trip_id = 'napoli-2027');
create policy "trip_logged_places_update" on public.trip_logged_places for update to anon, authenticated using (trip_id = 'napoli-2027') with check (trip_id = 'napoli-2027');
create policy "trip_logged_places_delete" on public.trip_logged_places for delete to anon, authenticated using (trip_id = 'napoli-2027');

alter table public.trip_spots replica identity full;
alter table public.trip_quests replica identity full;
alter table public.trip_cipher replica identity full;
alter table public.trip_vitals replica identity full;
alter table public.trip_routes replica identity full;
alter table public.trip_bookings replica identity full;
alter table public.trip_custom_pins replica identity full;
alter table public.trip_logged_places replica identity full;

alter publication supabase_realtime add table
  public.trip_spots,
  public.trip_quests,
  public.trip_cipher,
  public.trip_vitals,
  public.trip_routes,
  public.trip_bookings,
  public.trip_custom_pins,
  public.trip_logged_places;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'trip-photos',
  'trip-photos',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "trip_photos_select" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'trip-photos');

create policy "trip_photos_insert" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'trip-photos' and (storage.foldername(name))[1] = 'napoli-2027');

create policy "trip_photos_update" on storage.objects
  for update to anon, authenticated
  using (bucket_id = 'trip-photos' and (storage.foldername(name))[1] = 'napoli-2027')
  with check (bucket_id = 'trip-photos' and (storage.foldername(name))[1] = 'napoli-2027');

create policy "trip_photos_delete" on storage.objects
  for delete to anon, authenticated
  using (bucket_id = 'trip-photos' and (storage.foldername(name))[1] = 'napoli-2027');
