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
          <div className="h-2.5 overflow-hidden rounded-full bg-[#ece7da]">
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
  return (
    <div className="rounded-[22px] bg-[#f6f3ea] p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-[#183a23]">{label}</p>
        <p className="text-sm font-bold tabular-nums text-[#183a23]">
          {value}
          <span className="ml-1 text-xs font-semibold text-stone-500">{unit}</span>
        </p>
      </div>
      <div className="mt-3 flex items-center gap-2">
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
          className="h-11 w-full accent-[#183a23]"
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
  const soilFill = soilType === "clay" ? "#b08968" : soilType === "sand" ? "#e0c48a" : soilType === "silt" ? "#c4b59a" : "#a89070";
  const layers = [
    mulch > 0 ? { key: "mulch", label: `${roundIn(mulch)}" mulch`, color: "#6b4a2b", weight: Math.max(mulch, 0.8), ink: "#fff8ea" } : null,
    amendment > 0 ? { key: "amendment", label: amendmentLabel || `${roundIn(amendment)}" ${productName}`, color: "#d7b56d", weight: Math.max(amendment, 0.8), ink: "#183a23" } : null,
    native > 0 ? { key: "native", label: `${roundIn(native)}" native ${soilType}`, color: soilFill, weight: Math.max(native, 1.2), ink: "#183a23" } : null,
  ].filter(Boolean) as Array<{ key: string; label: string; color: string; weight: number; ink: string }>;
  const total = layers.reduce((sum, layer) => sum + layer.weight, 0) || 1;

  return (
    <div className="overflow-hidden rounded-[24px] bg-[#183a23] p-4 text-white">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#d7c39a]">Bed cross-section</p>
          <p className="mt-1 text-sm font-semibold">{mixLabel || productName}</p>
        </div>
        <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold capitalize">{soilType} soil</span>
      </div>
      <div className="mt-3 overflow-hidden rounded-[18px] bg-[#10281a] p-2">
        {layers.length === 0 ? (
          <div className="flex h-28 items-center justify-center text-sm text-white/70">No soil layer for this product</div>
        ) : (
          <div className="flex h-36 flex-col overflow-hidden rounded-[14px]">
            {layers.map((layer) => (
              <div
                key={layer.key}
                className="flex items-center px-3 text-xs font-semibold"
                style={{
                  background: layer.color,
                  color: layer.ink,
                  flexGrow: layer.weight,
                  flexBasis: `${(layer.weight / total) * 100}%`,
                  minHeight: 28,
                }}
              >
                {layer.label}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function roundIn(value: number) {
  return Math.round(value * 10) / 10;
}
