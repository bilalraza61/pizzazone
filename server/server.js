// Entry point: validate config → connect DB → optional seed → listen → shut down gracefully.
const config = require('./config/env');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const createApp = require('./app');

const seedIfEmpty = async () => {
  if (!config.seedOnStart) return; // never auto-create demo accounts in production unless SEED_ON_START=true
  try {
    const User = require('./models/User');
    const Pizza = require('./models/Pizza');
    const [userCount, pizzaCount] = await Promise.all([User.countDocuments(), Pizza.countDocuments()]);
    if (userCount === 0 || pizzaCount === 0) {
      console.log('🌱 Database is empty — running auto-seed...');
      await require('./scripts/seed')();
    }
  } catch (err) {
    console.warn('⚠️  Auto-seed skipped:', err.message);
  }
};

const start = async () => {
  await connectDB();
  await seedIfEmpty();

  const server = createApp().listen(config.port, () => {
    console.log(`🚀 PizzaZone server running on http://localhost:${config.port}`);
    console.log(`   Environment: ${config.nodeEnv}`);
  });

  // Reconcile abandoned / unconfirmed Stripe payments every 10 minutes
  const { reconcileStale } = require('./services/paymentService');
  const runReconcile = () =>
    reconcileStale()
      .then((n) => n && console.log(`💳 Reconciled ${n} card order(s) with Stripe`))
      .catch((err) => console.warn('Payment reconcile failed:', err.message));
  runReconcile();
  const reconcileTimer = setInterval(runReconcile, 10 * 60 * 1000);
  reconcileTimer.unref();

  // Graceful shutdown: finish in-flight requests, then close the DB connection
  const shutdown = (signal) => {
    console.log(`\n${signal} received, shutting down...`);
    clearInterval(reconcileTimer);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

process.on('unhandledRejection', (err) => {
  console.error('Unhandled promise rejection:', err);
  process.exit(1);
});

start().catch((err) => {
  console.error('❌ Failed to start server:', err.message);
  process.exit(1);
});
