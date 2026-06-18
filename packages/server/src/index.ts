import http from 'http';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import { env, getAllowedOrigins } from './config/env.js';
import { connectDatabase } from './config/database.js';
import { logger } from './utils/logger.js';
import { User } from './models/User.js';
import authRoutes from './routes/auth.routes.js';
import adminRoutes from './routes/admin.routes.js';
import { errorHandler } from './middleware/error.middleware.js';
import { attachWebSocketServer } from './websocket/handler.js';

async function seedAdminUser(): Promise<void> {
  const count = await User.countDocuments();
  if (count > 0) return;

  const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 12);
  await User.create({ email: env.ADMIN_EMAIL, passwordHash, role: 'admin' });
  logger.info('Seeded initial admin user', { email: env.ADMIN_EMAIL });
}

async function main() {
  await connectDatabase();
  await seedAdminUser();

  const app = express();

  // HTTPS redirect in production
  if (env.NODE_ENV === 'production') {
    app.use((req, res, next) => {
      if (req.headers['x-forwarded-proto'] !== 'https' && req.method === 'GET') {
        return res.redirect(301, `https://${req.headers.host}${req.url}`);
      }
      next();
    });
  }

  const allowedOrigins = getAllowedOrigins();
  app.use(cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (server-to-server, curl, widget iframe same-origin)
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
        callback(null, true);
      } else {
        callback(new Error(`CORS: origin ${origin} not allowed`));
      }
    },
    credentials: true,
  }));

  app.use(express.json());
  app.use(cookieParser());

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use(errorHandler);

  const server = http.createServer(app);
  attachWebSocketServer(server);

  server.listen(env.PORT, () => {
    logger.info(`Server running on port ${env.PORT} [${env.NODE_ENV}]`);
    logger.info(`WebSocket endpoint: ws://localhost:${env.PORT}/ws`);
    logger.info(`Allowed CORS origins: ${allowedOrigins.join(', ')}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

process.on('uncaughtException', (err) => {
  if ((err as NodeJS.ErrnoException).code === 'EADDRINUSE') {
    console.error('Port 4000 is already in use. Run: npx kill-port 4000');
    process.exit(1);
  }
  console.error('Uncaught exception', err);
});
