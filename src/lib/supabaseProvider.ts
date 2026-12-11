import type { SupabaseClient } from '@supabase/supabase-js';

import { distanceKm } from './geo';
import type { ShowingResult, ShowtimeProvider, Theater } from './types';

/** 映画館の一覧は少しの間アプリ内に保持する */
const CACHE_MS = 10 * 60_000;
/** Supabase は 1 回に 1000 行までしか返さないので、分けて取る */
const PAGE = 1000;

type TheaterRow = { id: string; name: string; address: string; latitude: number; longitude: number };
type ShowingRow = {
  id: number;
  theater_id: string;
  movie_title: string;
  starts_at: string;
  ends_at: string | null;
  format: string | null;
  url: string | null;
};

function explain(message: string): string {
  if (/JWT|session|auth/i.test(message)) return 'ログインし直してください';
  return message;
}

/**
 * Supabase の theaters / showings 表から、条件に合う上映を取る。
 * ログインしていない（または読む人リストに入っていない）と、データは 0 件になる。
 */
export function createSupabaseProvider(sb: SupabaseClient): ShowtimeProvider {
  let cache: { at: number; theaters: Theater[] } | null = null;

  async function loadTheaters(): Promise<Theater[]> {
    if (cache && Date.now() - cache.at < CACHE_MS) return cache.theaters;
    const { data, error } = await sb.from('theaters').select('id,name,address,latitude,longitude');
    if (error) throw new Error(explain(error.message));
    const theaters = (data as TheaterRow[]).map((t) => ({
      id: t.id,
      name: t.name,
      address: t.address,
      location: { latitude: t.latitude, longitude: t.longitude },
    }));
    // 0 件のときは保持しない（ログイン直後に取り直せるように）
    if (theaters.length > 0) cache = { at: Date.now(), theaters };
    return theaters;
  }

  return {
    async listTheaters() {
      const { data: session } = await sb.auth.getSession();
      if (!session.session) throw new Error('検索画面の下の「データ：ログイン」からログインしてください');
      return loadTheaters();
    },

    async search(query) {
      const { data: session } = await sb.auth.getSession();
      if (!session.session) throw new Error('検索画面の下の「データ：ログイン」からログインしてください');

      const theaters = await loadTheaters();
      if (theaters.length === 0) {
        throw new Error('データを読む権限がありません。Supabase の「読む人リスト」に登録されているか確認してください');
      }

      const nearby = new Map<string, { theater: Theater; distanceKm: number }>();
      for (const theater of theaters) {
        const d = distanceKm(query.origin, theater.location);
        if (d <= query.radiusKm) nearby.set(theater.id, { theater, distanceKm: d });
      }
      if (nearby.size === 0) return [];

      const now = query.at ?? new Date();
      const deadline = new Date(now.getTime() + query.withinMinutes * 60_000);
      const rows: ShowingRow[] = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await sb
          .from('showings')
          .select('id,theater_id,movie_title,starts_at,ends_at,format,url')
          .in('theater_id', [...nearby.keys()])
          .gte('starts_at', now.toISOString())
          .lte('starts_at', deadline.toISOString())
          .order('starts_at')
          .order('id')
          .range(from, from + PAGE - 1);
        if (error) throw new Error(explain(error.message));
        rows.push(...(data as ShowingRow[]));
        if (data.length < PAGE) break;
      }

      return rows.map((s) => {
        const hit = nearby.get(s.theater_id)!;
        const startsAt = new Date(s.starts_at);
        const ends = s.ends_at ? new Date(s.ends_at).getTime() : NaN;
        return {
          id: String(s.id),
          theaterId: s.theater_id,
          movieTitle: s.movie_title,
          startsAt,
          // 終映時刻が無いときは 0（表示側で「上映時間不明」扱い）
          durationMinutes: Number.isFinite(ends) ? Math.round((ends - startsAt.getTime()) / 60_000) : 0,
          format: s.format ?? undefined,
          bookingUrl: s.url ?? undefined,
          theater: hit.theater,
          distanceKm: hit.distanceKm,
        } satisfies ShowingResult;
      });
    },
  };
}
