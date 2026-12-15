type Theme = "prelaunch" | "christmas" | "new_year" | "evergreen" | "show" | "closed";

const ART = {
  prelaunch: { band: "#183a23", accent: "#b38a58", paper: "#fffdf8", ink: "#183a23", wash: "#efe6d4", kicker: "Opens December 15" },
  christmas: { band: "#6f2430", accent: "#1f6b3a", paper: "#fffaf6", ink: "#3a1720", wash: "#f3e1e4", kicker: "Merry Christmas" },
  new_year: { band: "#10261c", accent: "#c6a15b", paper: "#fffdf8", ink: "#10261c", wash: "#e7efe4", kicker: "Happy New Year" },
  evergreen: { band: "#215330", accent: "#8f7000", paper: "#fffdf8", ink: "#183a23", wash: "#e7f0e6", kicker: "Soil Seed & Water" },
  show: { band: "#183a23", accent: "#b38a58", paper: "#fffdf8", ink: "#183a23", wash: "#efe6d4", kicker: "Home & Garden Show" },
  closed: { band: "#183a23", accent: "#b38a58", paper: "#fffdf8", ink: "#183a23", wash: "#efe6d4", kicker: "Soil Seed & Water" },
};

export default function GiftCardArt({
  theme = "evergreen",
  faceLabel = "",
}: {
  theme?: Theme;
  faceLabel?: string;
}) {
  const art = ART[theme] || ART.evergreen;
  return (
    <svg viewBox="0 0 640 400" role="img" aria-label={faceLabel ? `Soil Seed and Water gift card, face value ${faceLabel}` : "Soil Seed and Water gift card"} className="h-auto w-full drop-shadow-[0_18px_40px_rgba(24,58,35,0.18)]">
      <defs>
        <linearGradient id={`gc-band-${theme}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={art.band} />
          <stop offset="1" stopColor={art.ink} />
        </linearGradient>
      </defs>
      <rect width="640" height="400" rx="28" fill={art.paper} />
      <rect width="18" height="400" fill={`url(#gc-band-${theme})`} />
      <rect x="0" y="0" width="640" height="8" fill={art.accent} />
      {theme === "christmas" && (
        <g fill={art.band} opacity="0.9">
          <circle cx="560" cy="64" r="6" />
          <circle cx="584" cy="88" r="4" />
          <path d="M548 96c16-28 36-28 52 0-18 4-34 4-52 0z" />
        </g>
      )}
      {theme === "new_year" && (
        <g fill={art.accent}>
          <path d="M560 48l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" />
          <path d="M592 86l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
        </g>
      )}
      {(theme === "evergreen" || theme === "prelaunch" || theme === "closed" || theme === "show") && (
        <g fill={art.accent} opacity="0.85">
          <ellipse cx="568" cy="72" rx="22" ry="10" transform="rotate(-30 568 72)" />
          <ellipse cx="590" cy="96" rx="16" ry="7" transform="rotate(20 590 96)" />
        </g>
      )}
      <text x="48" y="78" fill={art.accent} fontFamily="Montserrat, Arial, sans-serif" fontSize="14" fontWeight="700" letterSpacing="3">GIFT CARD 2026</text>
      <text x="48" y="132" fill={art.ink} fontFamily="Georgia, serif" fontSize="42">A gift that grows.</text>
      <text x="48" y="168" fill={art.band} fontFamily="Montserrat, Arial, sans-serif" fontSize="15" fontWeight="700" letterSpacing="1.4">A GIFT CARD FOR THE ONES U LOVE.</text>
      {faceLabel ? <text x="48" y="214" fill={art.ink} fontFamily="Montserrat, Arial, sans-serif" fontSize="18">Face value {faceLabel}</text> : null}
      <text x="48" y="248" fill={art.ink} fontFamily="Georgia, serif" fontSize="20">{art.kicker}</text>
      <text x="48" y="292" fill={art.ink} fontFamily="Montserrat, Arial, sans-serif" fontSize="14" opacity="0.8">FOR THE ONES WHO LOVE TO GROW</text>
      <text x="48" y="348" fill={art.ink} fontFamily="Montserrat, Arial, sans-serif" fontSize="13" letterSpacing="1.5">SOIL SEED &amp; WATER</text>
    </svg>
  );
}
