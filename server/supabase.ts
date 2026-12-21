import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { FluentUpDatabase } from './store.ts';

let client: SupabaseClient | null | undefined;

export function getSupabaseServerClient(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceKey) {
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
  } catch (err) {
    console.error('Failed to initialize Supabase client:', err);
    client = null;
    return null;
  }
}

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

export async function fetchStateFromSupabase(): Promise<FluentUpDatabase | null> {
  const sb = getSupabaseServerClient();
  if (!sb) return null;
  try {
    const { data, error } = await sb
      .from('fluentup_state')
      .select('payload')
      .eq('id', 'primary')
      .maybeSingle();

    if (error) {
      console.warn('Supabase state fetch skipped:', error.message);
      return null;
    }
    if (!data?.payload) return null;
    const payload = data.payload as FluentUpDatabase;
    if (payload && Array.isArray(payload.courses) && Array.isArray(payload.lessons)) {
      return payload;
    }
    return null;
  } catch (err) {
    console.warn('Supabase fetch error:', err);
    return null;
  }
}

export async function pushStateToSupabase(db: FluentUpDatabase): Promise<void> {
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
      console.warn('Supabase state sync skipped:', error.message);
      return;
    }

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
      if (courseErr) {
        console.warn('Supabase courses mirror skipped:', courseErr.message);
      }
    }
  } catch (err) {
    console.warn('Supabase sync error:', err);
  }
}
