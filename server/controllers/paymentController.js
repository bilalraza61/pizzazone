const asyncHandler = require('../utils/asyncHandler');
const paymentService = require('../services/paymentService');
const { validateOrderInput } = require('../validators/orderValidator');

// @route GET /api/payments/config  @access Public — lets the client show/hide the card option
const getConfig = (req, res) => {
  res.json({ success: true, data: { cardEnabled: paymentService.isEnabled() } });
};

// @route POST /api/payments/checkout  @access Private — returns the Stripe Checkout URL
const createCheckout = asyncHandler(async (req, res) => {
  const data = await paymentService.createCheckout(req.user, validateOrderInput(req.body));
  res.status(201).json({ success: true, data });
});

// @route GET /api/payments/verify/:orderId  @access Private (own order)
const verify = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await paymentService.verify(req.params.orderId, req.user) });
});

// @route POST /api/payments/cancel/:orderId  @access Private (own order)
const cancel = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await paymentService.cancel(req.params.orderId, req.user) });
});

// @route POST /api/payments/webhook  @access Stripe (signature-verified, raw body)
const webhook = asyncHandler(async (req, res) => {
  await paymentService.handleWebhook(req.body, req.headers['stripe-signature']);
  res.json({ received: true });
});

module.exports = { getConfig, createCheckout, verify, cancel, webhook };
