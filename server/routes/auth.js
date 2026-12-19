const express = require('express');
const rateLimit = require('express-rate-limit');
const { register, login, getMe, googleConfig, googleLogin } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: { success: false, message: 'Too many attempts, please try again in 15 minutes' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.get('/google/config', googleConfig);
router.post('/google', authLimiter, googleLogin);
router.get('/me', protect, getMe);

module.exports = router;
