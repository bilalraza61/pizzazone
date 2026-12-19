const jwt = require('jsonwebtoken');
const User = require('../models/User');
const config = require('../config/env');

const readToken = (req) => {
  const header = req.headers.authorization;
  return typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7).trim() : null;
};

// Only accept tokens we signed ourselves with HS256 (blocks "alg: none" / algorithm-swap tricks)
const verify = (token) => jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });

// Protect routes — require valid JWT
const protect = async (req, res, next) => {
  const token = readToken(req);
  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token' });
  }

  try {
    const decoded = verify(token);
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Token invalid or expired' });
  }
};

// Attach req.user when a valid token is sent, but never block the request
const optionalAuth = async (req, res, next) => {
  const token = readToken(req);
  if (!token) return next();
  try {
    const decoded = verify(token);
    req.user = await User.findById(decoded.id).select('-password');
  } catch {
    req.user = undefined;
  }
  next();
};

// Admin-only middleware — must be used AFTER protect
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Access denied: admins only' });
};

module.exports = { protect, optionalAuth, adminOnly };
