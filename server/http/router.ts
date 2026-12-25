import type { Express, Request, Response } from 'express';
import { forbidden, unauthorized } from './errors.ts';
import type { Actor } from './session.ts';

declare module 'express-serve-static-core' {
  interface Request { actor?: Actor; requestId?: string }
}

export type AccessRule = { name: string; allow: (req: Request) => boolean | 'anonymous' };
const signedIn = (req: Request) => (req.actor && req.actor.type !== 'phone' ? true : 'anonymous');
const rule = (name: string, test: (a: Actor, req: Request) => boolean): AccessRule => ({
  name,
  allow: (req) => (req.actor ? test(req.actor, req) : 'anonymous'),
});

/** Every route must name one of these. There is no default, so a route cannot be left open by accident. */
export const access = {
  public: { name: 'public', allow: () => true } as AccessRule,
  signedIn: { name: 'signedIn', allow: signedIn } as AccessRule,
  verifiedPhone: rule('verifiedPhone', () => true),
  student: rule('student', (a) => a.type === 'student'),
  admin: rule('admin', (a) => a.type === 'admin'),
  /** The instructor named by :id or :driverId, or an admin. */
  instructorSelf: rule('instructorSelf', (a, req) => a.type === 'admin' || (a.type === 'instructor' && a.id === (req.params.driverId ?? req.params.id))),
  /** Staff of the centre named by :id, or an admin. */
  centerStaff: rule('centerStaff', (a, req) => a.type === 'admin' || (a.type === 'center_user' && a.centerId === req.params.id)),
  /** The administrator account of that centre, or a platform admin. */
  centerAdmin: rule('centerAdmin', (a, req) => a.type === 'admin' || (a.type === 'center_user' && a.centerId === req.params.id && a.centerRole === 'center_admin')),
};

export interface RouteInfo { method: string; path: string; access: string }
export type Handler = (req: Request, res: Response) => unknown | Promise<unknown>;

export class Api {
  readonly routes: RouteInfo[] = [];
  private readonly app: Express;
  constructor(app: Express) { this.app = app; }
  private add(method: 'get' | 'post' | 'put' | 'delete', path: string, rules: AccessRule, handler: Handler) {
    if (!rules?.allow) throw new Error(`Route ${method.toUpperCase()} ${path} has no access rule.`);
    this.routes.push({ method: method.toUpperCase(), path, access: rules.name });
    this.app[method](path, (req, res, next) => {
      const verdict = rules.allow(req);
      if (verdict === 'anonymous') return next(unauthorized());
      if (!verdict) return next(forbidden());
      Promise.resolve().then(() => handler(req, res)).catch(next);
    });
  }
  get(path: string, rules: AccessRule, handler: Handler) { this.add('get', path, rules, handler); }
  post(path: string, rules: AccessRule, handler: Handler) { this.add('post', path, rules, handler); }
  put(path: string, rules: AccessRule, handler: Handler) { this.add('put', path, rules, handler); }
  delete(path: string, rules: AccessRule, handler: Handler) { this.add('delete', path, rules, handler); }
}
