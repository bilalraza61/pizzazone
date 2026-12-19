import { Order, OrderStatus } from './models';

export const DELIVERY_FEE = 3.99;

export const ORDER_STATUSES: OrderStatus[] = [
  'Pending', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled',
];

export const PIZZA_CATEGORIES = ['Classic', 'Cheese Lovers', 'Vegetarian', 'Spicy', 'Premium'];

export const FALLBACK_PIZZA_IMG = 'https://images.unsplash.com/photo-1598023696416-0193a0bcd302?w=200&q=80';

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const formatPrice = (amount: number | null | undefined) =>
  usd.format(Number(amount ?? 0));

export const formatDate = (dateString?: string) =>
  dateString
    ? new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';

export const formatDateTime = (dateString?: string) =>
  dateString
    ? new Date(dateString).toLocaleString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
      })
    : '';

export const getStatusColor = (status?: string) => {
  const map: Record<string, string> = {
    Pending: 'status-Pending',
    Confirmed: 'status-Confirmed',
    Preparing: 'status-Preparing',
    'Out for Delivery': 'status-OutforDelivery',
    Delivered: 'status-Delivered',
    Cancelled: 'status-Cancelled',
  };
  return (status && map[status]) || '';
};

// The API has used both field names over time; read whichever is present.
export const orderStatus = (o: Order): OrderStatus => o.status || o.orderStatus || 'Pending';
export const orderTotal = (o: Order) => o.total || o.totalAmount || 0;
export const orderNumber = (o: Order) => o.orderNumber || `#${o._id.slice(-8).toUpperCase()}`;
/** Number of pizzas in an order (all quantities, not just distinct lines) */
export const itemCount = (o: Order) => (o.items || []).reduce((sum, i) => sum + (i.quantity || 1), 0);
/** "1 item" / "3 items" */
export const itemCountLabel = (o: Order) => {
  const n = itemCount(o);
  return `${n} item${n === 1 ? '' : 's'}`;
};
export const itemPrice = (i: { priceAtOrder?: number; price?: number }) => i.priceAtOrder || i.price || 0;
export const firstName = (name?: string) => (name || '').split(' ')[0];
export const initial = (name?: string) => (name || '').charAt(0).toUpperCase();

/** Short payment label for admin and customer order lists */
export const paymentLabel = (o: Order): string => {
  if (o.paymentMethod !== 'card') return 'Cash on delivery';
  if (o.paymentStatus === 'paid') return 'Card · Paid';
  if (o.paymentStatus === 'expired') return 'Card · Canceled';
  return 'Card · Awaiting payment';
};
