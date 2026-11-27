import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import type { AuthUser, UserRole } from './types.ts';

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET
    : EPHEMERAL_SECRET;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

interface TokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  exp: number;
}

export function signAuthToken(user: Pick<AuthUser, 'id' | 'email' | 'role'>): string {
  const payload: TokenPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyAuthToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload.sub || !payload.role || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthUser;
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice('Bearer '.length).trim() || null;
}

export function createAuthMiddleware(getUserById: (id: string) => AuthUser | undefined) {
  return {
    optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
      const token = extractBearerToken(req);
      if (token) {
        const decoded = verifyAuthToken(token);
        if (decoded) {
          const user = getUserById(decoded.sub);
          if (user && user.status === 'active') {
            req.authUser = user;
          }
        }
      }
      next();
    },
    requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
      const token = extractBearerToken(req);
      if (!token) {
        res.status(401).json({ error: 'Authentication required. Please sign in.' });
        return;
      }
      const decoded = verifyAuthToken(token);
      if (!decoded) {
        res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
        return;
      }
      const user = getUserById(decoded.sub);
      if (!user || user.status !== 'active') {
        res.status(401).json({ error: 'Account is inactive or unavailable.' });
        return;
      }
      req.authUser = user;
      next();
    },
    requireRole(...roles: UserRole[]) {
      return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
        if (!req.authUser) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        if (!roles.includes(req.authUser.role)) {
          res.status(403).json({ error: 'You do not have permission to perform this action.' });
          return;
        }
        next();
      };
    },
  };
}
