// Single source of truth for domain values shared by models, validators and services.
module.exports = Object.freeze({
  ROLES: Object.freeze(['customer', 'admin']),
  PIZZA_CATEGORIES: Object.freeze(['Classic', 'Cheese Lovers', 'Vegetarian', 'Spicy', 'Premium']),
  ORDER_STATUSES: Object.freeze(['Pending', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled']),
  // Orders that count towards revenue on the admin dashboard
  REVENUE_STATUSES: Object.freeze(['Delivered', 'Confirmed', 'Preparing', 'Out for Delivery']),
  PAYMENT_METHODS: Object.freeze(['cash_on_delivery', 'card']),
  // unpaid → paid (card via Stripe) | expired (checkout abandoned/cancelled). COD stays unpaid until delivery.
  PAYMENT_STATUSES: Object.freeze(['unpaid', 'paid', 'expired']),
  CURRENCY: 'usd',
  CHECKOUT_TTL_MINUTES: 30, // Stripe minimum is 30
  DELIVERY_FEE: 3.99, // USD
  FREE_DELIVERY_MIN: 30, // USD subtotal for free delivery; 0 = no free-delivery offer
  ORDER_LIMITS: Object.freeze({ maxLines: 30, maxQtyPerLine: 50 }),
  // Pizza customization price list (USD). The menu price is the Medium price.
  PIZZA_OPTIONS: Object.freeze({
    sizes: Object.freeze([
      { id: 'small', name: 'Small', inches: 10, priceDelta: -3 },
      { id: 'medium', name: 'Medium', inches: 12, priceDelta: 0 },
      { id: 'large', name: 'Large', inches: 14, priceDelta: 4 },
    ]),
    crusts: Object.freeze([
      { id: 'classic', name: 'Classic', priceDelta: 0 },
      { id: 'thin', name: 'Thin', priceDelta: 0 },
      { id: 'gluten-free', name: 'Gluten-free', priceDelta: 2 },
    ]),
    toppings: Object.freeze([
      { id: 'extra-cheese', name: 'Extra cheese', price: 1.5, vegetarian: true },
      { id: 'mushrooms', name: 'Mushrooms', price: 1.25, vegetarian: true },
      { id: 'olives', name: 'Black olives', price: 1, vegetarian: true },
      { id: 'jalapenos', name: 'Jalapeños', price: 1, vegetarian: true },
      { id: 'onions', name: 'Red onion', price: 0.75, vegetarian: true },
      { id: 'peppers', name: 'Bell peppers', price: 1, vegetarian: true },
      { id: 'chicken', name: 'Grilled chicken', price: 2, vegetarian: false },
      { id: 'pepperoni', name: 'Pepperoni', price: 2, vegetarian: false },
    ]),
    defaults: Object.freeze({ size: 'medium', crust: 'classic' }),
    maxNoteLength: 120,
  }),
  PHONE_RE: /^[\d\s()+\-.]{7,20}$/,
});
