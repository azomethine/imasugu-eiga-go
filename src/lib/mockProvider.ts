import { distanceKm, offset } from './geo';
import type { SearchQuery, Showing, ShowingResult, ShowtimeProvider, Theater } from './types';

/**
 * 画面確認用の仮データ。
 * どこで起動しても結果が出るよう、映画館は現在地の周りに配置し、
 * 上映時刻は「今」を基準に生成する。
 */

// [名前, 北へのずれ km, 東へのずれ km]
const THEATER_SEEDS: [string, number, number][] = [
  ['シネマ駅前', 0.4, 0.3],
  ['ムービープラザ中央', -0.9, 1.1],
  ['スカイシネマ', 1.8, -0.6],
  ['みなとシアター', -2.5, -2.0],
  ['グランドシネマズ', 3.2, 2.4],
  ['名画座ひかり', -0.3, -4.1],
  ['シネマパーク北', 6.5, 1.0],
  ['ユナイテッドスクリーン', -7.8, 4.5],
  ['リバーサイドシネマ', 2.0, 11.0],
  ['郊外モールシネマ', -14.0, -6.0],
];

const MOVIES: { title: string; duration: number }[] = [
  { title: '星降る街のレクイエム', duration: 128 },
  { title: 'ミッドナイト・エクスプレス2', duration: 142 },
  { title: 'ねこと魔法の図書館', duration: 96 },
  { title: '深海調査隊', duration: 115 },
  { title: 'さよなら、夏の終わり', duration: 109 },
  { title: 'ギャラクシー・ウォーズ 新章', duration: 156 },
  { title: '探偵は二度ベルを鳴らす', duration: 121 },
];

const FORMATS = ['字幕', '吹替', 'IMAX', '4DX', undefined];

/** 同じ入力なら同じ値を返す簡易乱数（毎回ランダムだと確認しにくいので） */
function seeded(n: number): number {
  const x = Math.sin(n * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function buildTheaters(query: SearchQuery): Theater[] {
  return THEATER_SEEDS.map(([name, north, east], i) => ({
    id: `t${i}`,
    name,
    address: '（仮データ）',
    location: offset(query.origin, north, east),
  }));
}

function buildShowings(theaters: Theater[], now: Date): Showing[] {
  // 15 分単位に切り上げた時刻を基準に、今日の上映を並べる
  const base = new Date(now);
  base.setSeconds(0, 0);
  base.setMinutes(Math.ceil(base.getMinutes() / 15) * 15);

  const showings: Showing[] = [];
  theaters.forEach((theater, ti) => {
    for (let k = 0; k < 6; k++) {
      const r = seeded(ti * 31 + k);
      const movie = MOVIES[Math.floor(r * MOVIES.length)];
      const startsAt = new Date(base.getTime() + (k * 35 + Math.floor(r * 4) * 10 - 10) * 60_000);
      showings.push({
        id: `${theater.id}-s${k}`,
        theaterId: theater.id,
        movieTitle: movie.title,
        startsAt,
        durationMinutes: movie.duration,
        format: FORMATS[Math.floor(seeded(ti * 7 + k * 3) * FORMATS.length)],
      });
    }
  });
  return showings;
}

export const mockProvider: ShowtimeProvider = {
  async listTheaters(near) {
    return buildTheaters({ origin: near, radiusKm: 0, withinMinutes: 0 });
  },

  async search(query) {
    // 通信している雰囲気を出す
    await new Promise((resolve) => setTimeout(resolve, 600));

    const now = query.at ?? new Date();
    const deadline = now.getTime() + query.withinMinutes * 60_000;
    const theaters = buildTheaters(query);
    const byId = new Map(theaters.map((t) => [t.id, t]));

    const results: ShowingResult[] = [];
    for (const s of buildShowings(theaters, now)) {
      const theater = byId.get(s.theaterId)!;
      const d = distanceKm(query.origin, theater.location);
      const t = s.startsAt.getTime();
      if (d <= query.radiusKm && t >= now.getTime() && t <= deadline) {
        results.push({ ...s, theater, distanceKm: d });
      }
    }
    return results;
  },
};
