import { cn } from "@/lib/utils";

/**
 * Amazon-style price: current price first, then the crossed-out original
 * and a small "% off" pill when the listing is discounted.
 */
export default function PriceTag({ price, originalPrice, size = "md", className }) {
  const now = Number(price);
  const before = Number(originalPrice);
  const discounted = Number.isFinite(before) && Number.isFinite(now) && before > now;
  const percent = discounted ? Math.round(((before - now) / before) * 100) : 0;

  const priceClass = size === "lg" ? "text-2xl" : size === "sm" ? "text-sm" : "text-lg";
  const oldClass = size === "lg" ? "text-sm" : "text-xs";

  return (
    <div className={cn("flex flex-wrap items-center gap-x-2 gap-y-0.5", className)}>
      <span className={cn("font-bold text-primary whitespace-nowrap", priceClass)}>
        £{Number.isFinite(now) ? now.toFixed(2) : "0.00"}
      </span>
      {discounted && (
        <>
          <span className={cn("text-muted-foreground line-through whitespace-nowrap", oldClass)}>
            £{before.toFixed(2)}
          </span>
          <span className="rounded-full bg-destructive/10 px-1.5 py-0.5 text-[10px] font-bold leading-none text-destructive whitespace-nowrap">
            {percent}% off
          </span>
        </>
      )}
    </div>
  );
}