import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AccountPanel } from '../components/AccountPanel';
import { SegmentChoice } from '../components/SegmentChoice';
import { TimeCircuit } from '../components/TimeCircuit';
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

  useEffect(() => {
    (async () => {
      // Safari は https で開いたページでしか現在地を渡さない
      if (Platform.OS === 'web' && typeof window !== 'undefined' && !window.isSecureContext) {
        setLoc({ status: 'fallback', coords: FALLBACK, reason: 'https で開いていないため現在地を使えません' });
        return;
      }
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setLoc({ status: 'fallback', coords: FALLBACK, reason: '位置情報が許可されていません' });
          return;
        }
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        let label = '現在地';
        try {
          const [place] = await Location.reverseGeocodeAsync(coords);
          if (place) label = [place.city, place.district ?? place.street].filter(Boolean).join(' ');
        } catch {
          // 住所が取れなくても検索はできるので無視
        }
        setLoc({ status: 'ok', coords, label: label || '現在地' });
      } catch {
        setLoc({ status: 'fallback', coords: FALLBACK, reason: '現在地を取得できませんでした' });
      }
    })();
  }, []);

  const search = () => {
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

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.circuits}>
        <TimeCircuit title="DESTINATION TIME" date={destination} color="red" />
        <TimeCircuit title="PRESENT TIME" date={now} color="green" colonOn={now.getSeconds() % 2 === 0} />
      </View>
      <Text style={styles.hint}>この時刻までに始まる上映を探します</Text>

      <View style={styles.controls}>
        <SegmentChoice
          label="上映開始まで"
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
        {loc.status === 'loading' ? (
          <View style={styles.locRow}>
            <ActivityIndicator color={colors.sub} />
            <Text style={styles.locText}>現在地を取得中…</Text>
          </View>
        ) : loc.status === 'ok' ? (
          <Text style={styles.locText}>📍 {loc.label}</Text>
        ) : (
          <Text style={styles.locText}>📍 東京駅を起点にします（{loc.reason}）</Text>
        )}
      </View>

      <Pressable
        onPress={search}
        disabled={loc.status === 'loading'}
        style={({ pressed }) => [
          styles.button,
          loc.status === 'loading' && styles.buttonDisabled,
          pressed && styles.buttonPressed,
        ]}
      >
        <Text style={styles.buttonText}>⚡ 今すぐ探す</Text>
        <Text style={styles.buttonSub}>88 MPH</Text>
      </Pressable>

      <AccountPanel />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32, gap: 16 },
  circuits: {
    gap: 10,
    padding: 10,
    backgroundColor: '#5E6368',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#3D4146',
  },
  hint: { color: colors.sub, fontSize: 12, textAlign: 'center', marginTop: -8 },
  controls: { gap: 18 },
  locationBox: {
    backgroundColor: colors.card,
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  locText: { color: colors.text, fontSize: 14 },
  button: {
    backgroundColor: '#E2401C',
    borderRadius: 10,
    paddingVertical: 14,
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
  buttonSub: { color: '#FFD9C7', fontSize: 10, fontWeight: '800', letterSpacing: 3, marginTop: 2 },
});
