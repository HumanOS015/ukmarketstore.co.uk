import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

// Starts (or reuses) a buyer <-> seller conversation for a listing.
// Product.seller_email is a private field (only the listing creator and admins can read it),
// so the seller identity is resolved server-side here instead of in the browser.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e?.status === 401 ? null : Promise.reject(e)));
    if (!user?.email) return Response.json({ error: "Please sign in to message the seller" }, { status: 401 });

    const { productId } = await req.json().catch(() => ({}));
    if (!productId || typeof productId !== "string") {
      return Response.json({ error: "Missing listing" }, { status: 400 });
    }

    const product = await base44.asServiceRole.entities.Product.get(productId)
      .catch((e) => (e?.status === 404 ? null : Promise.reject(e)));
    if (!product) return Response.json({ error: "Listing not found" }, { status: 404 });

    const sellerEmail = (product.seller_email || "").trim();
    if (!sellerEmail) return Response.json({ error: "This seller can't be messaged" }, { status: 400 });
    if (sellerEmail.toLowerCase() === user.email.toLowerCase()) {
      return Response.json({ error: "This is your own listing" }, { status: 400 });
    }

    const existingResult = await base44.asServiceRole.entities.SellerConversation.filter(
      { product_id: productId, buyer_email: user.email, seller_email: sellerEmail },
      "-created_date",
      1
    );
    const existing = Array.isArray(existingResult)
      ? existingResult
      : Array.isArray(existingResult?.items) ? existingResult.items : [];
    let conversation = existing[0];

    if (!conversation) {
      conversation = await base44.asServiceRole.entities.SellerConversation.create({
        product_id: productId,
        product_title: product.title || "",
        product_image: product.image_url || "",
        buyer_email: user.email,
        seller_email: sellerEmail,
        unread_for_buyer: false,
        unread_for_seller: false,
      });
    }

    return Response.json({ conversationId: conversation.id });
  } catch (error) {
    console.error("startSellerConversation failed", error);
    return Response.json({ error: error?.message || "Unable to open messages" }, { status: 500 });
  }
}