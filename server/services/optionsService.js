// Pizza customization options and the delivery fee. Defaults live in config/constants.js; admins can
// override size and crust surcharges, topping prices, topping availability and the delivery fee.
// Overrides are stored in the "settings" collection (keys: sizes, crusts, toppings, deliveryFee, freeDeliveryMin), cached in memory and refreshed whenever an admin saves.
const Setting = require('../models/Setting');
const AppError = require('../utils/AppError');
const { PIZZA_OPTIONS, DELIVERY_FEE, FREE_DELIVERY_MIN } = require('../config/constants');

const LIMITS = Object.freeze({
  topping: { min: 0, max: 20 },
  size: { min: -15, max: 15 },
  crust: { min: 0, max: 10 },
  deliveryFee: { min: 0, max: 20 },
  freeDeliveryMin: { min: 0, max: 500 },
});
const BASE_SIZE = PIZZA_OPTIONS.defaults.size; // menu price = Medium, so its surcharge is always 0
const KEYS = ['sizes', 'crusts', 'toppings', 'deliveryFee', 'freeDeliveryMin'];
let cache = null;

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const money = (n) => Math.round(n * 100) / 100;

/** Code defaults overridden by saved values */
const build = (saved) => ({
  ...PIZZA_OPTIONS,
  deliveryFee: num(saved.deliveryFee) ?? DELIVERY_FEE,
  freeDeliveryMin: num(saved.freeDeliveryMin) ?? FREE_DELIVERY_MIN,
  sizes: PIZZA_OPTIONS.sizes.map((s) => ({
    ...s,
    priceDelta: s.id === BASE_SIZE ? 0 : num(saved.sizes?.[s.id]) ?? s.priceDelta,
  })),
  crusts: PIZZA_OPTIONS.crusts.map((c) => ({ ...c, priceDelta: num(saved.crusts?.[c.id]) ?? c.priceDelta })),
  toppings: PIZZA_OPTIONS.toppings.map((t) => {
    const s = Array.isArray(saved.toppings) ? saved.toppings.find((x) => x.id === t.id) : undefined;
    return { ...t, price: num(s?.price) ?? t.price, active: typeof s?.active === 'boolean' ? s.active : true };
  }),
});

const loadSaved = async () => {
  const docs = await Setting.find({ key: { $in: KEYS } }).lean();
  return Object.fromEntries(docs.map((d) => [d.key, d.value]));
};

/** Full options (all toppings, including switched-off ones) */
const getAll = async () => {
  if (!cache) cache = build(await loadSaved());
  return cache;
};

/** What customers see: switched-off toppings are hidden */
const getPublic = async () => {
  const all = await getAll();
  return { ...all, toppings: all.toppings.filter((t) => t.active).map(({ active, ...t }) => t) };
};

const checkPrice = (value, { min, max }, label) => {
  const n = Number(value);
  if (value === null || value === '' || !Number.isFinite(n) || n < min || n > max) {
    throw AppError.badRequest(`${label} must be between ${min < 0 ? '-' : ''}$${Math.abs(min)} and $${max}`);
  }
  return money(n);
};

/**
 * Admin update. Any of:
 *   sizes:    [{ id, priceDelta }]   (Medium is fixed at 0)
 *   crusts:   [{ id, priceDelta }]
 *   toppings: [{ id, price, active }]
 *   deliveryFee: number               (0 = free delivery)
 *   freeDeliveryMin: number           (subtotal for free delivery; 0 = off)
 * Entries that are left out keep their current values. Everything is validated before anything is saved.
 */
const update = async ({ sizes, crusts, toppings, deliveryFee, freeDeliveryMin } = {}, userId) => {
  if ([sizes, crusts, toppings, deliveryFee, freeDeliveryMin].every((v) => v === undefined)) {
    throw AppError.badRequest('Nothing to update');
  }
  const current = await getAll();
  const writes = [];

  if (sizes !== undefined) {
    if (!Array.isArray(sizes)) throw AppError.badRequest('Invalid sizes');
    const next = Object.fromEntries(current.sizes.map((s) => [s.id, s.priceDelta]));
    for (const s of sizes) {
      const def = PIZZA_OPTIONS.sizes.find((x) => x.id === s?.id);
      if (!def) throw AppError.badRequest('Unknown size');
      if (def.id === BASE_SIZE) continue; // always the menu price
      next[def.id] = checkPrice(s.priceDelta, LIMITS.size, `${def.name} price change`);
    }
    // Keep sizes in a sensible order: Small <= Medium (menu price) <= Large
    if (next.small > 0 || next.large < 0) {
      throw AppError.badRequest('Small cannot cost more than Medium, and Large cannot cost less');
    }
    writes.push(['sizes', next]);
  }

  if (crusts !== undefined) {
    if (!Array.isArray(crusts)) throw AppError.badRequest('Invalid crusts');
    const next = Object.fromEntries(current.crusts.map((c) => [c.id, c.priceDelta]));
    for (const c of crusts) {
      const def = PIZZA_OPTIONS.crusts.find((x) => x.id === c?.id);
      if (!def) throw AppError.badRequest('Unknown crust');
      next[def.id] = checkPrice(c.priceDelta, LIMITS.crust, `${def.name} crust surcharge`);
    }
    writes.push(['crusts', next]);
  }

  if (toppings !== undefined) {
    if (!Array.isArray(toppings)) throw AppError.badRequest('Invalid toppings');
    const next = current.toppings.map(({ id, price, active }) => ({ id, price, active }));
    const seen = new Set();
    for (const t of toppings) {
      const i = next.findIndex((x) => x.id === t?.id);
      if (i === -1) throw AppError.badRequest('Unknown topping');
      if (seen.has(t.id)) throw AppError.badRequest('Duplicate topping');
      seen.add(t.id);
      if (typeof t.active !== 'boolean') throw AppError.badRequest('Invalid active flag');
      const price = checkPrice(t.price, LIMITS.topping, `${PIZZA_OPTIONS.toppings[i].name} price`);
      next[i] = { id: t.id, price, active: t.active };
    }
    writes.push(['toppings', next]);
  }

  if (deliveryFee !== undefined) {
    if (typeof deliveryFee !== 'number') throw AppError.badRequest('Delivery fee must be a number');
    writes.push(['deliveryFee', checkPrice(deliveryFee, LIMITS.deliveryFee, 'Delivery fee')]);
  }

  if (freeDeliveryMin !== undefined) {
    if (typeof freeDeliveryMin !== 'number') throw AppError.badRequest('Free delivery minimum must be a number');
    writes.push(['freeDeliveryMin', checkPrice(freeDeliveryMin, LIMITS.freeDeliveryMin, 'Free delivery minimum')]);
  }

  await Promise.all(
    writes.map(([key, value]) => Setting.findOneAndUpdate({ key }, { value, updatedBy: userId }, { upsert: true }))
  );
  cache = null;
  return getAll();
};

/** Delivery fee for a given subtotal: free once the subtotal reaches the minimum (if one is set) */
const deliveryFeeFor = (subtotalCents, opts) =>
  opts.freeDeliveryMin > 0 && subtotalCents >= Math.round(opts.freeDeliveryMin * 100) ? 0 : opts.deliveryFee;

module.exports = { getAll, getPublic, update, deliveryFeeFor, LIMITS };
