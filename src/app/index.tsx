import { router, Stack } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AccountPanel } from '../components/AccountPanel';
import { AppHeader } from '../components/AppHeader';
import { DateTimeInput } from '../components/DateTimeInput';
import { ModeSwitch } from '../components/ModeSwitch';
import { SegmentChoice } from '../components/SegmentChoice';
import { TimeCircuit } from '../components/TimeCircuit';
import { locate } from '../lib/locate';
import { setAt, setMode, usePlan } from '../lib/plan';
import { colors } from '../lib/theme';
import type { LatLng } from '../lib/types';

const RADIUS_OPTIONS = [1, 3, 5, 10, 20];
const WITHIN_OPTIONS = [30, 60, 90, 120];

/** 1 秒ごとに進む現在時刻（PRESENT TIME とコロンの点滅用） */
function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** 位置情報が使えないときの代わり（東京駅） */
const FALLBACK: LatLng = { latitude: 35.6812, longitude: 139.7671 };

type LocState =
  | { status: 'loading' }
  | { status: 'ok'; coords: LatLng; label: string }
  | { status: 'fallback'; coords: LatLng; reason: string };

export default function SearchScreen() {
  const [radiusKm, setRadiusKm] = useState(5);
  const [withinMinutes, setWithinMinutes] = useState(60);
  const [loc, setLoc] = useState<LocState>({ status: 'loading' });
  const now = useClock();
  const destination = new Date(now.getTime() + withinMinutes * 60_000);
  const plan = usePlan();
  const then = plan.mode === 'then';
  // そのときモードで、入れた日時が過ぎてしまったら今を使う
  const at = plan.at.getTime() < now.getTime() ? now : plan.at;

  const refreshLocation = useCallback(async () => {
    setLoc({ status: 'loading' });
    const r = await locate();
    setLoc(r.ok ? { status: 'ok', coords: r.coords, label: r.label } : { status: 'fallback', coords: FALLBACK, reason: r.reason });
  }, []);

  useEffect(() => {
    // 画面を開いたら一度だけ現在地を取りに行く
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshLocation();
  }, [refreshLocation]);

  const canSearch = then ? plan.place !== null : loc.status !== 'loading';

  const search = () => {
    if (then) {
      if (!plan.place) return;
      router.push({
        pathname: '/results',
        params: {
          lat: String(plan.place.coords.latitude),
          lng: String(plan.place.coords.longitude),
          radius: String(radiusKm),
          within: String(withinMinutes),
          at: String(at.getTime()),
        },
      });
      return;
    }
    if (loc.status === 'loading') return;
    router.push({
      pathname: '/results',
      params: {
        lat: String(loc.coords.latitude),
        lng: String(loc.coords.longitude),
        radius: String(radiusKm),
        within: String(withinMinutes),
      },
    });
  };

  const pickPlace = () =>
    router.push({
      pathname: '/place',
      params:
        loc.status === 'ok' ? { lat: String(loc.coords.latitude), lng: String(loc.coords.longitude) } : {},
    });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen
        options={{
          title: then ? 'そのとき そこから映画へGO' : 'いまから ここから映画へGO',
          header: () =>
            then ? (
              <AppHeader lead="そのとき そこから" title="映画へ" accent="GO" />
            ) : (
              <AppHeader lead="いまから ここから" title="映画へ" accent="GO" />
            ),
        }}
      />
      <ModeSwitch value={plan.mode} onChange={setMode} />

      <View style={styles.circuits}>
        {then ? (
          <DateTimeInput value={at} onChange={setAt}>
            <TimeCircuit title="DESTINATION TIME ▶ タップで変更" date={at} color="red" />
          </DateTimeInput>
        ) : (
          <TimeCircuit title="DESTINATION TIME" date={destination} color="red" />
        )}
        <TimeCircuit title="PRESENT TIME" date={now} color="green" colonOn={now.getSeconds() % 2 === 0} />
      </View>

      <View style={styles.controls}>
        <SegmentChoice
          label={then ? 'そのときから' : '上映開始まで'}
          unit="MIN"
          options={WITHIN_OPTIONS}
          value={withinMinutes}
          onChange={setWithinMinutes}
          color="red"
        />
        <SegmentChoice
          label="映画館までの距離"
          unit="KM"
          options={RADIUS_OPTIONS}
          value={radiusKm}
          onChange={setRadiusKm}
          color="yellow"
        />
      </View>

      <View style={styles.locationBox}>
        {then ? (
          <Pressable onPress={pickPlace} style={styles.locRow} accessibilityRole="button">
            <Text style={[styles.locText, { flex: 1 }]} numberOfLines={1}>
              📍 {plan.place ? plan.place.label : 'そのときいる場所を選んでください'}
            </Text>
            <Text style={styles.retry}>{plan.place ? '変更 ›' : '選ぶ ›'}</Text>
          </Pressable>
        ) : loc.status === 'loading' ? (
          <View style={styles.locRow}>
            <ActivityIndicator color={colors.sub} />
            <Text style={styles.locText}>現在地を取得中…</Text>
          </View>
        ) : loc.status === 'ok' ? (
          <Text style={styles.locText}>📍 {loc.label}</Text>
        ) : (
          <View style={styles.fallback}>
            <Text style={styles.locText}>📍 東京駅を起点にします（{loc.reason}）</Text>
            {loc.reason.includes('許可') && (
              <Text style={styles.locHelp}>
                {Platform.OS === 'web'
                  ? 'iPhone の「設定」→「プライバシーとセキュリティ」→「位置情報サービス」→「Safari Web サイト」を「使用中のみ」か「確認」にしてから、下を押してください'
                  : 'iPhone の「設定」で、このアプリの位置情報を「使用中のみ」にしてから、下を押してください'}
              </Text>
            )}
            <Pressable onPress={refreshLocation} hitSlop={8}>
              <Text style={styles.retry}>現在地をもう一度取得する</Text>
            </Pressable>
          </View>
        )}
      </View>

      <Pressable
        onPress={search}
        disabled={!canSearch}
        style={({ pressed }) => [
          styles.button,
          !canSearch && styles.buttonDisabled,
          pressed && styles.buttonPressed,
        ]}
      >
        <Text style={styles.buttonText}>{then ? '🕰 そのときで探す' : '⚡ いますぐ探す'}</Text>
        <Text style={styles.buttonSub}>88 MPH</Text>
      </Pressable>

      <AccountPanel />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  // iPhone SE（縦 667px）でも縦スクロールなしで「いますぐ探す」まで 1 画面に収まるよう、余白を詰めている
  content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10, gap: 12 },
  circuits: {
    gap: 8,
    padding: 8,
    backgroundColor: '#5E6368',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#3D4146',
  },
  controls: { gap: 10 },
  locationBox: {
    backgroundColor: colors.card,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: colors.border,
  },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  locText: { color: colors.text, fontSize: 14 },
  fallback: { gap: 8 },
  locHelp: { color: colors.sub, fontSize: 12, lineHeight: 18 },
  retry: { color: colors.soon, fontSize: 14, fontWeight: '700' },
  button: {
    backgroundColor: '#E2401C',
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FF8A3D',
    shadowColor: '#FF4A1C',
    shadowOpacity: 0.6,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  buttonDisabled: { opacity: 0.5 },
  buttonPressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  buttonText: { color: '#FFF', fontSize: 18, fontWeight: '900' },
  buttonSub: { color: '#FFD9C7', fontSize: 10, fontWeight: '800', letterSpacing: 3, marginTop: 1 },
});
