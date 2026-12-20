import express from 'express';
import path from 'path';
import apiRouter from './src/server/routes.ts';
import { ensureSeeded } from './src/server/bootstrap.ts';

async function startServer() {
  const app = express();
  const PORT = Number(process.env['PORT'] || 3000);
  const HOST = process.env['HOST'] || '0.0.0.0';

  app.set('trust proxy', 1);
  app.use('/api/ai/analyze-doc', express.json({ limit: '30mb' }));
  app.use(express.json({ limit: '2mb' }));

  const rateBuckets = new Map<string, { count: number; resetAt: number }>();
  const RATE_WINDOW_MS = 60 * 1000;
  const RATE_MAX_REQ = 240;
  app.use('/api', (req, res, next) => {
    if (req.path === '/health') {
      next();
      return;
    }
    const key = req.ip || 'unknown';
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
      next();
      return;
    }
    bucket.count += 1;
    if (bucket.count > RATE_MAX_REQ) {
      res.status(429).json({ error: 'Terlalu banyak permintaan API. Coba lagi sebentar.' });
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'fnb-coffee-bos' });
  });

  app.use('/api', apiRouter);

  if (process.env['NODE_ENV'] !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = process.env['APP_DIST_DIR']
      ? path.resolve(process.env['APP_DIST_DIR'])
      : path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`FnB Coffee BOS server listening on http://${HOST}:${PORT}`);
    void ensureSeeded().catch((err) => {
      console.error('Background seed warm-up failed:', err);
    });
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
