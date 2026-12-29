alter table public.profiles
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists location_updated_at timestamptz;

alter table public.profiles
  drop constraint if exists profiles_latitude_range,
  drop constraint if exists profiles_longitude_range,
  drop constraint if exists profiles_coordinates_pair;

alter table public.profiles
  add constraint profiles_latitude_range
    check (latitude is null or (latitude >= -90 and latitude <= 90)),
  add constraint profiles_longitude_range
    check (longitude is null or (longitude >= -180 and longitude <= 180)),
  add constraint profiles_coordinates_pair
    check ((latitude is null) = (longitude is null));
