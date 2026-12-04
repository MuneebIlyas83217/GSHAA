import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const JWT_SECRET = () => process.env.JWT_SECRET || 'gsha_dev_super_secret_change_in_production_2026';

export function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role, email: user.email },
    JWT_SECRET(),
    { expiresIn: '7d' }
  );
}

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : req.cookies?.gsha_token;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const decoded = jwt.verify(token, JWT_SECRET());
    const user = await User.findById(decoded.id).select('-passwordHash -mfaSecret');
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : req.cookies?.gsha_token;
    if (token) {
      const decoded = jwt.verify(token, JWT_SECRET());
      const user = await User.findById(decoded.id).select('-passwordHash -mfaSecret');
      if (user) req.user = user;
    }
  } catch {
    // ignore invalid optional token
  }
  next();
}

export function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions for this action' });
    }
    next();
  };
}

/**
 * Enforces PL-ADM-04 & Section 9.3:
 * A committee member or moderator NEVER approves, rejects, or edits their own company's listing.
 */
export function isSelfCompanyConflict(user, companyId) {
  if (!user || !companyId) return false;
  const target = String(companyId);
  if (user.companyId && String(user.companyId) === target) return true;
  if (Array.isArray(user.affiliatedCompanyIds)) {
    return user.affiliatedCompanyIds.some((id) => String(id) === target);
  }
  return false;
}
