// Loads and validates environment variables once, then exposes a frozen config object (fail fast).
require('dotenv').config();

const env = process.env;

const config = Object.freeze({
  nodeEnv: env.NODE_ENV || 'development',
  isProd: env.NODE_ENV === 'production',
  isDev: (env.NODE_ENV || 'development') === 'development',
  port: Number(env.PORT) || 5000,
  mongoUri: env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pizzazone',
  jwtSecret: env.JWT_SECRET,
  jwtExpire: env.JWT_EXPIRE || '7d',
  clientUrl: env.CLIENT_URL || 'http://localhost:5173',
  trustProxy: env.TRUST_PROXY ? Number(env.TRUST_PROXY) || 1 : false,
  // Sign in with Google: OAuth Client ID (public, no secret needed). The Google button is hidden when unset.
  googleClientId: (env.GOOGLE_CLIENT_ID || '').trim(),
  stripeSecretKey: env.STRIPE_SECRET_KEY || '',
  stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET || '',
  seedOnStart: env.NODE_ENV !== 'production' || env.SEED_ON_START === 'true',
  // Order emails over SMTP (Gmail: smtp.gmail.com, port 465, an App Password). Emails are skipped when unset.
  smtp: Object.freeze({
    host: env.SMTP_HOST || '',
    port: Number(env.SMTP_PORT) || 465,
    user: env.SMTP_USER || '',
    pass: (env.SMTP_PASS || '').replace(/\s+/g, ''), // Gmail shows app passwords in groups of four
    from: env.MAIL_FROM || (env.SMTP_USER ? `PizzaZone <${env.SMTP_USER}>` : ''),
  }),
});

if (!config.jwtSecret || config.jwtSecret.length < 32) {
  console.error('❌ JWT_SECRET is missing or shorter than 32 characters. Set a long random value in server/.env');
  process.exit(1);
}

if (config.stripeSecretKey && !config.stripeSecretKey.startsWith('sk_test_') && !config.isProd) {
  console.warn('⚠️  STRIPE_SECRET_KEY is not a test key (sk_test_…). Use test mode for development.');
}

module.exports = config;
