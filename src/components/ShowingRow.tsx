import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatStartsIn, formatTime } from '../lib/format';
import { formatDistance } from '../lib/geo';
import { colors } from '../lib/theme';
import type { ShowingResult } from '../lib/types';

type Props = {
  item: ShowingResult;
  now: Date;
  onPress?: () => void;
  /** 映画館名を省略する（映画館ごとの一覧の中で使うとき） */
  hideTheater?: boolean;
  /** 歩きでは間に合わないかもしれない上映（薄く表示して印を付ける） */
  late?: boolean;
};

export function ShowingRow({ item, now, onPress, hideTheater, late }: Props) {
  const minutesLeft = (item.startsAt.getTime() - now.getTime()) / 60_000;
  const end = new Date(item.startsAt.getTime() + item.durationMinutes * 60_000);

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, late && styles.lateRow, pressed && { opacity: 0.7 }]}>
      <View style={styles.timeCol}>
        <Text style={styles.time}>{formatTime(item.startsAt)}</Text>
        <Text style={[styles.startsIn, minutesLeft <= 15 && { color: colors.soon }]}>
          {formatStartsIn(item.startsAt, now)}
        </Text>
        {late && <Text style={styles.lateTag}>🚕 急げば</Text>}
      </View>
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          {item.movieTitle}
        </Text>
        {!hideTheater && (
          <Text style={styles.theater} numberOfLines={1}>
            {item.theater.name}・{formatDistance(item.distanceKm)}
          </Text>
        )}
        <Text style={styles.meta}>
          {item.durationMinutes > 0 ? `${item.durationMinutes}分（〜${formatTime(end)}）` : '上映時間不明'}
          {item.format ? `・${item.format}` : ''}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  lateRow: { opacity: 0.55 },
  lateTag: { color: colors.soon, fontSize: 11, fontWeight: '700', marginTop: 2 },
  timeCol: { width: 72 },
  time: { color: colors.text, fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
  startsIn: { color: colors.sub, fontSize: 12, marginTop: 2 },
  body: { flex: 1, gap: 2 },
  title: { color: colors.text, fontSize: 16, fontWeight: '700' },
  theater: { color: colors.text, fontSize: 14 },
  meta: { color: colors.sub, fontSize: 12 },
});
