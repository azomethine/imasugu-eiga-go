import { Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '../lib/theme';

/**
 * 検索画面の見出し「今すぐ映画へGO」／「そのとき、その場所から映画へGO」。
 * lead を渡すと、その文字を小さめの 1 行目にして、title＋accent を大きな 2 行目に置く（長い見出しが 1 行に入らないため）。
 * バック・トゥ・ザ・フューチャーのロゴ風に、オレンジ→黄色のグラデーション文字＋軽いグロー。
 * ・文字の上が切れないよう、行の高さ（lineHeight）を文字サイズより十分大きくし、overflow で切らない
 * ・iPhone のノッチ／ステータスバーに被らないよう、上に safe-area の余白を足す
 * ・グラデーション文字はブラウザ（Safari）用。iPhone アプリ版は単色＋グローで代用
 */
export function AppHeader({ title, accent, lead }: { title: string; accent: string; lead?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 14 }]}>
      {lead ? (
        <Text style={[styles.lead, gradientText]} numberOfLines={1} accessibilityElementsHidden importantForAccessibility="no">
          {lead}
        </Text>
      ) : null}
      <Text
        style={[styles.title, gradientText]}
        accessibilityRole="header"
        accessibilityLabel={lead ? `${lead}${title}${accent}` : undefined}
        numberOfLines={1}
      >
        {title}
        <Text style={[styles.accent, gradientText]}>{accent}</Text>
      </Text>
      <View style={[styles.rule, gradientRule]} />
    </View>
  );
}

const TITLE_SIZE = 30;
const ACCENT_SIZE = 36;
const LEAD_SIZE = 20;

// Web だけで使える CSS（react-native の型には無いので any で渡す）
const gradientText = Platform.select<object>({
  web: {
    backgroundImage: 'linear-gradient(180deg, #FFE45C 0%, #FFB300 45%, #FF6A00 100%)',
    backgroundClip: 'text',
    WebkitBackgroundClip: 'text',
    color: 'transparent',
    WebkitTextFillColor: 'transparent',
    // text-shadow だと透明文字の下からにじんでぼやけるので、輪郭の外側だけ光らせる drop-shadow を使う
    filter: 'drop-shadow(0 0 5px rgba(255, 122, 0, 0.55))',
  },
  default: {
    color: '#FFB300',
    textShadowColor: 'rgba(255, 106, 0, 0.7)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 0 },
  },
}) as any;

const gradientRule = Platform.select<object>({
  web: {
    backgroundImage: 'linear-gradient(90deg, rgba(255,106,0,0) 0%, #FF6A00 25%, #FFD23F 50%, #FF6A00 75%, rgba(255,106,0,0) 100%)',
  },
  default: { backgroundColor: '#FF8A00' },
}) as any;

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.bg,
    alignItems: 'center',
    paddingBottom: 6,
  },
  title: {
    fontSize: TITLE_SIZE,
    // 文字サイズの 1.35 倍の行の高さを取って、上下が切れないようにする
    lineHeight: Math.round(ACCENT_SIZE * 1.35),
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center',
    // 斜体の「GO」の右端が切れないよう少し余白
    paddingHorizontal: 6,
  },
  lead: {
    fontSize: LEAD_SIZE,
    // 1 行目は小さい文字なので、行の高さも小さめに
    lineHeight: Math.round(LEAD_SIZE * 1.5),
    fontWeight: '800',
    letterSpacing: 1,
    textAlign: 'center',
    paddingHorizontal: 6,
  },
  accent: {
    fontSize: ACCENT_SIZE,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: 0,
  },
  rule: {
    marginTop: 4,
    alignSelf: 'stretch',
    marginHorizontal: 24,
    height: 1,
    opacity: 0.8,
  },
});
