const Order = require('../models/Order');
const Pizza = require('../models/Pizza');
const AppError = require('../utils/AppError');
const { isObjectId } = require('../utils/validate');
const { ORDER_STATUSES } = require('../config/constants');

const optionsService = require('./optionsService');

const byId = (list) => new Map(list.map((o) => [o.id, o]));

/** Unit price for one customized pizza, in integer cents (single place where option prices are applied). */
const unitPriceCents = (pizza, { size, crust, toppings }, { SIZES, CRUSTS, TOPPINGS }) => {
  const cents = (n) => Math.round(n * 100);
  const total =
    cents(pizza.price) +
    cents(SIZES.get(size).priceDelta) +
    cents(CRUSTS.get(crust).priceDelta) +
    toppings.reduce((sum, t) => sum + cents(TOPPINGS.get(t).price), 0);
  return Math.max(total, 100); // never below $1.00
};

const toCents = (n) => Math.round(n * 100);
const fromCents = (c) => c / 100;

/**
 * Builds and saves an order. Prices always come from the database, never from the client.
 * All pizzas are loaded in ONE query ($in) instead of one query per cart line.
 */
const placeOrder = async (customerId, { lines, address }, paymentMethod = 'cash_on_delivery') => {
  const ids = [...new Set(lines.map((l) => l.pizzaId))];
  const pizzas = await Pizza.find({ _id: { $in: ids } });
  const pizzaById = new Map(pizzas.map((p) => [p._id.toString(), p]));

  // Current prices (topping prices are admin-editable)
  const opts = await optionsService.getAll();
  const maps = { SIZES: byId(opts.sizes), CRUSTS: byId(opts.crusts), TOPPINGS: byId(opts.toppings) };
  const { SIZES, CRUSTS, TOPPINGS } = maps;

  let subtotalCents = 0;
  const items = lines.map(({ pizzaId, quantity, size = 'medium', crust = 'classic', toppings = [], note = '' }) => {
    const pizza = pizzaById.get(pizzaId);
    if (!pizza) throw AppError.notFound('A pizza in your cart no longer exists');
    if (!pizza.isAvailable) throw AppError.badRequest(`"${pizza.name}" is currently unavailable`);
    const unavailable = toppings.map((t) => TOPPINGS.get(t)).find((t) => !t.active);
    if (unavailable) throw AppError.badRequest(`${unavailable.name} is currently unavailable, please remove it`);
    if (pizza.isVegetarian && toppings.some((t) => !TOPPINGS.get(t).vegetarian)) {
      throw AppError.badRequest(`Meat toppings can't be added to "${pizza.name}"`);
    }
    const unitCents = unitPriceCents(pizza, { size, crust, toppings }, maps);
    subtotalCents += unitCents * quantity; // integer cents: no floating-point drift
    return {
      pizza: pizza._id,
      name: pizza.name,
      image: pizza.image,
      basePrice: pizza.price,
      priceAtOrder: fromCents(unitCents),
      size: SIZES.get(size).name,
      crust: CRUSTS.get(crust).name,
      toppings: toppings.map((t) => TOPPINGS.get(t).name),
      note,
      quantity,
    };
  });

  const subtotal = fromCents(subtotalCents);
  const deliveryFee = optionsService.deliveryFeeFor(subtotalCents, opts); // admin-editable; free over the minimum
  const total = fromCents(subtotalCents + toCents(deliveryFee));
  const deliverySavings = opts.deliveryFee - deliveryFee; // what free delivery saved the customer

  return Order.create({
    customer: customerId,
    items,
    deliveryAddress: address,
    subtotal,
    deliveryFee,
    deliverySavings,
    total,
    paymentMethod,
  });
};

const listForCustomer = (customerId) =>
  Order.find({ customer: customerId }).sort({ createdAt: -1 }).populate('items.pizza', 'name image');

// Customers can only see their own orders; admins can see all
const getForUser = async (id, user) => {
  const order = isObjectId(id) ? await Order.findById(id).populate('items.pizza', 'name image') : null;
  if (!order) throw AppError.notFound('Order not found');
  if (user.role !== 'admin' && order.customer.toString() !== user._id.toString()) {
    throw AppError.forbidden('Not authorized to view this order');
  }
  return order;
};

const listAll = ({ status }) =>
  Order.find(ORDER_STATUSES.includes(status) ? { status } : {})
    .sort({ createdAt: -1 })
    .populate('customer', 'name email phone')
    .populate('items.pizza', 'name image');

const updateStatus = async (id, status) => {
  if (!isObjectId(id)) throw AppError.notFound('Order not found');
  if (!ORDER_STATUSES.includes(status)) throw AppError.badRequest('Invalid status value');
  const order = await Order.findByIdAndUpdate(id, { status }, { returnDocument: 'after', runValidators: true }).populate(
    'customer',
    'name email'
  );
  if (!order) throw AppError.notFound('Order not found');
  return order;
};

module.exports = { toCents, placeOrder, listForCustomer, getForUser, listAll, updateStatus };
