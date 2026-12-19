const asyncHandler = require('../utils/asyncHandler');
const pizzaService = require('../services/pizzaService');
const { validatePizza } = require('../validators/pizzaValidator');
const optionsService = require('../services/optionsService');

// @route GET /api/pizzas  @access Public (admins may add ?showUnavailable=true)
const getPizzas = asyncHandler(async (req, res) => {
  const pizzas = await pizzaService.list(req.query, req.user);
  res.json({ success: true, count: pizzas.length, data: pizzas });
});

// @route GET /api/pizzas/:id  @access Public
const getPizzaById = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await pizzaService.getById(req.params.id) });
});

// @route POST /api/pizzas  @access Admin
const createPizza = asyncHandler(async (req, res) => {
  const pizza = await pizzaService.create(validatePizza(req.body));
  res.status(201).json({ success: true, data: pizza });
});

// @route PUT /api/pizzas/:id  @access Admin
const updatePizza = asyncHandler(async (req, res) => {
  const pizza = await pizzaService.update(req.params.id, validatePizza(req.body, { partial: true }));
  res.json({ success: true, data: pizza });
});

// @route DELETE /api/pizzas/:id  @access Admin
const deletePizza = asyncHandler(async (req, res) => {
  await pizzaService.remove(req.params.id);
  res.json({ success: true, message: 'Pizza deleted successfully' });
});

// @route GET /api/pizzas/options  @access Public — sizes, crusts and toppings with prices
const getOptions = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-cache'); // admins can change prices at any time
  res.json({ success: true, data: await optionsService.getPublic() });
});

// @route GET /api/pizzas/options/admin  @access Admin — includes switched-off toppings
const getAdminOptions = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await optionsService.getAll() });
});

// @route PUT /api/pizzas/options  @access Admin
// body: { sizes?: [{ id, priceDelta }], crusts?: [{ id, priceDelta }], toppings?: [{ id, price, active }], deliveryFee?: number, freeDeliveryMin?: number }
const updateOptions = asyncHandler(async (req, res) => {
  const { sizes, crusts, toppings, deliveryFee, freeDeliveryMin } = req.body || {};
  const data = await optionsService.update({ sizes, crusts, toppings, deliveryFee, freeDeliveryMin }, req.user._id);
  res.json({ success: true, data });
});

module.exports = { getOptions, getAdminOptions, updateOptions, getPizzas, getPizzaById, createPizza, updatePizza, deletePizza };
