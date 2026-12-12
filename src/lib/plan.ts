import { useSyncExternalStore } from 'react';

import type { LatLng } from './types';

/**
 * 「いますぐ ここから映画へGO」と「そのとき そこから映画へGO」の切り替えと、
 * そのときモードで入れた日時・場所を、画面をまたいで覚えておく小さな入れ物。
 * 日時・場所は次に開いたときも使えるよう端末（localStorage）に保存するが、
 * モードは保存しない：アプリを開くたびに必ず「いますぐ」から始める。
 */

export type Mode = 'now' | 'then';
export type Place = { coords: LatLng; label: string };
type Plan = { mode: Mode; at: Date; place: Place | null };

/** 上映データは約 1 週間先までしか無いので、選べる日時もそこまで */
export const MAX_DAYS_AHEAD = 7;
const KEY = 'sonotoki-plan';

/** 初めて開いたときの「そのとき」：2 時間後を 30 分単位に切り上げた時刻 */
function defaultAt(): Date {
  const d = new Date(Date.now() + 2 * 3600_000);
  d.setSeconds(0, 0);
  d.setMinutes(Math.ceil(d.getMinutes() / 30) * 30);
  return d;
}

/** 選べる範囲（今〜1 週間後）に収める */
export function clampAt(d: Date): Date {
  const min = Date.now();
  const max = min + MAX_DAYS_AHEAD * 24 * 3600_000;
  return new Date(Math.min(Math.max(d.getTime(), min), max));
}

function load(): Plan {
  const plan: Plan = { mode: 'now', at: defaultAt(), place: null };
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (!raw) return plan;
    const saved = JSON.parse(raw) as { at?: number; place?: Place | null };
    // 前に入れた日時が過ぎていたら、初期値に戻す
    if (typeof saved.at === 'number' && saved.at > Date.now()) plan.at = clampAt(new Date(saved.at));
    if (saved.place?.coords) plan.place = saved.place;
  } catch {
    // 壊れていたら初期値で始める
  }
  return plan;
}

let state: Plan = load();
const listeners = new Set<() => void>();

function save() {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify({ at: state.at.getTime(), place: state.place }));
  } catch {
    // 保存できなくても使える
  }
}

function update(patch: Partial<Plan>) {
  state = { ...state, ...patch };
  save();
  listeners.forEach((l) => l());
}

export const setMode = (mode: Mode) => update({ mode });

/**
 * iPhone のホーム画面アイコンから開いたときは、前の画面が裏で残ったまま
 * 再表示されることがある（読み込み直しにならない）。しばらく（10 分以上）
 * 別のアプリに切り替えていたら「開き直した」とみなして「いますぐ」に戻す。
 * 短い切り替え（地図アプリを見て戻るなど）では戻さない。
 */
const RESUME_RESET_MS = 10 * 60_000;
if (typeof document !== 'undefined') {
  let hiddenAt: number | null = null;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now();
    } else if (hiddenAt !== null) {
      if (Date.now() - hiddenAt >= RESUME_RESET_MS && state.mode !== 'now') setMode('now');
      hiddenAt = null;
    }
  });
}
export const setAt = (at: Date) => update({ at: clampAt(at) });
export const setPlace = (place: Place | null) => update({ place });

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function usePlan(): Plan {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
