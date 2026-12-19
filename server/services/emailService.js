// Order emails over SMTP (Nodemailer). Sending never blocks or fails an order: errors are only logged.
// Configure SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS / MAIL_FROM in server/.env (see README).
const nodemailer = require('nodemailer');
const config = require('../config/env');

const { smtp } = config;
const enabled = Boolean(smtp.host && smtp.user && smtp.pass);
let transporter = null;
let warned = false;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465, // 465 = TLS from the start; 587 upgrades with STARTTLS
      auth: { user: smtp.user, pass: smtp.pass },
    });
  }
  return transporter;
};

// Everything customers typed (names, notes, address) is escaped before it goes into the HTML
const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const usd = (n) => `$${(Number(n) || 0).toFixed(2)}`;

const itemOptions = (item) =>
  [item.size, item.crust && `${item.crust} crust`, item.toppings?.length && `+ ${item.toppings.join(', ')}`].filter(Boolean).join(' · ');

/** Builds the order confirmation email (HTML + plain text). Exported for previews and tests. */
const buildOrderConfirmation = (order) => {
  const name = order.deliveryAddress?.name?.split(' ')[0] || 'there';
  const savings = Number(order.deliverySavings) || 0;
  const orderUrl = `${config.clientUrl}/order-confirmation/${order._id}`;
  const paid = order.paymentMethod === 'card' && order.paymentStatus === 'paid';
  const paymentLine = paid ? 'Paid by card' : 'Cash on delivery';
  const addr = order.deliveryAddress || {};

  const rows = order.items
    .map(
      (i) => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #f1f1f1;">
          <div style="font-weight:600;color:#1f2937;">${esc(i.name)} <span style="color:#6b7280;font-weight:500;">× ${i.quantity}</span></div>
          ${itemOptions(i) ? `<div style="font-size:13px;color:#6b7280;margin-top:2px;">${esc(itemOptions(i))}</div>` : ''}
          ${i.note ? `<div style="font-size:13px;color:#6b7280;margin-top:2px;font-style:italic;">“${esc(i.note)}”</div>` : ''}
        </td>
        <td style="padding:12px 0;border-bottom:1px solid #f1f1f1;text-align:right;white-space:nowrap;font-weight:600;color:#1f2937;">${usd(i.priceAtOrder * i.quantity)}</td>
      </tr>`
    )
    .join('');

  const deliveryCell = savings
    ? `<span style="color:#9ca3af;text-decoration:line-through;">${usd(savings)}</span> <strong style="color:#15803d;">Free</strong>`
    : order.deliveryFee
      ? usd(order.deliveryFee)
      : '<strong style="color:#15803d;">Free</strong>';

  const html = `<!DOCTYPE html>
<html><body style="margin:0;padding:0;background:#f6f6f6;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f6f6;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden;">
        <tr><td style="background:#e63946;padding:22px 28px;color:#ffffff;">
          <div style="font-size:22px;font-weight:800;">Pizza<span style="color:#ffd8b5;">Zone</span></div>
          <div style="font-size:14px;opacity:.9;margin-top:4px;">Order confirmed</div>
        </td></tr>
        <tr><td style="padding:26px 28px 6px;">
          <h1 style="margin:0 0 8px;font-size:20px;color:#1f2937;">Thanks, ${esc(name)}! Your order is in.</h1>
          <p style="margin:0;color:#4b5563;font-size:14px;line-height:1.5;">Order <strong>${esc(order.orderNumber)}</strong> has been received and the kitchen is on it. You can follow every step on the tracking page.</p>
          ${
            savings
              ? `<div style="margin:16px 0 0;padding:10px 14px;border-radius:10px;background:#f0fdf4;border:1px solid #bbf7d0;color:#166534;font-size:14px;font-weight:600;">🎉 Free delivery: you saved ${usd(savings)} on this order</div>`
              : ''
          }
        </td></tr>
        <tr><td style="padding:10px 28px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;">${rows}</table>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;color:#4b5563;margin-top:10px;">
            <tr><td style="padding:4px 0;">Subtotal</td><td style="padding:4px 0;text-align:right;">${usd(order.subtotal)}</td></tr>
            <tr><td style="padding:4px 0;">Delivery fee</td><td style="padding:4px 0;text-align:right;">${deliveryCell}</td></tr>
            <tr><td style="padding:10px 0 4px;border-top:1px solid #e5e7eb;font-size:16px;font-weight:700;color:#1f2937;">Total</td>
                <td style="padding:10px 0 4px;border-top:1px solid #e5e7eb;font-size:16px;font-weight:700;color:#1f2937;text-align:right;">${usd(order.total)}</td></tr>
            <tr><td style="padding:2px 0;font-size:13px;">Payment</td><td style="padding:2px 0;text-align:right;font-size:13px;">${paymentLine}</td></tr>
          </table>
        </td></tr>
        <tr><td style="padding:14px 28px;">
          <div style="background:#f9fafb;border-radius:10px;padding:12px 14px;font-size:13px;color:#4b5563;line-height:1.5;">
            <strong style="color:#1f2937;">Delivering to</strong><br>
            ${esc(addr.name)} · ${esc(addr.phone)}<br>${esc(addr.address)}, ${esc(addr.city)}
            ${addr.instructions ? `<br><em>${esc(addr.instructions)}</em>` : ''}
          </div>
        </td></tr>
        <tr><td align="center" style="padding:8px 28px 28px;">
          <a href="${esc(orderUrl)}" style="display:inline-block;background:#e63946;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 26px;border-radius:999px;font-size:15px;">Track your order</a>
        </td></tr>
      </table>
      <p style="color:#9ca3af;font-size:12px;margin:14px 0 0;">You're receiving this because you placed an order at PizzaZone.</p>
    </td></tr>
  </table>
</body></html>`;

  const text = [
    `Thanks, ${name}! Your PizzaZone order ${order.orderNumber} is confirmed.`,
    '',
    ...order.items.map((i) => `${i.quantity} × ${i.name}${itemOptions(i) ? ` (${itemOptions(i)})` : ''}  ${usd(i.priceAtOrder * i.quantity)}`),
    '',
    `Subtotal: ${usd(order.subtotal)}`,
    `Delivery fee: ${savings ? `Free (you saved ${usd(savings)})` : order.deliveryFee ? usd(order.deliveryFee) : 'Free'}`,
    `Total: ${usd(order.total)} (${paymentLine})`,
    '',
    `Delivering to: ${addr.name}, ${addr.address}, ${addr.city}`,
    `Track your order: ${orderUrl}`,
  ].join('\n');

  const subject = savings
    ? `Order ${order.orderNumber} confirmed (free delivery, you saved ${usd(savings)})`
    : `Order ${order.orderNumber} confirmed`;

  return { subject, html, text };
};

/** Send the confirmation to the customer. Fire-and-forget: never throws. */
const sendOrderConfirmation = async (order, toEmail) => {
  if (!enabled) {
    if (!warned) console.log('✉️  SMTP not configured: order emails are skipped (set SMTP_* in server/.env)');
    warned = true;
    return false;
  }
  if (!toEmail) return false;
  try {
    const { subject, html, text } = buildOrderConfirmation(order);
    await getTransporter().sendMail({ from: smtp.from, to: toEmail, subject, html, text });
    console.log(`✉️  Confirmation sent for ${order.orderNumber}`);
    return true;
  } catch (err) {
    console.error(`✉️  Could not send confirmation for ${order.orderNumber}: ${err.message}`);
    return false;
  }
};

module.exports = { sendOrderConfirmation, buildOrderConfirmation, isEnabled: () => enabled };
