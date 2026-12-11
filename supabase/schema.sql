-- 今すぐ映画へGO：上映データを置く表と権限
-- Supabase の SQL Editor に全部貼り付けて「Run」を押してください（何度実行しても大丈夫です）
--
-- ・上映データは私的な利用の範囲でしか使えないので、「読む人リスト（readers）」に入っている人だけが読めるようにする。
-- ・書き込みは GitHub Actions（secret キー）だけが行う。
-- ・「Grant API access to new tables automatically」がオンでもオフでも動くように、必要な権限はここで渡している。

-- ===== 映画館 =====
create table if not exists public.theaters (
  id text primary key,
  name text not null,
  address text not null default '',
  latitude double precision not null,
  longitude double precision not null,
  url text not null default ''
);

-- ===== 上映 =====
create table if not exists public.showings (
  id bigint generated always as identity primary key,
  theater_id text not null references public.theaters(id) on delete cascade,
  movie_title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  format text,
  url text
);
create index if not exists showings_starts_at_idx on public.showings (starts_at);

-- ===== データの作成日時など（1 行だけ） =====
create table if not exists public.feed_info (
  id int primary key default 1 check (id = 1),
  generated_at timestamptz not null,
  source text not null default ''
);

-- ===== 読む人リスト =====
-- ログイン用のユーザーを作ったあと、下の「最後にやること」で自分を入れる
create table if not exists public.readers (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.theaters enable row level security;
alter table public.showings enable row level security;
alter table public.feed_info enable row level security;
alter table public.readers enable row level security;

-- 読む人リストに入っているか
create or replace function public.is_reader() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.readers where user_id = auth.uid())
$$;
grant execute on function public.is_reader() to authenticated;

drop policy if exists "readers can read theaters" on public.theaters;
create policy "readers can read theaters" on public.theaters for select to authenticated using (public.is_reader());
drop policy if exists "readers can read showings" on public.showings;
create policy "readers can read showings" on public.showings for select to authenticated using (public.is_reader());
drop policy if exists "readers can read feed_info" on public.feed_info;
create policy "readers can read feed_info" on public.feed_info for select to authenticated using (public.is_reader());
-- readers 表には誰も（アプリからは）触れない
grant select on public.theaters, public.showings, public.feed_info to authenticated;
revoke all on public.theaters, public.showings, public.feed_info, public.readers from anon;

-- ===== データの入れ替え（GitHub Actions から呼ぶ） =====
-- 全部消して入れ直すのを 1 回でやるので、途中で空っぽになる瞬間がない
create or replace function public.replace_feed(feed jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare
  n_theaters int;
  n_showings int;
begin
  delete from public.showings where true;
  delete from public.theaters where true;

  insert into public.theaters (id, name, address, latitude, longitude, url)
  select distinct on (t->>'id')
    t->>'id', t->>'name', coalesce(t->>'address', ''),
    (t->>'latitude')::double precision, (t->>'longitude')::double precision, coalesce(t->>'url', '')
  from jsonb_array_elements(feed->'theaters') as t
  where t->>'latitude' is not null and t->>'longitude' is not null;
  get diagnostics n_theaters = row_count;

  insert into public.showings (theater_id, movie_title, starts_at, ends_at, format, url)
  select s->>'theaterId', s->>'movieTitle', (s->>'startsAt')::timestamptz,
    (s->>'endsAt')::timestamptz, s->>'format', s->>'url'
  from jsonb_array_elements(feed->'showings') as s
  where s->>'theaterId' in (select id from public.theaters);
  get diagnostics n_showings = row_count;

  insert into public.feed_info (id, generated_at, source)
  values (1, (feed->>'generatedAt')::timestamptz, coalesce(feed->>'source', ''))
  on conflict (id) do update set generated_at = excluded.generated_at, source = excluded.source;

  return json_build_object('theaters', n_theaters, 'showings', n_showings);
end $$;

revoke execute on function public.replace_feed(jsonb) from public, anon, authenticated;
grant execute on function public.replace_feed(jsonb) to service_role;

-- ===== 最後にやること（1 回だけ） =====
-- Authentication → Users → 「Add user」で自分のメールとパスワードのユーザーを作ってから、
-- 下の行の メールアドレス を書き換え、行頭の -- を消して実行する。
-- insert into public.readers (user_id) select id from auth.users where email = 'ここに自分のメールアドレス' on conflict do nothing;
