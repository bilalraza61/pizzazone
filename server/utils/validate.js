const mongoose = require('mongoose');
const { PHONE_RE } = require('../config/constants');

/** Returns the trimmed string, or null when the value is not a string (blocks `{ $gt: '' }` style payloads). */
const str = (value, max = 500) => {
  if (typeof value !== 'string') return null;
  const s = value.trim();
  return s.length > max ? null : s;
};

const isObjectId = (id) => typeof id === 'string' && mongoose.Types.ObjectId.isValid(id) && /^[a-f\d]{24}$/i.test(id);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 8–72 chars (bcrypt ignores anything past 72 bytes), at least one letter and one number. */
const passwordProblem = (pw) => {
  if (typeof pw !== 'string') return 'Password is required';
  if (pw.length < 8) return 'Password must be at least 8 characters';
  if (Buffer.byteLength(pw) > 72) return 'Password is too long';
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Password needs a letter and a number';
  return null;
};

const isPhone = (s) => PHONE_RE.test(s);

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { str, isObjectId, isPhone, EMAIL_RE, passwordProblem, escapeRegex };
