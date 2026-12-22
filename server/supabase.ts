import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { FluentUpDatabase } from './store.ts';

let client: SupabaseClient | null | undefined;
let unreachableUntil = 0;
const NETWORK_BACKOFF_MS = 5 * 60 * 1000;

function isValidSupabaseUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  if (/MY_|YOUR_|xxxx|example\.com/i.test(rawUrl)) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isNetworkFailure(message: string): boolean {
  return /fetch failed|enotfound|econnrefused|etimedout|eai_again|network|abort/i.test(message);
}

function markUnreachable(): void {
  const wasReachable = Date.now() >= unreachableUntil;
  unreachableUntil = Date.now() + NETWORK_BACKOFF_MS;
  if (wasReachable) {
    console.info('Supabase server sync is unreachable right now; continuing with local storage.');
  }
}

export function isSupabaseReachable(): boolean {
  return Date.now() >= unreachableUntil;
}

export function getSupabaseServerClient(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.SUPABASE_URL?.trim() || '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';

  if (!isValidSupabaseUrl(url) || !serviceKey) {
    client = null;
    return null;
  }

  try {
    client = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
    return client;
  } catch {
    client = null;
    return null;
  }
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.SUPABASE_URL?.trim() || '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
  return isValidSupabaseUrl(url) && Boolean(serviceKey);
}

export async function fetchStateFromSupabase(): Promise<FluentUpDatabase | null> {
  if (!isSupabaseReachable()) return null;
  const sb = getSupabaseServerClient();
  if (!sb) return null;
  try {
    const { data, error } = await sb
      .from('fluentup_state')
      .select('payload')
      .eq('id', 'primary')
      .maybeSingle();

    if (error) {
      if (isNetworkFailure(error.message || '')) {
        markUnreachable();
        return null;
      }
      console.info('Supabase state fetch skipped:', error.message);
      return null;
    }
    unreachableUntil = 0;
    if (!data?.payload) return null;
    const payload = data.payload as FluentUpDatabase;
    if (payload && Array.isArray(payload.courses) && Array.isArray(payload.lessons)) {
      return payload;
    }
    return null;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (isNetworkFailure(msg)) {
      markUnreachable();
      return null;
    }
    console.info('Supabase state fetch skipped:', msg);
    return null;
  }
}

export async function pushStateToSupabase(db: FluentUpDatabase): Promise<void> {
  if (!isSupabaseReachable()) return;
  const sb = getSupabaseServerClient();
  if (!sb) return;
  try {
    const { error } = await sb.from('fluentup_state').upsert(
      {
        id: 'primary',
        payload: db,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (error) {
      if (isNetworkFailure(error.message || '')) {
        markUnreachable();
        return;
      }
      console.info('Supabase state sync skipped:', error.message);
      return;
    }
    unreachableUntil = 0;

    // Mirror courses catalog for direct relational/RLS inspection
    if (db.courses.length > 0) {
      const courseRows = db.courses.map((c) => ({
        id: c.id,
        level: c.level,
        sort_order: c.order,
        title: c.title,
        subtitle: c.subtitle,
        description: c.description,
        image_url: c.imageUrl,
        estimated_hours: c.estimatedHours,
        skills: c.skills || [],
      }));
      const { error: courseErr } = await sb
        .from('fluentup_courses')
        .upsert(courseRows, { onConflict: 'id' });
      if (courseErr && isNetworkFailure(courseErr.message || '')) {
        markUnreachable();
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (isNetworkFailure(msg)) {
      markUnreachable();
      return;
    }
    console.info('Supabase state sync skipped:', msg);
  }
}
