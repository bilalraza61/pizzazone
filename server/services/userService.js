const User = require('../models/User');
const Order = require('../models/Order');
const Pizza = require('../models/Pizza');
const { REVENUE_STATUSES } = require('../config/constants');

// Orders that count as sales: confirmed statuses, and card orders only once Stripe confirmed payment
const COUNTED_ORDERS = { status: { $in: [...REVENUE_STATUSES] }, $or: [{ paymentMethod: { $ne: 'card' } }, { paymentStatus: 'paid' }] };
const money = (n) => Math.round((n || 0) * 100) / 100;

const updateProfile = (userId, update) => User.findByIdAndUpdate(userId, update, { returnDocument: 'after', runValidators: true });

const dashboardStats = async () => {
  const [totalOrders, totalCustomers, totalPizzas, revenueAgg, recentOrders] = await Promise.all([
    Order.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Pizza.countDocuments(),
    Order.aggregate([
      // Card orders only count once Stripe has confirmed the payment
      { $match: COUNTED_ORDERS },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$total' },
          // Delivery fees waived by the free-delivery offer (not included in revenue)
          deliverySavings: { $sum: { $ifNull: ['$deliverySavings', 0] } },
          freeDeliveryOrders: { $sum: { $cond: [{ $gt: [{ $ifNull: ['$deliverySavings', 0] }, 0] }, 1, 0] } },
        },
      },
    ]),
    Order.find().sort({ createdAt: -1 }).limit(5).populate('customer', 'name email'),
  ]);
  const rev = revenueAgg[0] || {};
  return {
    totalOrders,
    totalCustomers,
    totalPizzas,
    totalRevenue: rev.totalRevenue || 0,
    deliverySavings: money(rev.deliverySavings),
    freeDeliveryOrders: rev.freeDeliveryOrders || 0,
    recentOrders,
  };
};

/** Customers with their order count, spend and free-delivery savings (same orders as dashboard revenue) */
/** How a customer signs in: 'google' (no password), 'both' (password account linked to Google) or 'email' */
const signInMethod = (u) => (u.googleId ? (u.password ? 'both' : 'google') : 'email');

/** Customers with their order count, spend and free-delivery savings (same orders as dashboard revenue) */
const listCustomers = async () => {
  const [users, stats] = await Promise.all([
    // password and googleId are read only to work out how the customer signs in; neither is sent back
    User.find({ role: 'customer' }).select('+googleId +password').sort({ createdAt: -1 }).lean(),
    Order.aggregate([
      { $match: COUNTED_ORDERS },
      {
        $group: {
          _id: '$customer',
          orderCount: { $sum: 1 },
          totalSpent: { $sum: '$total' },
          deliverySavings: { $sum: { $ifNull: ['$deliverySavings', 0] } },
        },
      },
    ]),
  ]);
  const byCustomer = new Map(stats.map((s) => [String(s._id), s]));
  return users.map((u) => {
    const s = byCustomer.get(String(u._id));
    return {
      _id: u._id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      createdAt: u.createdAt,
      signIn: signInMethod(u),
      orderCount: s?.orderCount || 0,
      totalSpent: money(s?.totalSpent),
      deliverySavings: money(s?.deliverySavings),
    };
  });
};

module.exports = { updateProfile, dashboardStats, listCustomers };
