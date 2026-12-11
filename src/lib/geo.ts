import type { LatLng } from './types';

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** 2 点間の直線距離（km）。ハバーサイン公式 */
export function distanceKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** 起点から北に northKm、東に eastKm ずらした地点 */
export function offset(origin: LatLng, northKm: number, eastKm: number): LatLng {
  const dLat = northKm / 111.32;
  const dLng = eastKm / (111.32 * Math.cos(toRad(origin.latitude)));
  return { latitude: origin.latitude + dLat, longitude: origin.longitude + dLng };
}

export function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)}m` : `${km.toFixed(1)}km`;
}

/**
 * 直線距離から「どんなに急いでもこれ以上はかかる」移動時間（分）を見積もる。
 * 明らかに間に合わない上映だけを除くための、かなり甘め（短め）の見積もり。
 * - 歩き：時速 6km（早歩き）
 * - 電車・タクシー：乗るまで 5 分 ＋ 直線距離を時速 30km
 * の速い方を使う。実際の道のりは直線より長いので、本当の移動時間はほぼ必ずこれより長くなる。
 * 外部のルート検索は使わない（計算は一瞬で、通信も増えない）。
 */
export function minTravelMinutes(km: number): number {
  const walk = (km / 6) * 60;
  const ride = 5 + (km / 30) * 60;
  return Math.min(walk, ride);
}
