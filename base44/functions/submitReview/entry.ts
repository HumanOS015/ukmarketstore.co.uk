import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { sanitizeText } from "../../shared/sanitize.ts";

// A review is buyer reputation data, so it may only be written by the buyer who
// actually received that order. Every identifying field (product, seller, buyer) is
// taken from the order server-side, so a review can't be aimed at another seller or
// forged in someone else's name, and one order can only ever produce one review.
// Review writes are admin-only at the data layer — this function is the only path in.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));

    const orderId = typeof body.orderId === "string" ? body.orderId : null;
    const rating = Number(body.rating);
    const comment = sanitizeText(body.comment || "", 500);

    if (!orderId) {
      return Response.json({ error: "Missing order" }, { status: 400 });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return Response.json({ error: "Choose a rating from 1 to 5" }, { status: 400 });
    }

    const me = await base44.auth.me().catch(() => null);
    if (!me?.email) {
      return Response.json({ error: "You must be logged in" }, { status: 401 });
    }

    let order = null;
    try {
      order = (await base44.asServiceRole.entities.Order.filter({ id: orderId }))[0] || null;
    } catch {
      order = null; // malformed record id
    }
    if (!order) {
      return Response.json({ error: "Order not found" }, { status: 404 });
    }
    if (order.buyer_email !== me.email) {
      return Response.json({ error: "You can only review your own orders" }, { status: 403 });
    }
    if (!["delivered", "completed"].includes(order.status)) {
      return Response.json({ error: "You can review an order once it has been delivered" }, { status: 400 });
    }

    const existing = await base44.asServiceRole.entities.Review.filter({ order_id: order.id });
    if (existing.length > 0) {
      return Response.json({ error: "You've already reviewed this order" }, { status: 409 });
    }

    const review = await base44.asServiceRole.entities.Review.create({
      order_id: order.id,
      product_id: order.product_id,
      seller_email: order.seller_email,
      buyer_email: me.email,
      rating,
      comment,
    });

    return Response.json({ ok: true, review });
  } catch (error) {
    console.error("submitReview failed", error);
    return Response.json({ error: "Couldn't submit your review" }, { status: 500 });
  }
}