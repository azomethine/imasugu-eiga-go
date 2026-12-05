import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../lib/theme';
import type { LatLng, Theater } from '../lib/types';

type Props = {
  origin: LatLng;
  radiusKm: number;
  theaters: Theater[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
};

/** react-native-maps は Web 非対応なので、ブラウザ確認用の簡易表示 */
export function ResultsMap({ theaters, selectedId, onSelect }: Props) {
  return (
    <View style={styles.box}>
      <Text style={styles.note}>地図は iPhone で表示されます（Web では簡易表示）</Text>
      {theaters.map((t) => (
        <Pressable key={t.id} onPress={() => onSelect(t.id)}>
          <Text style={[styles.item, t.id === selectedId && { color: colors.soon }]}>📍 {t.name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { ...StyleSheet.absoluteFill, padding: 20, gap: 10 },
  note: { color: colors.sub, marginBottom: 8 },
  item: { color: colors.text, fontSize: 16 },
});
