import { StyleSheet, Text, View } from 'react-native';

/**
 * バック・トゥ・ザ・フューチャーのデロリアンの「タイムサーキット」風表示。
 * MONTH / DAY / YEAR / AM・PM / HOUR : MIN を 7 セグメント風に並べる。
 */

export const CIRCUIT_COLORS = {
  red: '#FF4A1C',
  green: '#3DFF5C',
  yellow: '#FFB300',
} as const;
export type CircuitColor = keyof typeof CIRCUIT_COLORS;

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const pad2 = (n: number) => String(n).padStart(2, '0');

type SegProps = {
  text: string;
  color: string;
  size: number;
  /** 14 セグメント（英字用）か 7 セグメント（数字用）か */
  alpha?: boolean;
};

/** 光っていないセグメントもうっすら見せて、本物の表示管っぽくする */
export function Segment({ text, color, size, alpha }: SegProps) {
  const fontFamily = alpha ? 'DSEG14' : 'DSEG7';
  const ghost = (alpha ? '~' : '8').repeat(text.length);
  const glow = { textShadowColor: color, textShadowRadius: size / 3, textShadowOffset: { width: 0, height: 0 } };
  return (
    <View>
      <Text style={[styles.seg, { fontFamily, fontSize: size, color, opacity: 0.1 }]}>{ghost}</Text>
      <Text style={[styles.seg, styles.segLit, { fontFamily, fontSize: size, color }, glow]}>{text}</Text>
    </View>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.window}>{children}</View>
    </View>
  );
}

type Props = {
  title: string;
  date: Date;
  color: CircuitColor;
  size?: number;
  /** コロンを点滅させる（PRESENT TIME 用） */
  colonOn?: boolean;
};

export function TimeCircuit({ title, date, color, size = 20, colonOn = true }: Props) {
  const c = CIRCUIT_COLORS[color];
  const h = date.getHours();
  const pm = h >= 12;
  const lamp = (on: boolean) => [styles.lamp, on && { backgroundColor: c, shadowColor: c, shadowOpacity: 1 }];

  return (
    <View style={styles.panel}>
      <View style={styles.row}>
        <Field label="MONTH">
          <Segment text={MONTHS[date.getMonth()]} color={c} size={size} alpha />
        </Field>
        <Field label="DAY">
          <Segment text={pad2(date.getDate())} color={c} size={size} />
        </Field>
        <Field label="YEAR">
          <Segment text={String(date.getFullYear())} color={c} size={size} />
        </Field>
        <View style={styles.ampm}>
          <Text style={styles.ampmLabel}>AM</Text>
          <View style={lamp(!pm)} />
          <Text style={styles.ampmLabel}>PM</Text>
          <View style={lamp(pm)} />
        </View>
        <Field label="HOUR">
          <Segment text={pad2(h % 12 === 0 ? 12 : h % 12)} color={c} size={size} />
        </Field>
        <View style={styles.colon}>
          <View style={[lamp(colonOn), styles.colonDot]} />
          <View style={[lamp(colonOn), styles.colonDot]} />
        </View>
        <Field label="MIN">
          <Segment text={pad2(date.getMinutes())} color={c} size={size} />
        </Field>
      </View>
      <View style={styles.plate}>
        <Text style={styles.plateText}>{title}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: '#8F959C',
    borderRadius: 6,
    borderWidth: 2,
    borderTopColor: '#C9CED3',
    borderLeftColor: '#B7BCC1',
    borderRightColor: '#5C6166',
    borderBottomColor: '#4B5055',
    paddingHorizontal: 6,
    paddingTop: 6,
    paddingBottom: 8,
    alignItems: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  field: { alignItems: 'center' },
  fieldLabel: {
    backgroundColor: '#B3201B',
    color: '#FFF',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
    paddingHorizontal: 5,
    paddingVertical: 1,
    marginBottom: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  window: {
    backgroundColor: '#120A08',
    borderRadius: 3,
    paddingHorizontal: 4,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  seg: { includeFontPadding: false },
  segLit: { position: 'absolute', left: 0, top: 0 },
  ampm: { alignItems: 'center', gap: 2, paddingBottom: 2 },
  ampmLabel: { fontSize: 7, fontWeight: '800', color: '#B3201B', backgroundColor: '#DDD', paddingHorizontal: 2 },
  lamp: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#3A3A3A',
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
  },
  colon: { gap: 8, paddingBottom: 9, paddingHorizontal: 1 },
  colonDot: { width: 5, height: 5 },
  plate: {
    marginTop: 6,
    backgroundColor: '#151515',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 2,
  },
  plateText: { color: '#F2F2F2', fontSize: 11, fontWeight: '800', letterSpacing: 2 },
});
