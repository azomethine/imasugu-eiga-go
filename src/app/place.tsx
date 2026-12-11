import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlaceMap } from '../components/PlaceMap';
import { distanceKm, formatDistance } from '../lib/geo';
import { locate } from '../lib/locate';
import { type FoundPlace, ENABLED as PLACE_SEARCH_ENABLED, searchPlaces } from '../lib/placeSearch';
import { type Place, setPlace, usePlan } from '../lib/plan';
import { showtimeProvider } from '../lib/provider';
import { colors } from '../lib/theme';
import type { LatLng, Theater } from '../lib/types';

/** 位置情報も前の場所も無いときの地図の中心（東京駅） */
const TOKYO: LatLng = { latitude: 35.6812, longitude: 139.7671 };

/** 全角・半角、大文字・小文字、空白の違いを無視して比べる */
const norm = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, '');

/** 検索結果の一覧に並べる行 */
type Row =
  | { kind: 'search'; key: string }
  | { kind: 'header'; key: string; title: string }
  | { kind: 'note'; key: string; text: string }
  | { kind: 'place'; key: string; place: FoundPlace }
  | { kind: 'theater'; key: string; theater: Theater }
  | { kind: 'credit'; key: string };

/**
 * 「そのときいる場所」を選ぶ画面。
 * ・地図をタップ ・現在地 ・映画館名で探す ・駅名/お店名/地名で探す の 4 通り。
 * 駅名などは検索ボタンを押したときだけ OpenStreetMap の Nominatim に問い合わせる（placeSearch.ts）。
 */
