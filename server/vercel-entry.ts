import type { Request, Response } from 'express';
import { app } from './app';
import { hydrateDbFromSupabase } from './store';

export const config = {
  api: {
    bodyParser: false,
  },
};

let hydratePromise: Promise<void> | null = null;

function ensureHydrated(): Promise<void> {
  if (!hydratePromise) {
    hydratePromise = hydrateDbFromSupabase().catch((err) => {
      console.info(
        'Supabase hydrate skipped in serverless mode:',
        err instanceof Error ? err.message : err
      );
    });
  }
  return hydratePromise;
}

export default async function handler(req: Request, res: Response) {
  try {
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

    await new Promise<void>((resolve, reject) => {
      res.once('finish', resolve);
      res.once('close', resolve);
      res.once('error', reject);
      app(req, res, (err: unknown) => {
        if (err) reject(err);
        else resolve();
      });
    });
  } catch (err: unknown) {
    console.error('Vercel handler error:', err);
    if (!res.headersSent) {
      const message = err instanceof Error ? err.message : 'Internal server error';
      res.status(500).json({ error: message });
    }
  }
}
