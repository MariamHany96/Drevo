import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env.ts';
import { db, isCheckViolation, isForeignKeyViolation, isOverlapViolation, isUniqueViolation } from './db/client.ts';
import { conflict, badRequest, errorBody, HttpError } from './http/errors.ts';
import { log } from './http/logger.ts';
import { access, Api } from './http/router.ts';
import { readBearer, resolveActor } from './http/session.ts';
import { limitAuthRoutes, registerAuthRoutes } from './modules/auth.ts';
import { registerBookingRoutes } from './modules/bookings.ts';
import { registerCenterRoutes } from './modules/centers.ts';
import { registerInstructorRoutes } from './modules/instructors.ts';
import { registerMoneyRoutes } from './modules/money.ts';
import { registerPackageRoutes } from './modules/packages.ts';
import { registerPeopleRoutes } from './modules/people.ts';
import { registerRequestRoutes } from './modules/requests.ts';
import { registerTheoryRoutes } from './modules/theory.ts';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);

  app.use((req, res, next) => {
    req.requestId = crypto.randomUUID();
    res.setHeader('X-Request-Id', req.requestId);
    const start = Date.now();
    res.on('finish', () => {
      if (req.path.startsWith('/api/')) log(res.statusCode >= 500 ? 'error' : 'info', 'request', { requestId: req.requestId, method: req.method, path: req.path, status: res.statusCode, ms: Date.now() - start, actor: req.actor ? `${req.actor.type}:${req.actor.type === 'phone' ? '' : req.actor.id}` : undefined });
    });
    next();
  });
  app.use(helmet({
    contentSecurityPolicy: env.isDeployed ? {
      directives: {
        defaultSrc: ["'self'"], scriptSrc: ["'self'", 'https://maps.googleapis.com', 'https://www.gstatic.com'], styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'], imgSrc: ["'self'", 'data:', 'blob:', 'https:'], mediaSrc: ["'self'", 'blob:', 'https:'], connectSrc: ["'self'", 'https:'],
        frameSrc: ["'self'", 'https://accept.paymob.com', 'https://www.youtube.com', 'https://www.openstreetmap.org', 'https://maps.google.com', 'https://www.google.com'], workerSrc: ["'self'", 'blob:'],
      },
    } : false,
    crossOriginEmbedderPolicy: false,
  }));

  const allowed = new Set([env.APP_URL, ...env.CORS_ORIGINS.split(',')].map((o) => o.trim().replace(/\/$/, '')).filter(Boolean));
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && (allowed.has(origin) || (!env.isDeployed && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Idempotency-Key');
    }
    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'OPTIONS') { res.sendStatus(204); return; }
    next();
  });
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false, skip: () => env.APP_ENV === 'test', handler: (_q, r) => { r.status(429).json(errorBody(new HttpError(429, 'SLOW_DOWN', 'Too many requests. Please wait a minute.', 'طلبات كثيرة. انتظر دقيقة.'))); } }));
  limitAuthRoutes(app);

  // The session is checked before the body is read, so only signed-in people can send large photos.
  app.use('/api', (req, _res, next) => {
    const token = readBearer(req);
    if (!token) return next();
    resolveActor(token).then((a) => { if (a) req.actor = a; next(); }).catch(next);
  });
  const small = express.json({ limit: '200kb' }), large = express.json({ limit: '12mb' });
  app.use('/api', (req, res, next) => (req.actor ? large : small)(req, res, next));

  const api = new Api(app);
  api.get('/api/health', access.public, (_req, res) => res.json({ status: 'ok' }));
  api.get('/api/health/ready', access.public, async (_req, res) => {
    const v = await db.prepare('SELECT MAX(version) AS v FROM schema_migrations').get().catch(() => null);
    res.status(v?.v ? 200 : 503).json({ status: v?.v ? 'ready' : 'database unavailable' });
  });
  registerAuthRoutes(api);
  registerPeopleRoutes(api);
  registerInstructorRoutes(api);
  registerPackageRoutes(api);
  registerCenterRoutes(api);
  registerRequestRoutes(api);
  registerBookingRoutes(api);
  registerMoneyRoutes(api);
  registerTheoryRoutes(api);

  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'NOT_FOUND', 'This address does not exist.', 'هذا العنوان غير موجود.')));
  return { app, api };
}

/** Add last, after any static or development middleware. */
export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) return next(err);
  let known: HttpError | null = err instanceof HttpError ? err : null;
  if (!known && err?.type === 'entity.too.large') known = new HttpError(413, 'TOO_LARGE', 'This file is too large.', 'حجم الملف كبير جداً.');
  if (!known && err?.type === 'entity.parse.failed') known = badRequest('The request could not be read.');
  if (!known && isUniqueViolation(err)) known = conflict('ALREADY_EXISTS', 'This already exists.', 'هذا العنصر موجود بالفعل.');
  if (!known && isOverlapViolation(err)) known = conflict('SLOT_TAKEN', 'This time has just been booked. Please choose another.', 'تم حجز هذا الموعد للتو. يرجى اختيار موعد آخر.');
  if (!known && (isForeignKeyViolation(err) || isCheckViolation(err) || ['22P02', '22003', '23502', '22001'].includes(err?.code))) {
    known = badRequest('Some of the details are not valid.');
    log('warn', 'invalid_data', { requestId: req.requestId, code: err.code, constraint: err.constraint, column: err.column });
  }
  if (!known) {
    // The full error stays in the server log. The caller gets a reference number to quote.
    log('error', 'unhandled', { requestId: req.requestId, path: req.path, message: err?.message, code: err?.code, stack: err?.stack });
    known = new HttpError(500, 'SERVER_ERROR', 'Something went wrong on our side. Please try again.', 'حدث خطأ لدينا. حاول مرة أخرى.');
  }
  res.status(known.status).json(errorBody(known, req.requestId));
}
