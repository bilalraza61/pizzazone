const express = require('express');
const { getConfig, createCheckout, verify, cancel } = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/config', getConfig);
router.post('/checkout', protect, createCheckout);
router.get('/verify/:orderId', protect, verify);
router.post('/cancel/:orderId', protect, cancel);
// POST /webhook is mounted in app.js before express.json(), because Stripe signatures need the raw body

module.exports = router;
