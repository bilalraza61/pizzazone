import { toCsv } from './csv';
import { DELIVERY_FEE, itemCount, itemPrice, orderNumber, orderStatus, orderTotal, paymentLabel } from './helpers';
import { Order, OrderItem } from './models';

const money = (n: number | undefined) => Math.round((n || 0) * 100) / 100;

/** "2× Quattro Formaggi (Large, Thin crust, + Mushrooms) [note: extra crispy]" */
const describeItem = (i: OrderItem) => {
  const opts = [i.size, i.crust && `${i.crust} crust`, i.toppings?.length ? `+ ${i.toppings.join(', ')}` : ''].filter(Boolean);
  return `${i.quantity}× ${i.name}${opts.length ? ` (${opts.join(', ')})` : ''}${i.note ? ` [note: ${i.note}]` : ''}`;
};

/** Local date-time as YYYY-MM-DD HH:mm, which every spreadsheet app sorts and parses correctly */
const stamp = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export const ORDER_EXPORT_HEADER = [
  'Order number', 'Placed', 'Status', 'Customer', 'Email', 'Recipient', 'Phone', 'Address', 'City',
  'Items', 'Item details', 'Subtotal', 'Delivery fee', 'Free delivery', 'Delivery saved', 'Total', 'Payment',
];

/** One CSV row per order, including the free-delivery saving */
export const orderExportRows = (orders: Order[]) =>
  orders.map((o) => {
    const fee = o.deliveryFee ?? DELIVERY_FEE;
    const saved = money(o.deliverySavings);
    const total = orderTotal(o);
    const subtotal = o.subtotal ?? money(o.items.reduce((s, i) => s + itemPrice(i) * i.quantity, 0));
    return [
      orderNumber(o),
      stamp(o.createdAt),
      orderStatus(o),
      o.customer?.name || o.deliveryAddress?.name || '',
      o.customer?.email || '',
      o.deliveryAddress?.name || '',
      o.deliveryAddress?.phone || o.customer?.phone || '',
      o.deliveryAddress?.address || '',
      o.deliveryAddress?.city || '',
      itemCount(o),
      o.items.map(describeItem).join('; '),
      money(subtotal),
      money(fee),
      saved > 0 ? 'Yes' : 'No',
      saved,
      money(total),
      paymentLabel(o),
    ];
  });

export const ordersToCsv = (orders: Order[]) => toCsv(ORDER_EXPORT_HEADER, orderExportRows(orders));
