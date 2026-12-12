import 'dotenv/config';
import cookieParser from 'cookie-parser';
import express from 'express';
import path from 'node:path';
import { startKeepAliveScheduler } from './src/server/keepAliveScheduler.ts';
import { registerCoreRoutes } from './src/server/routesCore.ts';
import { registerFeatureRoutes } from './src/server/routesFeatures.ts';
import { registerPostizRoutes } from './src/server/routesPostiz.ts';
import { registerVaultRoutes } from './src/server/routesVault.ts';
import { registerBotsRoutes } from './src/server/routesBots.ts';
import { APP_VERSION } from './src/server/templateRenderer.ts';

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

const app = express();
app.set('trust proxy', 1);

app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve original static assets from /static
app.use(
  '/static',
  express.static(path.join(process.cwd(), 'static'), {
    maxAge: 0,
    etag: true,
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'no-cache');
    },
  })
);

const router = express.Router();
registerCoreRoutes(router);
registerFeatureRoutes(router);
registerPostizRoutes(router);
registerVaultRoutes(router);
registerBotsRoutes(router);
app.use(router);

// Graceful API fallback for unmigrated/optional routes
app.use('/api', (_req, res) => {
  res.status(404).json({ success: false, error: '接口不存在' });
});

process.on('unhandledRejection', (reason) => {
  console.error('[UnhandledRejection]', reason);
});

app.listen(PORT, HOST, () => {
  console.log(`Outlook 邮件管理 (v${APP_VERSION}) listening on http://${HOST}:${PORT}`);
  startKeepAliveScheduler();
});
