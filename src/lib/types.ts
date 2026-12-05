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
}
