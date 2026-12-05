import type { CSSProperties, FormEvent } from 'react';

import { colors } from '../lib/theme';
import type { LoginFormProps } from './LoginForm';

/**
 * ブラウザ版のログイン欄。
 * 本物の <form> にして、Safari の「パスワードを保存」と自動入力（キーチェーン）が効くようにしてある。
 */
export function LoginForm({ busy, message, onSubmit }: LoginFormProps) {
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    onSubmit(String(data.get('email') ?? '').trim(), String(data.get('password') ?? ''));
  };
  return (
    <form onSubmit={submit} style={styles.form} action="#" method="post">
      <input
        name="email"
        type="email"
        placeholder="メールアドレス"
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        required
        style={styles.input}
      />
      <input
        name="password"
        type="password"
        placeholder="パスワード"
        autoComplete="current-password"
        required
        style={styles.input}
      />
      {message && <div style={styles.error}>{message}</div>}
      <button type="submit" disabled={busy} style={{ ...styles.button, opacity: busy ? 0.6 : 1 }}>
        {busy ? 'ログイン中…' : 'ログイン'}
      </button>
    </form>
  );
}

const font = '-apple-system, BlinkMacSystemFont, "Hiragino Sans", sans-serif';
const styles: Record<string, CSSProperties> = {
  form: { display: 'flex', flexDirection: 'column', gap: 10, margin: 0 },
  input: {
    color: colors.text,
    background: 'transparent',
    border: `1px solid ${colors.border}`,
    borderRadius: 6,
    padding: '8px 10px',
    // 16 未満だと iPhone の Safari が入力時に拡大してしまう
    fontSize: 16,
    fontFamily: font,
    outlineColor: colors.soon,
  },
  error: { color: '#FF6B6B', fontSize: 13, fontFamily: font },
  button: {
    background: '#E2401C',
    color: '#FFF',
    border: 0,
    borderRadius: 6,
    padding: '10px 0',
    fontSize: 15,
    fontWeight: 800,
    fontFamily: font,
    cursor: 'pointer',
  },
};
