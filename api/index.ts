import type { Request, Response } from 'express';
import { app } from '../server/app.ts';
import { hydrateDbFromSupabase } from '../server/store.ts';

export const config = {
  api: {
    bodyParser: false,
  },
};

let hydratePromise: Promise<void> | null = null;

function ensureHydrated(): Promise<void> {
  if (!hydratePromise) {
    hydratePromise = hydrateDbFromSupabase().catch(() => {
      // Fall back cleanly to local seed data if remote sync is unavailable
    });
  }
  return hydratePromise;
}

export default async function handler(req: Request, res: Response) {
  await ensureHydrated();

  // Restore original /api/... path when rewritten via vercel.json
  const rawUrl = req.url || '/api/health';
  if (rawUrl.includes('__vercel_path=')) {
    const parsed = new URL(rawUrl, 'http://localhost');
    const subPath = parsed.searchParams.get('__vercel_path') || '';
    parsed.searchParams.delete('__vercel_path');
    const qs = parsed.searchParams.toString();
    req.url = `/api/${subPath}${qs ? `?${qs}` : ''}`;
  }

  return app(req, res);
}
