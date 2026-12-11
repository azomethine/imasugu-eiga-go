import { type ReactNode, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../lib/theme';

type Props = { value: Date; onChange: (d: Date) => void; children: ReactNode };

const STEPS: { label: string; minutes: number }[] = [
  { label: '1日', minutes: 24 * 60 },
  { label: '1時間', minutes: 60 },
  { label: '10分', minutes: 10 },
];

/**
 * iPhone アプリ版：タイムサーキットをタップすると、日時を前後に動かすボタンが出る。
 * （ブラウザ版は DateTimeInput.web.tsx で iPhone 標準の日時入力を使う）
 */
export function DateTimeInput({ value, onChange, children }: Props) {
  const [open, setOpen] = useState(false);
  const shift = (min: number) => onChange(new Date(value.getTime() + min * 60_000));
  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityLabel="そのときの日時を変える">
        {children}
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            {children}
            {STEPS.map((s) => (
              <View key={s.label} style={styles.row}>
                <Pressable style={styles.key} onPress={() => shift(-s.minutes)}>
                  <Text style={styles.keyText}>− {s.label}</Text>
                </Pressable>
                <Pressable style={styles.key} onPress={() => shift(s.minutes)}>
                  <Text style={styles.keyText}>＋ {s.label}</Text>
                </Pressable>
              </View>
            ))}
            <Pressable style={styles.done} onPress={() => setOpen(false)}>
              <Text style={styles.doneText}>決定</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 16 },
  sheet: { backgroundColor: colors.card, borderRadius: 12, padding: 12, gap: 10 },
  row: { flexDirection: 'row', gap: 10 },
  key: { flex: 1, backgroundColor: '#120A08', borderRadius: 6, paddingVertical: 10, alignItems: 'center' },
  keyText: { color: colors.text, fontSize: 16, fontWeight: '700' },
  done: { backgroundColor: colors.accent, borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  doneText: { color: colors.accentText, fontSize: 16, fontWeight: '800' },
});
