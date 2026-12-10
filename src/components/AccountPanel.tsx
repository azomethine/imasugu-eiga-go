import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { supabase } from '../lib/supabase';
import { colors } from '../lib/theme';
import { LoginForm } from './LoginForm';

/**
 * 検索画面の下に出す「データ：ログイン」。
 * Supabase にログインすると本物の上映データを使う。
 * ログイン状態は端末に保存され、ログアウトするまで続く（毎回の入力は不要）。
 */
export function AccountPanel() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!supabase) {
    return (
      <View style={styles.box}>
        <Text style={styles.label}>データ：仮データ（Supabase が未設定）</Text>
      </View>
    );
  }
  const sb = supabase;

  // 保存されているログインを確かめている間は、ログイン欄を出さない
  if (checking) {
    return (
      <View style={styles.box}>
        <Text style={styles.label}>データ：ログインを確認中…</Text>
      </View>
    );
  }

  const signIn = async (email: string, password: string) => {
    setBusy(true);
    setMessage(null);
    const { error } = await sb.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      setMessage(/invalid/i.test(error.message) ? 'メールアドレスかパスワードが違います' : error.message);
    }
  };

  if (session) {
    return (
      <View style={styles.box}>
        <View style={styles.row}>
          <Text style={styles.label} numberOfLines={1}>
            データ：本物（{session.user.email} でログイン中）
          </Text>
          <Pressable onPress={() => sb.auth.signOut()} hitSlop={8}>
            <Text style={styles.link}>ログアウト</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.box}>
      <Text style={styles.label}>データ：ログインすると本物の上映情報を使えます</Text>
      <LoginForm busy={busy} message={message} onSubmit={signIn} />
      <Text style={styles.note}>
        一度ログインすると、この{Platform.OS === 'web' ? 'ブラウザ' : '端末'}ではログアウトするまでログインしたままになります。
        {Platform.OS === 'web'
          ? 'Safari に聞かれたら「パスワードを保存」を選ぶと、次からは自動で入ります。ホーム画面に追加したアイコンから開く場合は、そちらで一度だけログインしてください。'
          : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.card,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  label: { color: colors.sub, fontSize: 13, flexShrink: 1 },
  link: { color: colors.soon, fontSize: 13 },
  note: { color: colors.sub, fontSize: 12, lineHeight: 18 },
});
