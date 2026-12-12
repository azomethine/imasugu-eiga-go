import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Mode } from '../lib/plan';

const OPTIONS: { value: Mode; label: string; color: string }[] = [
  { value: 'now', label: '⚡ いますぐ', color: '#FF4A1C' },
  { value: 'then', label: '🕰 そのとき', color: '#3DFF5C' },
];

/** 「いますぐ ここから映画へGO」と「そのとき そこから映画へGO」を切り替えるスイッチ */
export function ModeSwitch({ value, onChange }: { value: Mode; onChange: (m: Mode) => void }) {
  return (
    <View style={styles.wrap} accessibilityRole="radiogroup">
      {OPTIONS.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            style={[styles.option, selected && { backgroundColor: '#120A08', borderColor: o.color }]}
          >
            <Text style={[styles.text, selected && { color: o.color }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    backgroundColor: '#2A2E37',
    borderRadius: 8,
    padding: 3,
    gap: 3,
  },
  option: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  text: { color: '#9AA0AA', fontSize: 15, fontWeight: '800', letterSpacing: 1 },
});
