-- Amany's Schatkist: player progress.
-- The game rules (levels, figures, odds) live in the app. The database stores
-- results, and open_chest makes every chest opening atomic and idempotent, so a
-- double tap or a network retry never grants a second chest or charges twice.

create table public.level_progress (
  level_id text primary key,
  best_stars integer not null check (best_stars between 1 and 3)
);

create table public.figures_owned (
  figure_id text primary key,
  count integer not null check (count > 0)
);

create table public.wallet (
  id integer primary key check (id = 1),
  coins integer not null check (coins >= 0)
);

insert into public.wallet (id, coins) values (1, 0);

create table public.processed_requests (
  request_id text primary key,
  response jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.level_progress enable row level security;
alter table public.figures_owned enable row level security;
alter table public.wallet enable row level security;
alter table public.processed_requests enable row level security;

-- Sign-ups are off, so "authenticated" means the player account only.
-- Nobody writes these tables directly; open_chest does all writes.
revoke all on public.level_progress, public.figures_owned, public.wallet, public.processed_requests from anon, authenticated;
grant select on public.level_progress, public.figures_owned, public.wallet to authenticated;

create policy "player reads progress" on public.level_progress for select to authenticated using (true);
create policy "player reads figures" on public.figures_owned for select to authenticated using (true);
create policy "player reads wallet" on public.wallet for select to authenticated using (true);

-- Grants one figure. For a level chest pass p_level_id and p_stars; for the
-- golden chest pass p_price. Replaying a request id returns the first answer.
-- Errors: PT402 not enough coins, PT422 invalid arguments (HTTP 402 / 422).
create function public.open_chest(
  p_request_id text,
  p_figure_id text,
  p_duplicate_coins integer,
  p_price integer default 0,
  p_level_id text default null,
  p_stars integer default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_coins integer;
  v_previous jsonb;
  v_duplicate boolean;
  v_gained integer;
  v_response jsonb;
begin
  if p_request_id is null or p_figure_id is null
     or p_duplicate_coins is null or p_duplicate_coins < 0
     or p_price is null or p_price < 0
     or (p_level_id is null) <> (p_stars is null)
     or (p_stars is not null and p_stars not between 1 and 3) then
    raise sqlstate 'PT422' using message = 'Ongeldige kist';
  end if;

  -- Locking the wallet row runs concurrent openings one after the other.
  select coins into v_coins from public.wallet where id = 1 for update;

  select response into v_previous from public.processed_requests where request_id = p_request_id;
  if found then
    return v_previous;
  end if;

  if v_coins < p_price then
    raise sqlstate 'PT402' using message = 'Niet genoeg munten';
  end if;

  if p_level_id is not null then
    insert into public.level_progress (level_id, best_stars) values (p_level_id, p_stars)
    on conflict (level_id) do update set best_stars = greatest(public.level_progress.best_stars, excluded.best_stars);
  end if;

  v_duplicate := exists (select 1 from public.figures_owned where figure_id = p_figure_id);
  v_gained := case when v_duplicate then p_duplicate_coins else 0 end;

  insert into public.figures_owned (figure_id, count) values (p_figure_id, 1)
  on conflict (figure_id) do update set count = public.figures_owned.count + 1;

  update public.wallet set coins = coins - p_price + v_gained where id = 1;

  v_response := jsonb_build_object(
    'figure_id', p_figure_id,
    'duplicate', v_duplicate,
    'coins_gained', v_gained,
    'stars', p_stars
  );
  insert into public.processed_requests (request_id, response) values (p_request_id, v_response);
  return v_response;
end;
$$;

revoke execute on function public.open_chest from public, anon;
grant execute on function public.open_chest to authenticated;
