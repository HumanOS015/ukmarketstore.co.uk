import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { secrets } from 'base44:runtime';

const SITE_URL = 'https://ukmarketstore.co.uk';

// Seller-controlled strings (product title, tracking number) are interpolated into email
// templates. Strip HTML tags, angle brackets and line breaks so a malicious seller
// can't inject deceptive links/HTML or manipulate the email structure via a product title or
// tracking number. Cap length to keep notifications readable.
const sanitizeText = (value, max = 200) => {
  if (!value) return '';
  const s = String(value)
    .replace(/<[^>]*>/g, '')      // strip HTML tags
    .replace(/[<>\r\n\t]/g, ' ')  // neutralize angle brackets & line/control chars
    .trim();
  return s.length > max ? s.slice(0, max) + '…' : s;
};

const firstNameOf = (user) => ((user && user.full_name) || '').trim().split(/\s+/)[0] || 'there';

// Internal notification function — called only by trusted backend functions (checkout
// webhook, escrow release, refund, markShipped) which run server-side. Security: every
// event must present the shared ESCROW_RELEASE_TOKEN (read from secrets by the calling
// function, never hardcoded in a file), and each event is cross-checked against the
// order's current status — which only trusted backend flows can change — so a caller
// cannot trigger a fake email for an order that never underwent that transition. The
// "shipped" event is raised only by markShipped, which enforces first-ship dedup, so a
// seller cannot invoke orderNotification directly to spam the buyer with shipping emails.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const payload = await req.json();
    const { orderId, event } = payload;
    if (!orderId || !event) {
      return Response.json({ error: 'Missing orderId or event' }, { status: 400 });
    }

    // Each event maps to an order status that only a trusted backend flow sets.
    const REQUIRED_STATUS = {
      placed: 'paid',
      shipped: 'shipped',
      delivered: 'delivered',
      released: 'completed',
      refunded: 'refunded',
    };
    const requiredStatus = REQUIRED_STATUS[event];
    if (!requiredStatus) {
      return Response.json({ error: 'Unknown event' }, { status: 400 });
    }

    // Every event is raised only by a trusted backend function, which presents the shared
    // internal token. Auth is verified BEFORE any database lookup so unauthorized callers
    // (including a seller trying to re-trigger "shipped") can't probe order ids.
    if (!payload.internal_token || payload.internal_token !== secrets.get('ESCROW_RELEASE_TOKEN')) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const orders = await base44.asServiceRole.entities.Order.filter({ id: orderId }, '-created_date', 1);
    const order = orders[0];
    if (!order) return Response.json({ error: 'Order not found' }, { status: 404 });

    if (order.status !== requiredStatus) {
      return Response.json({ error: 'Order status does not match event' }, { status: 409 });
    }

    // "shipped" notification dedup is enforced upstream in markShipped (only sent on the
    // first paid -> shipped transition) AND here via the Order.shipping_notified flag, so a
    // repeat call — even with the internal token — cannot re-send the shipping email.

    const title = sanitizeText(order.product_title, 200) || 'your item';
    const price = typeof order.price === 'number' ? `£${order.price.toFixed(2)}` : '';
    const payout = typeof order.seller_payout === 'number' ? `£${order.seller_payout.toFixed(2)}` : '';
    const tracking = sanitizeText(order.tracking_number, 200);
    const carrier = sanitizeText(order.carrier, 60);
    const orderRef = (order.id || '').slice(-8).toUpperCase();
    const orderUrl = `${SITE_URL}/order/${order.id}`;
    const dashboardUrl = `${SITE_URL}/seller-dashboard`;

    const send = (to, template_name, variables) =>
      base44.asServiceRole.integrations.Core.SendEmail({
        to,
        template_name,
        variables,
        category: 'transactional',
      });

    // buyer_email originates from the public, unauthenticated checkout endpoint, which
    // accepts any email without ownership verification. Only send buyer-facing emails to
    // an address that belongs to a registered user (login = email verified by platform
    // auth), so the public endpoint can't be used as an open email relay to arbitrary
    // addresses. Seller emails are unaffected (seller_email is the verified Stripe Connect
    // account holder). This mirrors the registered-user gating in abandonedCartReminder.
    const buyerUser = (
      await base44.asServiceRole.entities.User.filter({ email: order.buyer_email }, '-created_date', 1).catch(() => [])
    )[0];
    const sellerUser = (
      await base44.asServiceRole.entities.User.filter({ email: order.seller_email }, '-created_date', 1).catch(() => [])
    )[0];

    const isBuyerRegistered = !!buyerUser;
    const sendBuyer = (template_name, variables) =>
      isBuyerRegistered ? send(order.buyer_email, template_name, variables) : Promise.resolve();

    const item = { item_name: title, order_id: orderRef };
    const buyer = { ...item, first_name: firstNameOf(buyerUser) };
    const seller = { ...item, first_name: firstNameOf(sellerUser) };

    if (event === 'placed') {
      await send(order.seller_email, 'NewOrder', {
        ...seller,
        item_price: price,
        payout_amount: payout,
        cta_url: dashboardUrl,
      });
      await sendBuyer('OrderReceipt', {
        ...buyer,
        item_price: price,
        total: price,
        cta_url: orderUrl,
      });
    } else if (event === 'shipped') {
      // Defense-in-depth dedup: even if a caller somehow presented the internal
      // token, the "Your order has shipped" email may only be sent once per order.
      // markShipped raises this event only on the first paid -> shipped transition;
      // this flag is the second lock that prevents repeat sends.
      if (order.shipping_notified) {
        return Response.json({ error: 'Shipping notification already sent' }, { status: 409 });
      }
      await sendBuyer('OrderShipped', {
        ...buyer,
        carrier: carrier || 'the courier',
        tracking_number: tracking || 'not provided',
        cta_url: orderUrl,
      });
      await base44.asServiceRole.entities.Order.update(order.id, { shipping_notified: true });
    } else if (event === 'delivered') {
      await send(order.seller_email, 'OrderDelivered', {
        ...seller,
        item_price: price,
        payout_amount: payout,
        cta_url: dashboardUrl,
      });
    } else if (event === 'released') {
      await send(order.seller_email, 'PayoutReleased', {
        ...seller,
        payout_amount: payout,
        cta_url: dashboardUrl,
      });
      await sendBuyer('DeliveryConfirmed', {
        ...buyer,
        cta_url: `${SITE_URL}/orders`,
      });
    } else if (event === 'refunded') {
      await sendBuyer('RefundIssued', {
        ...buyer,
        refund_amount: price,
        cta_url: `${SITE_URL}/orders`,
      });
      await send(order.seller_email, 'OrderRefunded', {
        ...seller,
        cta_url: dashboardUrl,
      });
    }

    return Response.json({ ok: true });
  } catch (error) {
    console.error("orderNotification error", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}