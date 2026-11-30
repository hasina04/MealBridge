import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.get('/api/health', (_req, res) => {
    const appletConfigPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    let hasAppletConfig = false;
    let projectId = '';
    if (fs.existsSync(appletConfigPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(appletConfigPath, 'utf8')) as {
          apiKey?: string;
          projectId?: string;
        };
        hasAppletConfig = Boolean(
          parsed.apiKey &&
            parsed.apiKey !== 'apiKey' &&
            parsed.projectId &&
            parsed.projectId !== 'projectId' &&
            parsed.projectId !== 'remixed-project-id'
        );
        projectId = parsed.projectId || '';
      } catch {
        hasAppletConfig = false;
      }
    }
    const hasRealEnv = Boolean(
      process.env.VITE_FIREBASE_API_KEY &&
        process.env.VITE_FIREBASE_API_KEY !== 'apiKey' &&
        process.env.VITE_FIREBASE_PROJECT_ID &&
        process.env.VITE_FIREBASE_PROJECT_ID !== 'projectId'
    );
    res.json({
      status: 'ok',
      service: 'mealbridge-web',
      firebaseConfigured: hasAppletConfig || hasRealEnv,
      projectId: projectId || process.env.VITE_FIREBASE_PROJECT_ID || '',
      timestamp: new Date().toISOString(),
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build artifacts not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MEALBRIDGE web server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MEALBRIDGE server:', err);
  process.exit(1);
});
