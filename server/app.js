// Express application factory: builds the app without starting a server, so it can be reused by tests.
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const config = require('./config/env');
const errorHandler = require('./middleware/errorHandler');
const sanitize = require('./middleware/sanitize');
const AppError = require('./utils/AppError');

const createApp = () => {
  const app = express();

  // Security middleware
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', config.trustProxy); // behind Render/Heroku/Nginx
  app.use(helmet());
  app.use(cors({ origin: config.clientUrl, credentials: true }));

  // Stripe webhook needs the exact raw bytes to verify its signature, so it is registered before the JSON parser
  app.post(
    '/api/payments/webhook',
    express.raw({ type: 'application/json', limit: '1mb' }),
    require('./controllers/paymentController').webhook
  );

  app.use(express.json({ limit: '20kb' }));
  app.use(express.urlencoded({ extended: false, limit: '20kb' }));
  app.use(sanitize);
  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 500,
      standardHeaders: true,
      legacyHeaders: false,
      message: { success: false, message: 'Too many requests, please slow down' },
    })
  );
  if (config.isDev) app.use(morgan('dev'));

  // Health check
  app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

  // Routes
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/pizzas', require('./routes/pizzas'));
  app.use('/api/orders', require('./routes/orders'));
  app.use('/api/users', require('./routes/users'));
  app.use('/api/payments', require('./routes/payments'));

  // 404 → central error handler
  app.use((req, res, next) => next(AppError.notFound(`Route ${req.originalUrl} not found`)));
  app.use(errorHandler);

  return app;
};

module.exports = createApp;
