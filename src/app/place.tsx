import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlaceMap } from '../components/PlaceMap';
import { distanceKm, formatDistance } from '../lib/geo';
import { locate } from '../lib/locate';
import { type Place, setPlace, usePlan } from '../lib/plan';
import { showtimeProvider } from '../lib/provider';
import { colors } from '../lib/theme';
import type { LatLng, Theater } from '../lib/types';

/** 位置情報も前の場所も無いときの地図の中心（東京駅） */
const TOKYO: LatLng = { latitude: 35.6812, longitude: 139.7671 };

/** 全角・半角、大文字・小文字、空白の違いを無視して比べる */
const norm = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, '');

/**
 * 「その時いる場所」を選ぶ画面。
 * ・地図をタップ ・現在地 ・映画館名で探す の 3 通り。外部の住所検索サービスは使わない。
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
          onChangeText={setQuery}
          placeholder="🎬 映画館名で探す（例：新宿）"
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

        {query.trim() !== '' && (
          <View style={styles.results}>
            {theaterError ? (
              <Text style={styles.note}>映画館の一覧を読めませんでした（{theaterError}）</Text>
            ) : !theaters ? (
              <ActivityIndicator color={colors.sub} style={{ padding: 16 }} />
            ) : (
              <FlatList
                data={matches}
                keyExtractor={(t) => t.id}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <Pressable style={styles.item} onPress={() => pickTheater(item)}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <Text style={styles.itemSub} numberOfLines={1}>
                      {item.address}
                    </Text>
                  </Pressable>
                )}
                ListEmptyComponent={<Text style={styles.note}>見つかりません。地図をタップして選べます。</Text>}
              />
            )}
          </View>
        )}
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}>
        <Text style={styles.picked} numberOfLines={2}>
          {picked ? `📍 ${picked.label}` : '地図をタップして、その時いる場所を選んでください'}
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
