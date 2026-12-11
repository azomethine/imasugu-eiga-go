export type LatLng = { latitude: number; longitude: number };

export type Theater = {
  id: string;
  name: string;
  address: string;
  location: LatLng;
};

export type Showing = {
  id: string;
  theaterId: string;
  movieTitle: string;
  /** 上映開始時刻 */
  startsAt: Date;
  /** 本編の長さ（分） */
  durationMinutes: number;
  /** 例: "IMAX", "字幕", "吹替" */
  format?: string;
  bookingUrl?: string;
};

export type SearchQuery = {
  origin: LatLng;
  radiusKm: number;
  withinMinutes: number;
  /** この時刻から withinMinutes 分以内に始まる上映を探す（無ければ今） */
  at?: Date;
};

/** 検索結果 1 件。上映情報に映画館と距離をくっつけたもの */
export type ShowingResult = Showing & {
  theater: Theater;
  distanceKm: number;
};

/**
 * 上映データの取得元。今はモック、後で本物の API / サーバーに差し替える。
 */
export interface ShowtimeProvider {
  search(query: SearchQuery): Promise<ShowingResult[]>;
  /** 映画館の一覧（「そのとき」の場所を映画館名で選ぶとき用）。near があればその周りの館 */
  listTheaters(near: LatLng): Promise<Theater[]>;
}
