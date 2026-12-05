import type { Located } from './locate';

export type { Located } from './locate';

/**
 * ブラウザ版：ブラウザの位置情報を直接使う。
 * （expo-location のブラウザ版は、Safari が一度「許可しない」と覚えると確認もせずに諦めてしまうため）
 */
export function locate(): Promise<Located> {
  if (typeof window === 'undefined' || !navigator.geolocation) {
    return Promise.resolve({ ok: false, reason: 'このブラウザでは現在地を使えません' });
  }
  // Safari は https で開いたページでしか現在地を渡さない
  if (!window.isSecureContext) {
    return Promise.resolve({ ok: false, reason: 'https で開いていないため現在地を使えません' });
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          ok: true,
          coords: { latitude: pos.coords.latitude, longitude: pos.coords.longitude },
          label: '現在地',
        }),
      (err) =>
        resolve({
          ok: false,
          reason:
            err.code === err.PERMISSION_DENIED
              ? '位置情報が許可されていません'
              : err.code === err.TIMEOUT
                ? '現在地の取得に時間がかかりすぎました'
                : '現在地を取得できませんでした',
        }),
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 60_000 },
    );
  });
}
