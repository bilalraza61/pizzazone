const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const generateToken = require('../utils/generateToken');
const { toUserDTO } = require('../utils/dto');
const config = require('../config/env');
const googleVerifier = require('./googleVerifier');

// Compared against when the email is unknown, so response time doesn't reveal which emails exist
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser-not-a-real-password', 12);

const authResult = (user) => ({ token: generateToken(user._id), user: toUserDTO(user) });

const register = async ({ name, email, phone, password }) => {
  if (await User.exists({ email })) throw AppError.badRequest('An account with that email already exists');
  // Public registration can never create an admin
  const user = await User.create({ name, email, phone, password, role: 'customer' });
  return authResult(user);
};

const login = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');
  if (!user) await bcrypt.compare(password, DUMMY_HASH);
  if (!user || !(await user.matchPassword(password))) throw AppError.unauthorized('Invalid email or password');
  return authResult(user);
};

/**
 * Sign in with Google. The client sends the ID token Google gave it; we verify it ourselves and then:
 *  1. find the user by Google ID, or
 *  2. link Google to an existing customer with the same (Google-verified) email, or
 *  3. create a new customer account (no password).
 * Admin accounts are never reachable through Google: they must use their password.
 */
const googleLogin = async (credential) => {
  if (!config.googleClientId) throw new AppError('Google sign-in is not configured', 503);
  let payload;
  try {
    payload = await googleVerifier.verify(credential);
  } catch {
    throw AppError.unauthorized('Google sign-in failed, please try again');
  }
  const googleId = payload?.sub;
  const email = typeof payload?.email === 'string' ? payload.email.toLowerCase() : '';
  if (!googleId || !email) throw AppError.unauthorized('Google sign-in failed, please try again');
  if (payload.email_verified !== true) throw AppError.unauthorized('Please verify your Google email address first');

  let user = await User.findOne({ googleId }).select('+googleId');
  if (!user) {
    user = await User.findOne({ email }).select('+googleId');
    if (user) {
      if (user.role === 'admin') throw AppError.forbidden('Admin accounts must sign in with email and password');
      if (user.googleId && user.googleId !== googleId) throw AppError.unauthorized('This email is linked to a different Google account');
      user.googleId = googleId; // link: Google has verified this email belongs to the person signing in
      await user.save();
    } else {
      const rawName = typeof payload.name === 'string' ? payload.name.trim() : '';
      const name = (rawName.length >= 2 ? rawName : email.split('@')[0]).slice(0, 60).padEnd(2, '.');
      user = await User.create({ name, email, googleId, role: 'customer' });
    }
  }
  if (user.role === 'admin') throw AppError.forbidden('Admin accounts must sign in with email and password');
  return authResult(user);
};

module.exports = { register, login, googleLogin };
