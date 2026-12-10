import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CIRCUIT_COLORS, type CircuitColor, Segment } from './TimeCircuit';

type Props = {
  label: string;
  unit: string;
  options: number[];
  value: number;
  onChange: (value: number) => void;
  color: CircuitColor;
};

/** タイムサーキットのキーパッド風の選択ボタン。選ばれたものだけが光る */
export function SegmentChoice({ label, unit, options, value, onChange, color }: Props) {
  const c = CIRCUIT_COLORS[color];
  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.unit}>{unit}</Text>
      </View>
      <View style={styles.row}>
        {options.map((o) => {
          const selected = o === value;
          return (
            <Pressable
              key={o}
              onPress={() => onChange(o)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={`${o}${unit}`}
              style={({ pressed }) => [styles.key, selected && { borderColor: c }, pressed && styles.keyPressed]}
            >
              <View style={{ opacity: selected ? 1 : 0.6 }}>
                <Segment text={String(o)} color={selected ? c : '#9AA0A6'} size={18} />
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: {
    backgroundColor: '#B3201B',
    color: '#FFF',
    // 読みやすいよう 11px → 14px に
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 2,
    overflow: 'hidden',
  },
  unit: { color: '#C9CED3', fontSize: 14, fontWeight: '700', letterSpacing: 1 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  key: {
    minWidth: 58,
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 10,
    backgroundColor: '#120A08',
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#3A3F44',
  },
  keyPressed: { transform: [{ scale: 0.96 }] },
});
