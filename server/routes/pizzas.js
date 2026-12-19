const express = require('express');
const {
  getOptions,
  getAdminOptions,
  updateOptions,
  getPizzas,
  getPizzaById,
  createPizza,
  updatePizza,
  deletePizza,
} = require('../controllers/pizzaController');
const { protect, optionalAuth, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.get('/options', getOptions); // option routes must stay before '/:id'
router.get('/options/admin', protect, adminOnly, getAdminOptions);
router.put('/options', protect, adminOnly, updateOptions); // sizes, crusts, toppings and delivery fee
router.get('/', optionalAuth, getPizzas);
router.get('/:id', getPizzaById);
router.post('/', protect, adminOnly, createPizza);
router.put('/:id', protect, adminOnly, updatePizza);
router.delete('/:id', protect, adminOnly, deletePizza);

module.exports = router;
