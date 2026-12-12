import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatStartsIn, formatTime } from '../lib/format';
import { formatDistance } from '../lib/geo';
import { colors } from '../lib/theme';
import { OFFICIAL_SITES } from '../lib/officialSites';
import type { ShowingResult } from '../lib/types';

type Props = {
  item: ShowingResult;
  now: Date;
  onPress?: () => void;
  /** 映画館名を省略する（映画館ごとの一覧の中で使うとき） */
  hideTheater?: boolean;
  /** 映画名を「予約サイトへのリンク」として見せる（地図の下の一覧で使う） */
  showLink?: boolean;
  /** 映画名の部分だけを押したときの動き（行の他の部分は onPress） */
  onTitlePress?: () => void;
};

/** MovieWalker の映画館ページ（予約ページが無い上映のときの行き先）かどうか */
function isTheaterPageUrl(url: string): boolean {
  return /moviewalker\.jp\/th\d+\/schedule/.test(url);
}

export type ShowingLink = { url: string; label: string };

/**
 * その回をタップしたときに開く先。公式を優先する：
 * 1. その回の公式予約ページ（上映データに入っているもの）
 * 2. 映画館の公式サイト（officialSites.ts で確認済みのもの）
 * 3. どちらも無ければ MovieWalker の映画館ページ
 */
export function showingLink(item: ShowingResult): ShowingLink | undefined {
  const url = item.bookingUrl;
  if (url && !isTheaterPageUrl(url)) return { url, label: '予約 ›' };
  const official = OFFICIAL_SITES[item.theaterId];
  if (official) return { url: official, label: '公式サイト ›' };
  if (url) return { url, label: '上映ページ ›' };
  return undefined;
}

export function ShowingRow({ item, now, onPress, hideTheater, showLink, onTitlePress }: Props) {
  const minutesLeft = (item.startsAt.getTime() - now.getTime()) / 60_000;
  const end = new Date(item.startsAt.getTime() + item.durationMinutes * 60_000);
  const link = showLink ? showingLink(item) : undefined;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <View style={styles.timeCol}>
        <Text style={styles.time}>{formatTime(item.startsAt)}</Text>
        <Text style={[styles.startsIn, minutesLeft <= 15 && { color: colors.soon }]}>
          {formatStartsIn(item.startsAt, now)}
        </Text>
      </View>
      <View style={styles.body}>
        <Pressable
          onPress={onTitlePress}
          disabled={!onTitlePress}
          hitSlop={6}
          style={({ pressed }) => [styles.titleRow, pressed && { opacity: 0.5 }]}
        >
          <Text style={[styles.title, link && styles.titleLink]} numberOfLines={1}>
            {item.movieTitle}
          </Text>
          {link && <Text style={styles.linkTag}>{link.label}</Text>}
        </Pressable>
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
  timeCol: { width: 72 },
  time: { color: colors.text, fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
  startsIn: { color: colors.sub, fontSize: 12, marginTop: 2 },
  body: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', maxWidth: '100%' },
  title: { color: colors.text, fontSize: 16, fontWeight: '700', flexShrink: 1 },
  titleLink: { textDecorationLine: 'underline' },
  linkTag: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  theater: { color: colors.text, fontSize: 14 },
  meta: { color: colors.sub, fontSize: 12 },
});
