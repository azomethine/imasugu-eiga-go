import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { ChoiceRow } from '../components/ChoiceRow';
import { ResultsMap } from '../components/ResultsMap';
import { ShowingRow, showingLink } from '../components/ShowingRow';
import { directionsUrl, formatDateTime } from '../lib/format';
import { formatDistance } from '../lib/geo';
import type { WalkRoute } from '../lib/route';
import { showtimeProvider } from '../lib/provider';
import { colors } from '../lib/theme';
import type { ShowingResult, Theater } from '../lib/types';

/** その回の予約ページ（公式優先）を Safari で開く */
function openShowingLink(item: ShowingResult) {
  const link = showingLink(item);
  if (link) Linking.openURL(link.url);
}

type View_ = 'list' | 'map';
type Sort = 'distance' | 'time';

const VIEW_OPTIONS: { value: View_; label: string }[] = [
  { value: 'list', label: '📋 リスト' },
  { value: 'map', label: '🗺 地図' },
];
const SORT_OPTIONS: { value: Sort; label: string }[] = [
  { value: 'distance', label: '近い順' },
  { value: 'time', label: '早い順' },
];

const byTime = (a: ShowingResult, b: ShowingResult) => a.startsAt.getTime() - b.startsAt.getTime();

/** 1 分ごとに更新される現在時刻（「あと◯分」表示用） */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export default function ResultsScreen() {
  const params = useLocalSearchParams<{ lat: string; lng: string; radius: string; within: string; at?: string }>();
  const origin = useMemo(
    () => ({ latitude: Number(params.lat), longitude: Number(params.lng) }),
    [params.lat, params.lng],
  );
  const radiusKm = Number(params.radius);
  const withinMinutes = Number(params.within);
  // そのとき そこから映画へGO：この日時を基準に探す（無ければいますぐ ここから映画へGO）
  const atMs = params.at ? Number(params.at) : null;

  const realNow = useNow();
  // 「あと◯分」の基準になる時刻。そのときモードでは入れた日時（過ぎたら今）
  const now = useMemo(
    () => (atMs && atMs > realNow.getTime() ? new Date(atMs) : realNow),
    [atMs, realNow],
  );
  const conditionText = atMs ? `${formatDateTime(new Date(atMs))}から${withinMinutes}分以内` : `${withinMinutes}分以内`;
  const [results, setResults] = useState<ShowingResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View_>('list');
  const [sort, setSort] = useState<Sort>('time');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // 地図に描いた歩きの最短ルート（Safari 版のみ）
  const [route, setRoute] = useState<WalkRoute | null>(null);
  // 上映情報パネルの高さ（地図のピントを合わせるときにこの分を避ける）
  const [sheetHeight, setSheetHeight] = useState(0);
  // 小さい画面では上映一覧を短くして、地図（ルート）が見える範囲を広げる
  const { height: windowHeight } = useWindowDimensions();
  const sheetListMax = Math.min(240, Math.round(windowHeight * 0.25));

  const load = useCallback(async () => {
    setError(null);
    setResults(null);
    try {
      const at = atMs && atMs > Date.now() ? new Date(atMs) : undefined;
      setResults(await showtimeProvider.search({ origin, radiusKm, withinMinutes, at }));
    } catch (e) {
      setError(`上映情報を取得できませんでした\n（${(e as Error).message}）`);
    }
  }, [origin, radiusKm, withinMinutes, atMs]);

  useEffect(() => {
    // 条件が変わったら取り直す
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  // 開始時刻を過ぎた上映は自動で消す（移動手段による区別や絞り込みはしない）
  const visible = useMemo(
    () => (results ?? []).filter((r) => r.startsAt.getTime() >= now.getTime()),
    [results, now],
  );

  const sorted = useMemo(
    () =>
      [...visible].sort((a, b) =>
        sort === 'distance' ? a.distanceKm - b.distanceKm || byTime(a, b) : byTime(a, b) || a.distanceKm - b.distanceKm,
      ),
    [visible, sort],
  );

  const theaters = useMemo(() => {
    const m = new Map<string, Theater>();
    visible.forEach((r) => m.set(r.theater.id, r.theater));
    return [...m.values()];
  }, [visible]);

  const selected = selectedId ? visible.filter((r) => r.theater.id === selectedId).sort(byTime) : [];

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>{error}</Text>
        <Pressable onPress={load} style={styles.retry}>
          <Text style={styles.retryText}>もう一度</Text>
        </Pressable>
      </View>
    );
  }

  if (!results) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={styles.loadingText}>
          半径{radiusKm}km・{conditionText}の上映を検索中…
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <ChoiceRow options={VIEW_OPTIONS} value={view} onChange={setView} />
        {view === 'list' && <ChoiceRow options={SORT_OPTIONS} value={sort} onChange={setSort} />}
      </View>
      <Text style={styles.summary}>
        {theaters.length}館・{visible.length}件（半径{radiusKm}km／{conditionText}）
      </Text>

      {view === 'list' ? (
        <FlatList
          data={sorted}
          keyExtractor={(r) => r.id}
          renderItem={({ item }) => (
            <ShowingRow
              item={item}
              now={now}
              showLink
              onTitlePress={() => openShowingLink(item)}
              onPress={() => {
                setSelectedId(item.theater.id);
                setView('map');
              }}
            />
          )}
          ListEmptyComponent={
            <Text style={[styles.empty, { padding: 32 }]}>
              条件に合う上映がありません。{'\n'}距離か時間を広げてみてください。
            </Text>
          }
        />
      ) : (
        <View style={{ flex: 1 }}>
          <ResultsMap
            origin={origin}
            radiusKm={radiusKm}
            theaters={theaters}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onRoute={setRoute}
            bottomInset={selected.length > 0 ? sheetHeight : 0}
          />
          {selected.length > 0 && (
            <View style={styles.sheet} onLayout={(e) => setSheetHeight(e.nativeEvent.layout.height)}>
              <View style={styles.sheetHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sheetTitle}>{selected[0].theater.name}</Text>
                  <Text style={styles.sheetSub}>
                    {route
                      ? `道のり${formatDistance(route.distanceKm)}（徒歩約${route.minutes}分）`
                      : `直線${formatDistance(selected[0].distanceKm)}`}
                    ・{selected.length}件
                  </Text>
                </View>
                <Pressable
                  style={styles.routeButton}
                  onPress={() =>
                    Linking.openURL(
                      directionsUrl(selected[0].theater.location.latitude, selected[0].theater.location.longitude),
                    )
                  }
                >
                  <Text style={styles.routeText}>ルート</Text>
                </Pressable>
              </View>
              <FlatList
                data={selected}
                keyExtractor={(r) => r.id}
                renderItem={({ item }) => (
                  <ShowingRow
                    item={item}
                    now={now}
                    hideTheater
                    showLink
                    onPress={() => openShowingLink(item)}
                    onTitlePress={() => openShowingLink(item)}
                  />
                )}
                style={{ maxHeight: sheetListMax }}
              />
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, backgroundColor: colors.bg },
  loadingText: { color: colors.sub, fontSize: 14 },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  summary: { color: colors.sub, fontSize: 13, paddingHorizontal: 16, paddingVertical: 10 },
  empty: { color: colors.sub, fontSize: 15, textAlign: 'center', lineHeight: 22 },
  retry: { backgroundColor: colors.accent, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 20 },
  retryText: { color: colors.accentText, fontWeight: '700' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.card,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 14,
    paddingBottom: 24,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 6 },
  sheetTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  sheetSub: { color: colors.sub, fontSize: 13, marginTop: 2 },
  routeButton: { backgroundColor: colors.accent, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 16 },
  routeText: { color: colors.accentText, fontWeight: '700' },
});
