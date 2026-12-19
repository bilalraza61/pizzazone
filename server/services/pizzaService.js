const Pizza = require('../models/Pizza');
const AppError = require('../utils/AppError');
const { str, isObjectId, escapeRegex } = require('../utils/validate');
const { PIZZA_CATEGORIES } = require('../config/constants');

// Strategy map: each sort option is a key, so unknown values fall back safely
const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  rating: { rating: -1 },
};

const list = async ({ search, category, sort, showUnavailable }, user) => {
  const query = {};
  // Only admins can see unavailable pizzas
  if (!(showUnavailable === 'true' && user?.role === 'admin')) query.isAvailable = true;
  if (typeof category === 'string' && PIZZA_CATEGORIES.includes(category)) query.category = category;

  // Escape user text so it is matched literally (no regex injection / ReDoS)
  const term = str(search, 60);
  if (term) {
    const re = new RegExp(escapeRegex(term), 'i');
    query.$or = [{ name: re }, { description: re }];
  }
  return Pizza.find(query).sort(SORTS[sort] || SORTS.newest);
};

const getById = async (id) => {
  const pizza = isObjectId(id) ? await Pizza.findById(id) : null;
  if (!pizza) throw AppError.notFound('Pizza not found');
  return pizza;
};

const create = (data) => Pizza.create(data);

const update = async (id, data) => {
  const pizza = isObjectId(id) ? await Pizza.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true }) : null;
  if (!pizza) throw AppError.notFound('Pizza not found');
  return pizza;
};

const remove = async (id) => {
  const pizza = isObjectId(id) ? await Pizza.findByIdAndDelete(id) : null;
  if (!pizza) throw AppError.notFound('Pizza not found');
};

module.exports = { list, getById, create, update, remove };
