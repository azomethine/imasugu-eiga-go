import { Platform } from 'react-native';

import type { LatLng } from './types';

/**
 * 駅名・お店名・地名から場所を探す（OpenStreetMap の Nominatim を使う）。
 *
 * 利用方針 https://operations.osmfoundation.org/policies/nominatim/ を守るため：
 * ・検索ボタンを押したときだけ送る（入力のたびの自動候補表示はしない）
 * ・アプリ全体で 1 秒に 1 回まで（間隔をあけて順番に送る）
 * ・同じ言葉の結果は覚えておき、同じ問い合わせを繰り返さない
 * ・画面に「© OpenStreetMap contributors」を表示する
 * ・Web 版はブラウザが自動で付けるサイトの URL（Referer）で、
 *   スマホ版は User-Agent でアプリ名を名乗る
 * OSM 側から止めるよう求められたら、ENABLED を false にして公開し直せば止まる。
 */
export const ENABLED = true;

export type FoundPlace = { id: string; name: string; address: string; coords: LatLng };

const ENDPOINT = 'https://nominatim.openstreetmap.org/search';
const MIN_INTERVAL_MS = 1100;
/** 関東（東京・埼玉まわり）を優先して探す範囲。範囲外も結果には出る */
const VIEWBOX = '138.9,36.3,140.3,35.3';

const cache = new Map<string, FoundPlace[]>();
let lastSent = 0;
let queue: Promise<unknown> = Promise.resolve();

type NominatimRow = {
  place_id: number;
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
};

/** 日本の住所は「細かい → 大きい」順で返るので、逆にして読みやすくする */
function toAddress(display: string, name: string): string {
  const parts = display
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && s !== name && s !== '日本' && !/^\d{3}-?\d{4}$/.test(s));
  return parts.reverse().join(' ');
}

/** Nominatim に 1 回問い合わせる。前の問い合わせから 1 秒以上あけ、1 件ずつ順番に送る */
function fetchOnce(q: string): Promise<FoundPlace[]> {
  const run = queue.then(async () => {
    const wait = lastSent + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastSent = Date.now();
    const url =
      `${ENDPOINT}?format=jsonv2&limit=10&countrycodes=jp&accept-language=ja` +
      `&viewbox=${VIEWBOX}&q=${encodeURIComponent(q)}`;
    const headers: Record<string, string> =
      Platform.OS === 'web' ? {} : { 'User-Agent': 'imasugu-eiga-go/1.0 (personal app)' };
    const res = await fetch(url, { headers });
    if (!res.ok) throw new Error(`場所の検索に失敗しました（${res.status}）`);
    const rows = (await res.json()) as NominatimRow[];
    return rows.map((r): FoundPlace => {
      const name = r.name || r.display_name.split(',')[0].trim();
      return {
        id: String(r.place_id),
        name,
        address: toAddress(r.display_name, name),
        coords: { latitude: Number(r.lat), longitude: Number(r.lon) },
      };
    });
  });
  queue = run.catch(() => undefined);
  return run;
}

/** 検索ボタンを押したときに呼ぶ。同じ言葉は 2 回目から覚えている結果を返す */
export async function searchPlaces(query: string): Promise<FoundPlace[]> {
  const q = query.normalize('NFKC').trim().replace(/\s+/g, ' ');
  if (!q || !ENABLED) return [];
  const hit = cache.get(q);
  if (hit) return hit;
  let found = await fetchOnce(q);
  // OSM では駅の名前が「新宿」のように「駅」なしで登録されていることが多いので、
  // 「◯◯駅」で見つからなければ「駅」を外してもう 1 回だけ探す
  if (found.length === 0 && /.駅$/.test(q)) found = await fetchOnce(q.slice(0, -1));
  cache.set(q, found);
  return found;
}
