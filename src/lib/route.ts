import type { LatLng } from './types';

/**
 * 歩きの最短ルートを調べる。
 *
 * 使うのは FOSSGIS（ドイツの OpenStreetMap 支援団体）が無料で公開しているルート検索サーバー
 * https://routing.openstreetmap.de/ （中身は OSRM）。利用条件 https://routing.openstreetmap.de/about.html に沿って
 * - 映画館を選んだときだけ 1 回調べる（先読み・まとめ取りはしない）
 * - 1 秒に 1 回より多く送らない（同じ区間は覚えておいて再利用）
 * - 地図にルートの出どころと「地図の誤りを直す」リンクを出す（ResultsMap.web.tsx）
 * 個人の軽い利用だけを想定。利用が増えたら自前のサーバーか有料サービスに切り替える。
 */
const ROUTE_BASE = 'https://routing.openstreetmap.de/routed-foot/route/v1/foot';
const MIN_INTERVAL_MS = 1100;

export const ROUTE_ATTRIBUTION =
  '徒歩ルート: <a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noopener">FOSSGIS / OSRM</a>' +
  '（<a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">地図の誤りを直す</a>）';

export type WalkRoute = {
  /** ルートの線（緯度・経度の順） */
  path: LatLng[];
  /** 道のりの長さ（km） */
  distanceKm: number;
  /** 歩いた場合の目安（分） */
  minutes: number;
};

const cache = new Map<string, WalkRoute>();
let lastRequestAt = 0;

const key = (a: LatLng, b: LatLng) =>
  [a.latitude, a.longitude, b.latitude, b.longitude].map((n) => n.toFixed(5)).join(',');

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const id = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(id);
      reject(new DOMException('aborted', 'AbortError'));
    });
  });

/** from から to までの歩きの最短ルート。取れなければ例外 */
export async function fetchWalkRoute(from: LatLng, to: LatLng, signal?: AbortSignal): Promise<WalkRoute> {
  const k = key(from, to);
  const hit = cache.get(k);
  if (hit) return hit;

  // 連続で押されても 1 秒に 1 回を超えないように待つ
  const wait = lastRequestAt + MIN_INTERVAL_MS - Date.now();
  if (wait > 0) await sleep(wait, signal);
  lastRequestAt = Date.now();

  const coords = `${from.longitude},${from.latitude};${to.longitude},${to.latitude}`;
  const res = await fetch(`${ROUTE_BASE}/${coords}?overview=full&geometries=geojson`, { signal });
  if (!res.ok) throw new Error(`ルート検索に失敗しました（${res.status}）`);
  const json = await res.json();
  const r = json?.routes?.[0];
  if (json?.code !== 'Ok' || !r) throw new Error('ルートが見つかりませんでした');

  const route: WalkRoute = {
    path: (r.geometry.coordinates as [number, number][]).map(([lng, lat]) => ({ latitude: lat, longitude: lng })),
    distanceKm: r.distance / 1000,
    // サーバーの徒歩速度はやや速めなので、道のり÷時速4km（以前Tomoさんが選んだ速さ）で目安を出す
    minutes: Math.max(1, Math.round((r.distance / 1000 / 4) * 60)),
  };
  cache.set(k, route);
  return route;
}
