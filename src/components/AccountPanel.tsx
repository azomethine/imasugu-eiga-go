import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { supabase } from '../lib/supabase';
import { colors } from '../lib/theme';

/**
 * 検索画面の下に出す「データ：ログイン」。
 * Supabase にログインすると本物の上映データを使う（ログイン状態は端末に保存）。
 */
export function AccountPanel() {
  const [session, setSession] = useState<Session | null>(null);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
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

  const signIn = async () => {
    setBusy(true);
    setMessage(null);
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      setMessage(/invalid/i.test(error.message) ? 'メールアドレスかパスワードが違います' : error.message);
      return;
    }
    setPassword('');
    setOpen(false);
  };

  if (session) {
    return (
      <View style={styles.box}>
        <View style={styles.row}>
          <Text style={styles.label} numberOfLines={1}>
            データ：本物（{session.user.email} でログイン中）
          </Text>
          <Pressable onPress={() => sb.auth.signOut()}>
            <Text style={styles.link}>ログアウト</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.box}>
      <Pressable onPress={() => setOpen((o) => !o)} style={styles.row}>
        <Text style={styles.label}>データ：ログインしていません</Text>
        <Text style={styles.link}>{open ? '閉じる' : 'ログイン'}</Text>
      </Pressable>
      {open && (
        <View style={styles.form}>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="メールアドレス"
            placeholderTextColor={colors.sub}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="email"
            style={styles.input}
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="パスワード"
            placeholderTextColor={colors.sub}
            secureTextEntry
            autoComplete="password"
            onSubmitEditing={signIn}
            style={styles.input}
          />
          {message && <Text style={styles.error}>{message}</Text>}
          <Pressable onPress={signIn} disabled={busy} style={[styles.button, busy && { opacity: 0.6 }]}>
            {busy ? <ActivityIndicator color="#FFF" /> : <Text style={styles.buttonText}>ログイン</Text>}
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.card,
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  label: { color: colors.sub, fontSize: 13, flexShrink: 1 },
  link: { color: colors.soon, fontSize: 13 },
  form: { gap: 10 },
  input: {
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    // 16 未満だと iPhone の Safari が入力時に拡大してしまう
    fontSize: 16,
  },
  error: { color: '#FF6B6B', fontSize: 13 },
  button: {
    backgroundColor: '#E2401C',
    borderRadius: 6,
    paddingVertical: 10,
    alignItems: 'center',
  },
  buttonText: { color: '#FFF', fontWeight: '800' },
});
