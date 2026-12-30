import './config/env.js';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import authRoutes from './routes/authRoutes.js';
import groupRoutes from './routes/groupRoutes.js';
import discussionRoutes from './routes/discussionRoutes.js';
import { protectOrigin, requireAuth } from './middleware/auth.js';
import { handleError, notFound } from './middleware/errors.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  //console.log('jwt secret:',process.env.JWT_SECRET)
  throw new Error('JWT_SECRET-ympäristömuuttujan tulee olla vähintään 32 merkkiä.');
  
}

const app = express();
const frontendOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: frontendOrigin, credentials: true }));
app.use(express.json({ limit: '20kb' }));
app.use(cookieParser());
app.use(protectOrigin);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/groups', requireAuth, groupRoutes);
app.use('/api/discussions', requireAuth, discussionRoutes);
const frontendBuildPath = resolve(dirname(fileURLToPath(import.meta.url)), '../public');
if (existsSync(frontendBuildPath)) {
  app.use(express.static(frontendBuildPath));
  app.get('*', (req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/')) return next();
    return res.sendFile(resolve(frontendBuildPath, 'index.html'));
  });
}
app.use(notFound);
app.use(handleError);

export default app;
