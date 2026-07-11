import jwt from 'jsonwebtoken';
import { ROLES } from '@product-reels/shared';
import { User } from '../models/User.js';

export function signToken(user) {
  const secret = process.env.JWT_SECRET || 'dev-secret-change-me';
  if (process.env.NODE_ENV === 'production' && secret === 'dev-secret-change-me') {
    throw new Error('JWT_SECRET must be set in production');
  }
  return jwt.sign({
    sub: user._id.toString(),
    email: user.email,
    role: user.role,
  }, secret, { expiresIn: '30d' });
}

export async function authMiddleware(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'unauthorized' });

  try {
    const secret = process.env.JWT_SECRET || 'dev-secret-change-me';
    if (process.env.NODE_ENV === 'production' && secret === 'dev-secret-change-me') {
      return res.status(500).json({ error: 'server_misconfigured' });
    }
    const payload = jwt.verify(token, secret);
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ error: 'user_not_found' });
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ error: 'invalid_token' });
  }
}

export function optionalAuth(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return next();

  const secret = process.env.JWT_SECRET || 'dev-secret-change-me';
  jwt.verify(token, secret, async (err, payload) => {
    try {
      if (!err && payload?.sub) {
        req.user = await User.findById(payload.sub);
      }
    } catch {
      req.user = null;
    }
    next();
  });
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'unauthorized' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'forbidden' });
    return next();
  };
}

export const requireAdmin = requireRole(ROLES.ADMIN);
export const requireBroker = requireRole(ROLES.BROKER, ROLES.ADMIN);
export const requireBrokerOnly = requireRole(ROLES.BROKER);
