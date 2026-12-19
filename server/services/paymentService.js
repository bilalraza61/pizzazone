// Stripe Checkout (hosted payment page). Card details go straight to Stripe and never touch this server.
// Flow: create unpaid order → create Checkout Session → customer pays on Stripe → webhook (or return-page
// verification) marks the order paid. Every price comes from the database, never from the client.
const Stripe = require('stripe');
const config = require('../config/env');
const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const { isObjectId } = require('../utils/validate');
const orderService = require('./orderService');
const emailService = require('./emailService');
const User = require('../models/User');
const { CURRENCY, CHECKOUT_TTL_MINUTES } = require('../config/constants');

// Lazily created singleton client; null when no key is configured (card payments switched off)
let client = null;
const stripe = () => {
  if (!config.stripeSecretKey) throw new AppError('Card payments are not configured', 503);
  if (!client) client = Stripe(config.stripeSecretKey);
  return client;
};

const isEnabled = () => Boolean(config.stripeSecretKey);

const createCheckout = async (user, input) => {
  stripe(); // fail fast before creating an order
  const order = await orderService.placeOrder(user._id, input, 'card');
  const { toCents } = orderService;

  try {
    const session = await stripe().checkout.sessions.create(
      {
        mode: 'payment',
        // Always charge in USD (no automatic local-currency conversion), so the amount check below stays exact
        adaptive_pricing: { enabled: false },
        // Cards only (incl. Apple Pay / Google Pay wallets): instant confirmation suits food delivery
        allowed_payment_method_types: ['card'],
        customer_email: user.email,
        client_reference_id: order._id.toString(),
        metadata: { orderId: order._id.toString(), orderNumber: order.orderNumber },
        line_items: [
          ...order.items.map((item) => ({
            quantity: item.quantity,
            price_data: {
              currency: CURRENCY,
              unit_amount: toCents(item.priceAtOrder),
              product_data: {
                name: `${item.name} (${item.size || 'Medium'}, ${item.crust || 'Classic'} crust)`,
                ...(item.toppings?.length && { description: `Extra: ${item.toppings.join(', ')}` }),
                ...(item.image?.startsWith('https://') && { images: [item.image] }),
              },
            },
          })),
          // Free delivery (fee set to $0 by an admin) gets no line at all
          ...(order.deliveryFee > 0
            ? [{
                quantity: 1,
                price_data: { currency: CURRENCY, unit_amount: toCents(order.deliveryFee), product_data: { name: 'Delivery fee' } },
              }]
            : []),
        ],
        success_url: `${config.clientUrl}/order-confirmation/${order._id}?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${config.clientUrl}/checkout?canceled=${order._id}`,
        expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_TTL_MINUTES * 60,
      },
      { idempotencyKey: `checkout-${order._id}` }
    );

    order.stripeSessionId = session.id;
    await order.save();
    return { url: session.url, orderId: order._id };
  } catch (err) {
    await Order.deleteOne({ _id: order._id }); // don't leave an unpayable order behind
    console.error('Stripe checkout error:', err.message);
    throw new AppError('Could not start card payment, please try again', 502);
  }
};

// Idempotent: safe to call from both the webhook and the return page
const applySession = async (session) => {
  const orderId = session.metadata?.orderId || session.client_reference_id;
  if (!isObjectId(orderId)) return null;
  const order = await Order.findById(orderId);
  if (!order || order.stripeSessionId !== session.id) return null;

  if (session.payment_status === 'paid' && order.paymentStatus !== 'paid') {
    // Make sure Stripe charged exactly what we priced
    if (session.amount_total !== orderService.toCents(order.total) || session.currency !== CURRENCY) {
      console.error(`⚠️  Amount mismatch for order ${order.orderNumber}: ${session.amount_total} ${session.currency}`);
      return order;
    }
    // Atomic: the webhook and the return page can both get here, but only one flips the order to paid
    const paidOrder = await Order.findOneAndUpdate(
      { _id: order._id, paymentStatus: { $ne: 'paid' } },
      { paymentStatus: 'paid', paidAt: new Date() },
      { returnDocument: 'after' }
    );
    if (!paidOrder) return Order.findById(order._id);
    const customer = await User.findById(paidOrder.customer).select('email').lean();
    emailService.sendOrderConfirmation(paidOrder, customer?.email); // only the call that marked it paid sends
    return paidOrder;
  } else if (session.status === 'expired' && order.paymentStatus === 'unpaid') {
    order.paymentStatus = 'expired';
    order.status = 'Cancelled';
    await order.save();
  }
  return order;
};

// Webhook: Stripe signs every event; reject anything we can't verify
const handleWebhook = async (rawBody, signature) => {
  if (!config.stripeWebhookSecret) throw new AppError('Webhook secret not configured', 503);
  let event;
  try {
    event = stripe().webhooks.constructEvent(rawBody, signature, config.stripeWebhookSecret);
  } catch {
    throw AppError.badRequest('Invalid webhook signature');
  }
  if (['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'checkout.session.expired'].includes(event.type)) {
    await applySession(event.data.object);
  }
};

const ownCardOrder = async (orderId, user) => {
  const order = await orderService.getForUser(orderId, user);
  if (order.paymentMethod !== 'card' || !order.stripeSessionId) throw AppError.badRequest('Not a card order');
  return order;
};

// Called when the customer lands on the success page — works even without a webhook (local dev)
const verify = async (orderId, user) => {
  const order = await ownCardOrder(orderId, user);
  if (order.paymentStatus !== 'unpaid') return order;
  const session = await stripe().checkout.sessions.retrieve(order.stripeSessionId);
  return (await applySession(session)) || order;
};

// Customer pressed "back" on Stripe: expire the session and cancel the unpaid order
const cancel = async (orderId, user) => {
  const order = await ownCardOrder(orderId, user);
  if (order.paymentStatus !== 'unpaid') return order;
  try {
    const session = await stripe().checkout.sessions.expire(order.stripeSessionId);
    return (await applySession(session)) || order;
  } catch {
    // Session may have just been paid or already expired — trust Stripe's current state
    const session = await stripe().checkout.sessions.retrieve(order.stripeSessionId);
    return (await applySession(session)) || order;
  }
};

// Safety net when webhooks aren't configured (or one was missed): ask Stripe about card orders that are
// still unpaid after the session lifetime, and mark them paid or expired. Never cancels without asking Stripe.
const reconcileStale = async () => {
  if (!isEnabled()) return 0;
  const cutoff = new Date(Date.now() - (CHECKOUT_TTL_MINUTES + 5) * 60 * 1000);
  const stale = await Order.find({
    paymentMethod: 'card',
    paymentStatus: 'unpaid',
    stripeSessionId: { $exists: true },
    createdAt: { $lt: cutoff },
  }).limit(50);
  let fixed = 0;
  for (const order of stale) {
    try {
      const session = await stripe().checkout.sessions.retrieve(order.stripeSessionId);
      const updated = await applySession(session);
      if (updated && updated.paymentStatus !== 'unpaid') fixed++;
    } catch (err) {
      console.warn(`Reconcile skipped ${order.orderNumber}: ${err.message}`);
    }
  }
  return fixed;
};

module.exports = { isEnabled, createCheckout, handleWebhook, verify, cancel, reconcileStale, applySession };
