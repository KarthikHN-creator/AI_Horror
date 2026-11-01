import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { randomUUID } from 'node:crypto';
import pino from 'pino';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { connectDb } from './config/db.js';
import { api } from './routes/api.js';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });
export const app = express();
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: { directives: { ...helmet.contentSecurityPolicy.getDefaultDirectives(), 'img-src': ["'self'", 'data:', 'blob:'] } } }));
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '32kb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  let sid = req.cookies[env.SESSION_COOKIE_NAME];
  if (!sid || !/^[0-9a-f-]{36}$/i.test(sid)) { sid = randomUUID(); res.cookie(env.SESSION_COOKIE_NAME, sid, { httpOnly: true, sameSite: 'lax', secure: env.NODE_ENV === 'production', maxAge: 1000 * 60 * 60 * 24 * 365, path: '/' }); }
  req.sessionId = sid;
  next();
});
app.get('/api/health', (_req, res) => res.json({ ok: true, data: { status: 'healthy' } }));
app.use('/api', rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false, message: { ok: false, error: { code: 'RATE_LIMITED', message: 'Please wait a moment and try again.' } } }));
app.use('/api', api);
app.use((err, req, res, _next) => { logger.error({ err, path: req.path }, 'request failed'); res.status(500).json({ ok: false, error: { code: 'INTERNAL', message: 'Something went wrong.' } }); });

if (process.env.NODE_ENV !== 'test') {
  connectDb().then(connected => { if (connected) logger.info('MongoDB connected'); else logger.info('Running with in-memory case storage'); }).catch(err => { logger.error({ err }, 'MongoDB connection failed'); process.exitCode = 1; });
  app.listen(env.PORT, () => logger.info({ port: env.PORT }, 'AI Horror Room API listening'));
}
