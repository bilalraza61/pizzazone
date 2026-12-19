const asyncHandler = require('../utils/asyncHandler');
const orderService = require('../services/orderService');
const emailService = require('../services/emailService');
const { validateOrderInput } = require('../validators/orderValidator');

// @route POST /api/orders  @access Private
const placeOrder = asyncHandler(async (req, res) => {
  const order = await orderService.placeOrder(req.user._id, validateOrderInput(req.body));
  res.status(201).json({ success: true, data: order });
  // Cash on delivery is confirmed right away (card orders are emailed once Stripe confirms payment)
  emailService.sendOrderConfirmation(order, req.user.email);
});

// @route GET /api/orders/my-orders  @access Private
const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await orderService.listForCustomer(req.user._id);
  res.json({ success: true, count: orders.length, data: orders });
});

// @route GET /api/orders/:id  @access Private (own orders; admins see all)
const getOrderById = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await orderService.getForUser(req.params.id, req.user) });
});

// @route GET /api/orders/admin/all  @access Admin
const getAllOrders = asyncHandler(async (req, res) => {
  const orders = await orderService.listAll(req.query);
  res.json({ success: true, count: orders.length, data: orders });
});

// @route PATCH /api/orders/admin/:id/status  @access Admin
const updateOrderStatus = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await orderService.updateStatus(req.params.id, req.body.status) });
});

module.exports = { placeOrder, getMyOrders, getOrderById, getAllOrders, updateOrderStatus };
