/**
 * Supabase の場所と publishable キー。
 * publishable キーはアプリに入れても大丈夫な公開用のキーで、これだけではデータは読めない
 * （ログインして「読む人リスト」に入っている人にだけデータが渡される）。
 * .env の EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY があればそちらを優先する。
 * アプリが使う。
 */
export const SUPABASE_URL = 'https://zrakyjjnewiwaxkooaea.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_p22TtumaN_FN4674zzcrrQ_drBqJtPk';