export default function PlaceScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ lat?: string; lng?: string }>();
  const plan = usePlan();
  const [center, setCenter] = useState<LatLng>(() =>
    plan.place
      ? plan.place.coords
      : params.lat && params.lng
        ? { latitude: Number(params.lat), longitude: Number(params.lng) }
        : TOKYO,
  );
  const [picked, setPicked] = useState<Place | null>(plan.place);
  const [theaters, setTheaters] = useState<Theater[] | null>(null);
  const [theaterError, setTheaterError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  /** 駅名・お店名の検索結果。どの言葉で探した結果かも覚えておく */
  const [found, setFound] = useState<{ q: string; places: FoundPlace[] } | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    showtimeProvider
      .listTheaters(center)
      .then(setTheaters)
      .catch((e: Error) => setTheaterError(e.message));
    // 映画館の一覧は最初に 1 回だけ取る
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const matches = useMemo(() => {
    const q = norm(query);
    if (!q || !theaters) return [];
    return theaters.filter((t) => norm(t.name).includes(q) || norm(t.address).includes(q)).slice(0, 30);
  }, [query, theaters]);

  /** 地図でタップした場所の名前：近くに映画館があれば「◯◯の近く」 */
  const labelFor = (p: LatLng): string => {
    let best: { t: Theater; d: number } | null = null;
    for (const t of theaters ?? []) {
      const d = distanceKm(p, t.location);
      if (!best || d < best.d) best = { t, d };
    }
    return best && best.d <= 1.5
      ? `地図で選んだ場所（${best.t.name}から${formatDistance(best.d)}）`
      : '地図で選んだ場所';
  };

  const useCurrent = async () => {
    setLocating(true);
    setLocError(null);
    const r = await locate();
    setLocating(false);
    if (!r.ok) {
      setLocError(r.reason);
      return;
    }
    setPicked({ coords: r.coords, label: r.label });
    setCenter(r.coords);
  };

  const pickTheater = (t: Theater) => {
    setPicked({ coords: t.location, label: t.name });
    setCenter(t.location);
    setQuery('');
  };

  const pickFound = (p: FoundPlace) => {
    setPicked({ coords: p.coords, label: p.name });
    setCenter(p.coords);
    setQuery('');
    setFound(null);
  };

  const runSearch = async () => {
    const q = query.trim();
    if (!q || searching || !PLACE_SEARCH_ENABLED) return;
    setSearching(true);
    setSearchError(null);
    try {
      setFound({ q, places: await searchPlaces(q) });
    } catch (e) {
      setSearchError(e instanceof Error ? e.message : '場所の検索に失敗しました');
    } finally {
      setSearching(false);
    }
  };

  const changeQuery = (text: string) => {
    setQuery(text);
    setSearchError(null);
  };

  const q = query.trim();
  const shownPlaces = found && found.q === q ? found.places : null;
  const rows: Row[] = [];
  if (PLACE_SEARCH_ENABLED) {
    if (shownPlaces) {
      rows.push({ kind: 'header', key: 'h-place', title: '駅・お店・地名' });
      if (shownPlaces.length === 0) rows.push({ kind: 'note', key: 'n-place', text: '見つかりませんでした' });
      for (const p of shownPlaces) rows.push({ kind: 'place', key: `p-${p.id}`, place: p });
      rows.push({ kind: 'credit', key: 'credit' });
    } else {
      rows.push({ kind: 'search', key: 'search' });
      if (searchError) rows.push({ kind: 'note', key: 'n-err', text: searchError });
    }
  }
  if (theaterError) {
    rows.push({ kind: 'note', key: 'n-th', text: `映画館の一覧を読めませんでした（${theaterError}）` });
  } else if (theaters && matches.length > 0) {
    rows.push({ kind: 'header', key: 'h-th', title: '映画館' });
    for (const t of matches) rows.push({ kind: 'theater', key: `t-${t.id}`, theater: t });
  }

  const renderRow = ({ item }: { item: Row }) => {
    switch (item.kind) {
      case 'search':
        return (
          <Pressable style={[styles.item, styles.searchRow]} onPress={runSearch} disabled={searching}>
            {searching ? (
              <ActivityIndicator color={colors.sub} />
            ) : (
              <Text style={styles.searchText} numberOfLines={1}>
                🔍 「{q}」を駅・お店・地名で探す
              </Text>
            )}
          </Pressable>
        );
      case 'header':
        return <Text style={styles.header}>{item.title}</Text>;
      case 'note':
        return <Text style={styles.note}>{item.text}</Text>;
      case 'credit':
        return <Text style={styles.credit}>場所の検索：© OpenStreetMap contributors（Nominatim）</Text>;
      case 'place':
        return (
          <Pressable style={styles.item} onPress={() => pickFound(item.place)}>
            <Text style={styles.itemName}>📍 {item.place.name}</Text>
            <Text style={styles.itemSub} numberOfLines={1}>
              {item.place.address}
            </Text>
          </Pressable>
        );
      case 'theater':
        return (
          <Pressable style={styles.item} onPress={() => pickTheater(item.theater)}>
            <Text style={styles.itemName}>🎬 {item.theater.name}</Text>
            <Text style={styles.itemSub} numberOfLines={1}>
              {item.theater.address}
            </Text>
          </Pressable>
        );
    }
  };

  const confirm = () => {
    if (!picked) return;
    setPlace(picked);
    router.back();
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <TextInput
          value={query}
          onChangeText={changeQuery}
          onSubmitEditing={runSearch}
          placeholder={PLACE_SEARCH_ENABLED ? '🔍 駅名・お店・映画館（例：新宿駅）' : '🎬 映画館名で探す（例：新宿）'}
          placeholderTextColor={colors.sub}
          style={styles.input}
          clearButtonMode="while-editing"
          returnKeyType="search"
        />
      </View>

      <View style={{ flex: 1 }}>
        <PlaceMap
          center={center}
          picked={picked?.coords ?? null}
          onPick={(p) => setPicked({ coords: p, label: labelFor(p) })}
        />

        {q !== '' && (
          <View style={styles.results}>
            {!theaters && !theaterError && !PLACE_SEARCH_ENABLED ? (
              <ActivityIndicator color={colors.sub} style={{ padding: 16 }} />
            ) : (
              <FlatList
                data={rows}
                keyExtractor={(r) => r.key}
                keyboardShouldPersistTaps="handled"
                renderItem={renderRow}
                ListEmptyComponent={<Text style={styles.note}>見つかりません。地図をタップして選べます。</Text>}
              />
            )}
          </View>
        )}
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}>
        <Text style={styles.picked} numberOfLines={2}>
          {picked ? `📍 ${picked.label}` : '地図をタップして、そのときいる場所を選んでください'}
        </Text>
        {locError && <Text style={styles.error}>{locError}</Text>}
        <View style={styles.buttons}>
          <Pressable onPress={useCurrent} disabled={locating} style={[styles.button, styles.sub]}>
            <Text style={styles.subText}>{locating ? '取得中…' : '現在地にする'}</Text>
          </Pressable>
          <Pressable onPress={confirm} disabled={!picked} style={[styles.button, styles.main, !picked && { opacity: 0.4 }]}>
            <Text style={styles.mainText}>ここにする</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  searchBar: { padding: 10, backgroundColor: colors.bg },
  input: {
    backgroundColor: colors.card,
    color: colors.text,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 9,
    // 16px 未満だと iPhone が入力時に画面を拡大してしまう
    fontSize: 16,
  },
  results: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    maxHeight: '70%',
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderColor: colors.border,
    zIndex: 1000,
  },
  item: { paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.border },
  itemName: { color: colors.text, fontSize: 15, fontWeight: '700' },
  itemSub: { color: colors.sub, fontSize: 12, marginTop: 2 },
  note: { color: colors.sub, fontSize: 14, padding: 16, textAlign: 'center' },
  searchRow: { minHeight: 44, justifyContent: 'center' },
  searchText: { color: colors.accent, fontSize: 15, fontWeight: '700' },
  header: { color: colors.sub, fontSize: 12, fontWeight: '700', paddingHorizontal: 14, paddingTop: 10, paddingBottom: 4 },
  credit: { color: colors.sub, fontSize: 11, paddingHorizontal: 14, paddingVertical: 8 },
  bottom: { backgroundColor: colors.card, paddingHorizontal: 14, paddingTop: 12, gap: 8 },
  picked: { color: colors.text, fontSize: 14 },
  error: { color: colors.soon, fontSize: 13 },
  buttons: { flexDirection: 'row', gap: 10 },
  button: { flex: 1, borderRadius: 10, paddingVertical: 11, alignItems: 'center' },
  sub: { backgroundColor: '#2A2E37' },
  subText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  main: { backgroundColor: colors.accent },
  mainText: { color: colors.accentText, fontSize: 15, fontWeight: '800' },
});
