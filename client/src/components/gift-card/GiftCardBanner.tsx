import { useEffect, useState } from "react";
import { Link } from "wouter";
import { X } from "lucide-react";
import { useGiftCardOffer } from "@/lib/giftCardOffer";

const DISMISS_PREFIX = "osw-gc-banner";

type Props = { onLayoutChange?: () => void };

export default function GiftCardBanner({ onLayoutChange }: Props) {
  const { offer } = useGiftCardOffer();
  const banner = offer?.banner;
  const theme = offer?.theme || "live";
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      setDismissed(window.sessionStorage.getItem(`${DISMISS_PREFIX}:${theme}`) === "1");
    } catch {
      setDismissed(false);
    }
  }, [theme]);

  useEffect(() => {
    onLayoutChange?.();
  }, [banner, dismissed, onLayoutChange]);

  if (!banner || dismissed) return null;
  const christmas = offer?.theme === "christmas";
  return (
    <div className={christmas ? "bg-[#6f2430] text-[#fff8f4]" : "bg-[#10261c] text-[#f6f3ea]"}>
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 lg:px-6">
        <Link href="/giftcard" className="flex min-h-11 min-w-0 flex-1 items-center gap-3">
          <span className="hidden text-[11px] font-bold uppercase tracking-[0.16em] text-[#e8d3a8] sm:inline">{banner.title}</span>
          <span className="text-sm font-semibold leading-snug">{banner.body}</span>
        </Link>
        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10"
          aria-label="Dismiss gift card announcement"
          onClick={() => {
            try { window.sessionStorage.setItem(`${DISMISS_PREFIX}:${theme}`, "1"); } catch { /* Dismissal is optional. */ }
            setDismissed(true);
          }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
