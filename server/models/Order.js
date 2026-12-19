const mongoose = require('mongoose');
const crypto = require('crypto');
const { ORDER_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES, DELIVERY_FEE } = require('../config/constants');

const orderItemSchema = new mongoose.Schema(
  {
    pizza: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pizza',
      required: true,
    },
    name: { type: String, required: true },
    image: { type: String },
    priceAtOrder: { type: Number, required: true }, // unit price incl. size, crust and toppings
    basePrice: { type: Number }, // menu (Medium) price at the time of the order
    size: { type: String, default: 'Medium' },
    crust: { type: String, default: 'Classic' },
    toppings: { type: [String], default: [] }, // display names, e.g. "Extra cheese"
    note: { type: String, default: '', maxlength: 120 },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      unique: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (v) => v.length > 0,
        message: 'Order must have at least one item',
      },
    },
    deliveryAddress: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      instructions: { type: String, default: '' },
    },
    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, required: true, default: DELIVERY_FEE },
    // Fee waived by the free-delivery offer (0 when the customer paid delivery)
    deliverySavings: { type: Number, default: 0 },
    total: { type: Number, required: true },
    paymentMethod: {
      type: String,
      enum: [...PAYMENT_METHODS],
      default: 'cash_on_delivery',
    },
    paymentStatus: {
      type: String,
      enum: [...PAYMENT_STATUSES],
      default: 'unpaid',
    },
    stripeSessionId: { type: String, index: { unique: true, sparse: true } },
    paidAt: { type: Date },
    status: {
      type: String,
      enum: [...ORDER_STATUSES],
      default: 'Pending',
    },
  },
  { timestamps: true }
);

// Auto-generate order number before saving
orderSchema.pre('save', function () {
  if (!this.orderNumber) {
    const ts = Date.now().toString(36).toUpperCase();
    const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
    this.orderNumber = `PZ-${ts}-${rand}`;
  }
});

orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ status: 1 });

module.exports = mongoose.model('Order', orderSchema);
