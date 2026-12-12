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
 * 直線距離を時速 4km（ふつうの歩き）で進んだときの移動時間（分）。
 * 「あと◯分」がこれより短い上映は、リストに残したまま「歩きでは間に合わないかも」の印を付ける。
 * 外部のルート検索は使わない（計算は一瞬で、通信も増えない）。
 */
export function minTravelMinutes(km: number): number {
  return (km / 4) * 60;
}
