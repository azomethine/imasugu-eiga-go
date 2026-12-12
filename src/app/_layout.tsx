import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AppHeader } from '../components/AppHeader';
import { colors } from '../lib/theme';

export default function RootLayout() {
  // タイムサーキット風の 7 セグメント表示用フォント（DSEG, SIL OFL 1.1）
  const [fontsLoaded, fontError] = useFonts({
    DSEG7: require('../../assets/fonts/DSEG7Classic-Bold.ttf'),
    DSEG14: require('../../assets/fonts/DSEG14Classic-Bold.ttf'),
  });
  if (!fontsLoaded && !fontError) return null;

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen
          name="index"
          options={{ title: 'いまから ここから映画へGO', header: () => <AppHeader lead="いまから ここから" title="映画へ" accent="GO" /> }}
        />
        <Stack.Screen name="results" options={{ title: '検索結果', headerBackTitle: '条件' }} />
        <Stack.Screen name="place" options={{ title: 'そのときいる場所', headerBackTitle: '戻る' }} />
      </Stack>
    </>
  );
}
