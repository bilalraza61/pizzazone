const AppError = require('../utils/AppError');
const { str } = require('../utils/validate');
const { PIZZA_CATEGORIES } = require('../config/constants');

// Whitelist: only these fields can be set by the admin form — anything else in the body is ignored.
// partial = true for updates (fields optional), false for create (core fields required).
const validatePizza = (body = {}, { partial = false } = {}) => {
  const out = {};
  const has = (k) => body[k] !== undefined;

  for (const [key, max] of [['name', 100], ['description', 500], ['image', 1000]]) {
    if (!has(key)) continue;
    const v = str(body[key], max);
    if (v === null) throw AppError.badRequest(`Invalid ${key}`);
    out[key] = v;
  }
  if (out.image && !/^https:\/\/[^\s"'<>]+$/i.test(out.image)) throw AppError.badRequest('Image must be an https:// URL');
  if (has('category')) {
    if (!PIZZA_CATEGORIES.includes(body.category)) throw AppError.badRequest('Invalid category');
    out.category = body.category;
  }
  if (has('price')) {
    const n = Number(body.price);
    if (!Number.isFinite(n) || n < 0 || n > 1000) throw AppError.badRequest('Invalid price');
    out.price = Math.round(n * 100) / 100;
  }
  if (has('rating')) {
    const n = Number(body.rating);
    if (!Number.isFinite(n) || n < 0 || n > 5) throw AppError.badRequest('Invalid rating');
    out.rating = n;
  }
  for (const key of ['isVegetarian', 'isSpicy', 'isAvailable']) {
    if (!has(key)) continue;
    if (typeof body[key] !== 'boolean') throw AppError.badRequest(`Invalid ${key}`);
    out[key] = body[key];
  }
  if (!partial) {
    for (const key of ['name', 'description', 'price', 'image', 'category']) {
      if (out[key] === undefined || out[key] === '') throw AppError.badRequest(`${key} is required`);
    }
  }
  return out;
};

module.exports = { validatePizza };
