import type { ReactNode } from 'react';
import { View } from 'react-native';

import { MAX_DAYS_AHEAD } from '../lib/plan';

type Props = { value: Date; onChange: (d: Date) => void; children: ReactNode };

const pad2 = (n: number) => String(n).padStart(2, '0');
/** <input type="datetime-local"> が使う「2026-12-14T18:30」形式（端末の時刻で） */
const toLocal = (d: Date) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

/**
 * ブラウザ（Safari）版：中身（タイムサーキット）の上に透明な日時入力欄を重ねる。
 * タップすると iPhone の日付・時刻のくるくる（ホイール）が出る。
 */
export function DateTimeInput({ value, onChange, children }: Props) {
  const now = new Date();
  const max = new Date(now.getTime() + MAX_DAYS_AHEAD * 24 * 3600_000);
  return (
    <View>
      {children}
      <input
        type="datetime-local"
        aria-label="そのときの日時"
        value={toLocal(value)}
        min={toLocal(now)}
        max={toLocal(max)}
        onChange={(e) => {
          const d = new Date(e.currentTarget.value);
          if (!Number.isNaN(d.getTime())) onChange(d);
        }}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          opacity: 0,
          cursor: 'pointer',
          // 16px 未満だと iPhone がタップ時に画面を拡大してしまう
          fontSize: 16,
          border: 0,
          padding: 0,
          margin: 0,
        }}
      />
    </View>
  );
}
