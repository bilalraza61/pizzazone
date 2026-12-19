const AppError = require('../utils/AppError');
const { str, isObjectId, isPhone } = require('../utils/validate');
const { ORDER_LIMITS, PIZZA_OPTIONS } = require('../config/constants');

const SIZE_IDS = PIZZA_OPTIONS.sizes.map((s) => s.id);
const CRUST_IDS = PIZZA_OPTIONS.crusts.map((c) => c.id);
const TOPPING_IDS = PIZZA_OPTIONS.toppings.map((t) => t.id);

// Validates the shape of an order request. Prices are NOT read from the client — see orderService.
const validateOrderInput = (body = {}) => {
  const { items, deliveryAddress } = body;

  if (!Array.isArray(items) || items.length === 0) throw AppError.badRequest('Order must have at least one item');
  if (items.length > ORDER_LIMITS.maxLines) throw AppError.badRequest('Too many items in one order');

  const lines = items.map((item) => {
    const quantity = Number(item?.quantity);
    if (!isObjectId(item?.pizzaId) || !Number.isInteger(quantity) || quantity < 1 || quantity > ORDER_LIMITS.maxQtyPerLine) {
      throw AppError.badRequest('Invalid item in order');
    }
    // Customization (all optional; missing values fall back to Medium / Classic / no extras)
    const size = item.size ?? PIZZA_OPTIONS.defaults.size;
    const crust = item.crust ?? PIZZA_OPTIONS.defaults.crust;
    const toppings = item.toppings ?? [];
    if (!SIZE_IDS.includes(size) || !CRUST_IDS.includes(crust)) throw AppError.badRequest('Invalid size or crust');
    if (!Array.isArray(toppings) || toppings.length > TOPPING_IDS.length || !toppings.every((t) => TOPPING_IDS.includes(t))) {
      throw AppError.badRequest('Invalid toppings');
    }
    const note = item.note == null ? '' : str(item.note, PIZZA_OPTIONS.maxNoteLength);
    if (note === null) throw AppError.badRequest('Special request is too long');

    return { pizzaId: item.pizzaId, quantity, size, crust, toppings: [...new Set(toppings)], note };
  });

  const addr = deliveryAddress && typeof deliveryAddress === 'object' ? deliveryAddress : {};
  const address = {
    name: str(addr.name, 60),
    phone: str(addr.phone, 20),
    address: str(addr.address, 200),
    city: str(addr.city, 60),
    instructions: addr.instructions == null ? '' : str(addr.instructions, 300),
  };
  if (!address.name || !address.phone || !address.address || !address.city || address.instructions === null) {
    throw AppError.badRequest('Complete delivery address is required');
  }
  if (!isPhone(address.phone)) throw AppError.badRequest('Please provide a valid phone number');

  return { lines, address };
};

module.exports = { validateOrderInput };
