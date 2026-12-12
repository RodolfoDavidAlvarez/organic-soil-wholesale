import { trackEvent } from "@/lib/analytics";
import { Sprout } from "lucide-react";

const sampleProducts: Record<number, string> = {
  1000: "Simon’s Gold",
  1001: "Mikey’s Worm Poop",
  3000: "Nature’s Blanket Premium Mulch",
  111: "PlantPal Plus",
  4000: "SuperBooster",
};

export function SampleLink({
  productId,
  volume,
  source,
  className,
}: {
  productId?: number;
  volume?: string;
  source: string;
  className?: string;
}) {
  const params = new URLSearchParams({ utm_source: source });
  if (productId !== undefined) {
    if (!sampleProducts[productId]) return null;
    params.set("product", sampleProducts[productId]);
  }
  if (volume) params.set("volume", volume);
  return (
    <a
      href={`/free-sample?${params}#request`}
      target="_blank"
      rel="noopener noreferrer"
      className={
        className ??
        "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-[#b7c9b4] px-3 text-sm font-bold text-[#203c29] hover:bg-[#eef5e9]"
      }
      onClick={() =>
        trackEvent("Sample Request Clicked", {
          source,
          product_id: productId ?? 0,
          volume: volume ?? "undecided",
        })
      }
    >
      <Sprout aria-hidden size={17} /> Request a sample
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
