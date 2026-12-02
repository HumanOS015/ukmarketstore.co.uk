import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { APP_URL } from "../../shared/stripe.ts";
import { sanitizeText } from "../../shared/sanitize.ts";

// Emails buyers who saved a listing when its price drops below the price they saved it at.
// Called by the "Price Drop Alert" workflow when a Product's price changes.
// Security: admin-only scheduled/automated task — admin session required, then service role.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);

    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const productId = typeof body.product_id === "string" ? body.product_id.trim() : "";
    if (!productId) return Response.json({ error: "product_id is required" }, { status: 400 });

    const product = await base44.asServiceRole.entities.Product
      .get(productId)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!product) return Response.json({ error: "Not found" }, { status: 404 });

    const price = Number(product.price);
    if (!Number.isFinite(price) || price <= 0) return Response.json({ notified: 0, reason: "no_price" });
    if (product.status !== "active") return Response.json({ notified: 0, reason: "not_active" });

    const saved = await base44.asServiceRole.entities.Wishlist.filter({ product_id: productId }, "-created_date", 500);

    // null/empty must read as "no value", not as 0.
    const toNumber = (value) => (value === null || value === undefined || value === "" ? NaN : Number(value));

    // Only buyers whose saved price is above the current price, and who have not
    // already been told about this price (or a lower one).
    const candidates = saved.filter((w) => {
      const savedPrice = toNumber(w.saved_price);
      if (!Number.isFinite(savedPrice) || savedPrice <= price) return false;
      const notifiedPrice = toNumber(w.notified_price);
      return !(Number.isFinite(notifiedPrice) && notifiedPrice <= price);
    });

    if (candidates.length === 0) return Response.json({ notified: 0 });

    const title = sanitizeText(product.title || "your saved item", 140);
    const money = (value) => `£${Number(value).toFixed(2)}`;
    const productUrl = `${APP_URL}/product/${product.id}`;

    let notified = 0;
    for (const entry of candidates) {
      const oldPrice = Number(entry.saved_price);
      const percent = Math.round(((oldPrice - price) / oldPrice) * 100);
      const savingLabel = percent >= 1 ? `${percent}% off` : `Save ${money(oldPrice - price)}`;

      try {
        await base44.asServiceRole.integrations.Core.SendEmail({
          to: entry.buyer_email,
          template_name: "PriceDropAlert",
          variables: {
            product_title: title,
            product_image: product.image_url || "",
            old_price: money(oldPrice),
            new_price: money(price),
            saving_label: savingLabel,
            product_url: productUrl,
          },
        });
        await base44.asServiceRole.entities.Wishlist.update(entry.id, { notified_price: price }).catch(() => {});
        notified++;
      } catch (error) {
        console.error("Price drop email failed", entry.id, error);
      }
    }

    return Response.json({ notified, candidates: candidates.length, price });
  } catch (error) {
    console.error("notifyPriceDrop error", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}