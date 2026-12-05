import { mockProvider } from './mockProvider';
import { supabase } from './supabase';
import { createSupabaseProvider } from './supabaseProvider';
import type { ShowtimeProvider } from './types';

/**
 * Supabase の設定（.env または ビルド時の設定）があれば本物のデータ、無ければ仮データを使う。
 */
export const showtimeProvider: ShowtimeProvider = supabase ? createSupabaseProvider(supabase) : mockProvider;
