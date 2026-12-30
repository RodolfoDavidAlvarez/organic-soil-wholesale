import { Minus, Plus } from "lucide-react";

export function PillarMeters({
  nutrients,
  structure,
  biology,
}: {
  nutrients: number;
  structure: number;
  biology: number;
}) {
  const rows = [
    { id: "nutrients", label: "Nutrients", value: nutrients, color: "#c9842a" },
    { id: "structure", label: "Physical structure", value: structure, color: "#3d6b4f" },
    { id: "biology", label: "Living biology", value: biology, color: "#2f7d6d" },
  ];
  return (
    <div className="grid gap-3">
      {rows.map((row) => (
        <div key={row.id}>
          <div className="mb-1 flex items-center justify-between text-xs font-semibold text-[#183a23]">
            <span>{row.label}</span>
            <span className="tabular-nums text-stone-500">{row.value}/5</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#ece7da]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${Math.max(8, row.value * 20)}%`, background: row.color }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function StepperField({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  onChange: (value: number) => void;
}) {
  const clamp = (next: number) => Math.min(max, Math.max(min, Math.round(next / step) * step));
  const display = Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0$/, "");
  return (
    <div className="rounded-[20px] bg-[#f6f3ea] p-3 ring-1 ring-[#183a23]/6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-[#183a23]">{label}</p>
        <p className="text-sm font-bold tabular-nums text-[#183a23]">
          {display}
          <span className="ml-1 text-xs font-semibold text-stone-500">{unit}</span>
        </p>
      </div>
      <div className="mt-2.5 flex items-center gap-2">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          onClick={() => onChange(clamp(value - step))}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#183a23] shadow-sm ring-1 ring-[#183a23]/10"
        >
          <Minus className="h-4 w-4" />
        </button>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={label}
          onChange={(event) => onChange(clamp(Number(event.target.value)))}
          className="studio-range h-11 w-full"
        />
        <button
          type="button"
          aria-label={`Increase ${label}`}
          onClick={() => onChange(clamp(value + step))}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#183a23] shadow-sm ring-1 ring-[#183a23]/10"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function roundIn(value: number) {
  return Math.round(value * 10) / 10;
}

const SOIL_STOPS: Record<string, [string, string]> = {
  clay: ["#c4a07a", "#8d6848"],
  silt: ["#d2c2a4", "#a89070"],
  sand: ["#ead7a4", "#c4a46a"],
  general: ["#cbb392", "#8f7354"],
};

export function SoilCrossSection({
  nativeInches,
  amendmentInches,
  mulchInches,
  mixLabel,
  soilType,
  productName,
  amendmentLabel,
}: {
  nativeInches: number;
  amendmentInches: number;
  mulchInches: number;
  mixLabel: string;
  soilType: string;
  productName: string;
  amendmentLabel?: string;
}) {
  const native = Math.max(0, nativeInches);
  const amendment = Math.max(0, amendmentInches);
  const mulch = Math.max(0, mulchInches);
  const soilStops = SOIL_STOPS[soilType] || SOIL_STOPS.general;
  const layers = [
    mulch > 0 ? { key: "mulch", inches: mulch, label: `${roundIn(mulch)}" mulch`, top: "#8a5a32", bottom: "#5c3b22", ink: "#fff8ea" } : null,
    amendment > 0
      ? { key: "amendment", inches: amendment, label: amendmentLabel || `${roundIn(amendment)}" ${productName}`, top: "#e4c57a", bottom: "#c9a24e", ink: "#183a23" }
      : null,
    native > 0 ? { key: "native", inches: native, label: `${roundIn(native)}" native ${soilType}`, top: soilStops[0], bottom: soilStops[1], ink: "#183a23" } : null,
  ].filter(Boolean) as Array<{ key: string; inches: number; label: string; top: string; bottom: string; ink: string }>;

  const totalInches = layers.reduce((sum, layer) => sum + layer.inches, 0) || 1;
  const plotTop = 40;
  const plotHeight = 112;
  const plotLeft = 52;
  const plotWidth = 248;
  let cursor = plotTop;
  const drawn = layers.map((layer) => {
    const height = Math.max(20, (layer.inches / totalInches) * plotHeight);
    const next = { ...layer, y: cursor, height };
    cursor += height;
    return next;
  });
  const plotBottom = cursor;
  const scaleInches = Math.max(totalInches, 6);
  const ticks = [0, 2, 6, 12].filter((tick) => tick <= scaleInches);
  const inchToY = (inches: number) => plotTop + (inches / scaleInches) * (plotBottom - plotTop);

  return (
    <div className="overflow-hidden rounded-[22px] bg-[#14281c] p-3 text-white ring-1 ring-white/10">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#d7c39a]">Bed cross-section</p>
          <p className="mt-1 text-sm font-semibold">{mixLabel || productName}</p>
        </div>
        <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold capitalize">{soilType} soil</span>
      </div>
      <div className="mt-2.5 overflow-hidden rounded-[16px] bg-[#0f2117] p-2">
        {layers.length === 0 ? (
          <div className="flex h-24 items-center justify-center text-sm text-white/70">Ready-to-use spray, no soil layer</div>
        ) : (
          <svg viewBox={`0 0 320 ${Math.max(176, plotBottom + 14)}`} className="h-auto w-full" role="img" aria-label={`${productName} bed cross-section`}>
            <defs>
              {drawn.map((layer) => (
                <linearGradient key={layer.key} id={`soil-${layer.key}`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={layer.top} />
                  <stop offset="100%" stopColor={layer.bottom} />
                </linearGradient>
              ))}
              <pattern id="soil-grain" width="8" height="8" patternUnits="userSpaceOnUse">
                <circle cx="1.5" cy="2" r="0.7" fill="rgba(24,58,35,0.16)" />
                <circle cx="5.5" cy="5.5" r="0.6" fill="rgba(255,248,234,0.18)" />
              </pattern>
              <linearGradient id="soil-sky" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#1d3b2a" />
                <stop offset="100%" stopColor="#14281c" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="320" height={Math.max(176, plotBottom + 14)} fill="url(#soil-sky)" />
            <g>
              <path d="M176 44 C174 30 166 24 156 18" fill="none" stroke="#d7c39a" strokeWidth="2" />
              <path d="M176 44 C180 28 194 22 208 16" fill="none" stroke="#d7c39a" strokeWidth="2" />
              <path d="M156 18 C146 10 152 2 166 8 C160 16 158 18 156 18Z" fill="#7dba6a" />
              <path d="M208 16 C220 8 214 2 200 8 C206 16 208 17 208 16Z" fill="#9dcc7a" />
              <path d="M176 44 C176 32 176 24 176 14" fill="none" stroke="#efe4c8" strokeWidth="2.2" />
              <ellipse cx="176" cy="12" rx="5" ry="7" fill="#c9842a" />
            </g>
            {ticks.map((tick) => {
              const y = inchToY(tick);
              return (
                <g key={tick}>
                  <text x="40" y={y + 3} textAnchor="end" fontSize="10" fontWeight="700" fill="#d7c39a">
                    {`${tick}"`}
                  </text>
                  <line x1="44" x2="50" y1={y} y2={y} stroke="#d7c39a" strokeWidth="1.2" />
                </g>
              );
            })}
            <line x1="50" x2="50" y1={plotTop} y2={plotBottom} stroke="#d7c39a" strokeWidth="1.2" />
            {drawn.map((layer) => (
              <g key={layer.key}>
                <rect
                  x={plotLeft}
                  y={layer.y}
                  width={plotWidth}
                  height={layer.height}
                  fill={`url(#soil-${layer.key})`}
                  style={{ transition: "y 320ms ease, height 320ms ease" }}
                />
                <rect
                  x={plotLeft}
                  y={layer.y}
                  width={plotWidth}
                  height={layer.height}
                  fill="url(#soil-grain)"
                  style={{ transition: "y 320ms ease, height 320ms ease" }}
                />
                <text x={plotLeft + 12} y={layer.y + Math.min(18, layer.height / 2 + 4)} fontSize="11" fontWeight="700" fill={layer.ink}>
                  {layer.label}
                </text>
              </g>
            ))}
            <path
              d={`M176 ${plotTop} C176 ${plotTop + 28} 168 ${plotTop + 46} 158 ${plotBottom - 18}`}
              fill="none"
              stroke="#efe4c8"
              strokeWidth="1.6"
              opacity="0.85"
            />
            <path
              d={`M176 ${plotTop + 18} C190 ${plotTop + 40} 204 ${plotTop + 62} 214 ${plotBottom - 28}`}
              fill="none"
              stroke="#efe4c8"
              strokeWidth="1.4"
              opacity="0.7"
            />
            <path
              d={`M176 ${plotTop + 26} C160 ${plotTop + 48} 146 ${plotTop + 70} 138 ${plotBottom - 22}`}
              fill="none"
              stroke="#efe4c8"
              strokeWidth="1.3"
              opacity="0.65"
            />
          </svg>
        )}
      </div>
    </div>
  );
}
