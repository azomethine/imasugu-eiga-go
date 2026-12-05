import * as Location from 'expo-location';

import type { LatLng } from './types';

export type Located = { ok: true; coords: LatLng; label: string } | { ok: false; reason: string };

/** iPhone 版：現在地と、表示用の地名を取る */
export async function locate(): Promise<Located> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return { ok: false, reason: '位置情報が許可されていません' };
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
    let label = '現在地';
    try {
      const [place] = await Location.reverseGeocodeAsync(coords);
      if (place) label = [place.city, place.district ?? place.street].filter(Boolean).join(' ') || label;
    } catch {
      // 住所が取れなくても検索はできるので無視
    }
    return { ok: true, coords, label };
  } catch {
    return { ok: false, reason: '現在地を取得できませんでした' };
  }
}
