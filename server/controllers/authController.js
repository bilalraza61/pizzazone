const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/authService');
const { validateRegister, validateLogin } = require('../validators/authValidator');
const { toUserDTO } = require('../utils/dto');
const config = require('../config/env');
const AppError = require('../utils/AppError');

// @route POST /api/auth/register  @access Public
const register = asyncHandler(async (req, res) => {
  const result = await authService.register(validateRegister(req.body));
  res.status(201).json({ success: true, ...result });
});

// @route POST /api/auth/login  @access Public
const login = asyncHandler(async (req, res) => {
  const result = await authService.login(validateLogin(req.body));
  res.json({ success: true, ...result });
});

// @route GET /api/auth/google/config  @access Public — the client ID is public by design
const googleConfig = (req, res) => {
  res.json({ success: true, data: { enabled: Boolean(config.googleClientId), clientId: config.googleClientId || null } });
};

// @route POST /api/auth/google  @access Public — body: { credential } (Google ID token)
const googleLogin = asyncHandler(async (req, res) => {
  const credential = req.body?.credential;
  if (typeof credential !== 'string' || credential.length < 20 || credential.length > 4096) {
    throw AppError.badRequest('Missing Google credential');
  }
  res.json({ success: true, ...(await authService.googleLogin(credential)) });
});

// @route GET /api/auth/me  @access Private
const getMe = (req, res) => {
  res.json({ success: true, user: toUserDTO(req.user, { withCreatedAt: true }) });
};

module.exports = { register, login, getMe, googleConfig, googleLogin };
