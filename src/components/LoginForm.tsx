import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors } from '../lib/theme';

export type LoginFormProps = {
  busy: boolean;
  message: string | null;
  onSubmit: (email: string, password: string) => void;
};

/** iPhone 版のログイン欄（iPhone のパスワード自動入力が効くようにしてある） */
export function LoginForm({ busy, message, onSubmit }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const submit = () => onSubmit(email.trim(), password);
  return (
    <View style={loginStyles.form}>
      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="メールアドレス"
        placeholderTextColor={colors.sub}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        autoComplete="email"
        textContentType="username"
        style={loginStyles.input}
      />
      <TextInput
        value={password}
        onChangeText={setPassword}
        placeholder="パスワード"
        placeholderTextColor={colors.sub}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        onSubmitEditing={submit}
        style={loginStyles.input}
      />
      {message && <Text style={loginStyles.error}>{message}</Text>}
      <Pressable onPress={submit} disabled={busy} style={[loginStyles.button, busy && { opacity: 0.6 }]}>
        {busy ? <ActivityIndicator color="#FFF" /> : <Text style={loginStyles.buttonText}>ログイン</Text>}
      </Pressable>
    </View>
  );
}

export const loginStyles = StyleSheet.create({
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
  button: { backgroundColor: '#E2401C', borderRadius: 6, paddingVertical: 10, alignItems: 'center' },
  buttonText: { color: '#FFF', fontWeight: '800' },
});
