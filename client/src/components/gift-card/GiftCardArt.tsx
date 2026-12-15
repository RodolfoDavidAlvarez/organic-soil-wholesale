import { useState } from "react";
import { giftCardCreative } from "@shared/giftCardCreatives.js";

type Theme = "prelaunch" | "christmas" | "new_year" | "evergreen" | "show" | "closed";

export default function GiftCardArt({ theme = "evergreen" }: { theme?: Theme }) {
  const art = giftCardCreative(theme);
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="relative overflow-hidden rounded-[1.4rem] bg-[#183a23] shadow-[0_18px_40px_rgba(24,58,35,0.18)]">
      {!loaded && (
        <svg viewBox="0 0 640 400" role="img" aria-hidden="true" className="h-auto w-full">
          <rect width="640" height="400" fill="#183a23" />
          <text x="48" y="210" fill="#fffdf8" fontFamily="Georgia, serif" fontSize="42">A gift that grows.</text>
        </svg>
      )}
      <img
        src={art.src}
        srcSet={art.srcSet}
        sizes={art.sizes}
        width={art.width}
        height={art.height}
        alt={art.alt}
        decoding="async"
        className={loaded ? "h-auto w-full" : "absolute inset-0 h-full w-full object-cover opacity-0"}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(false)}
      />
    </div>
  );
}
