import { useEffect, useId, useState } from "react";
import { useGiftCardOffer } from "@/lib/giftCardOffer";
import { isThemePreviewRequested } from "@/lib/themePreview";

const PHASES = [
  { key: "prelaunch", label: "Pre-launch" },
  { key: "christmas", label: "Christmas" },
  { key: "new_year", label: "New Year" },
  { key: "show", label: "Show weekend Jan 16–17" },
  { key: "full_value", label: "After sale" },
] as const;

export default function GiftCardPreviewToggle() {
  const { offer, setPreview } = useGiftCardOffer();
  const [open, setOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailHtml, setEmailHtml] = useState("");
  const [emailStatus, setEmailStatus] = useState<"idle" | "loading" | "error">("idle");
  const titleId = useId();

  useEffect(() => {
    if (!emailOpen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setEmailOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [emailOpen]);

  if (!offer?.previewControls || !isThemePreviewRequested()) return null;

  const loadEmail = async () => {
    setEmailOpen(true);
    setEmailStatus("loading");
    const key = new URLSearchParams(window.location.search).get("gc_preview") || offer.previewKey || "";
    const headers: Record<string, string> = {};
    try {
      const token = window.localStorage.getItem("adminToken");
      if (token) headers.Authorization = `Bearer ${token}`;
    } catch { /* Preview deploys do not need an admin token. */ }
    try {
      const response = await fetch(`/api/gift-cards/email-preview${key ? `?gc_preview=${encodeURIComponent(key)}` : ""}`, {
        headers,
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.recipientHtml) {
        setEmailStatus("error");
        return;
      }
      setEmailHtml(data.recipientHtml);
      setEmailStatus("idle");
    } catch {
      setEmailStatus("error");
    }
  };

  return (
    <>
      <div className="fixed right-3 z-40 flex w-[min(100%-1.5rem,18rem)] flex-col items-end gap-2" style={{ top: "var(--app-header-height, 6.5rem)" }}>
        <button
          type="button"
          className="inline-flex h-11 items-center rounded-full bg-[#183a23] px-4 text-sm font-semibold text-white shadow-lg"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          Theme preview
        </button>
        {open && (
          <div className="w-full rounded-2xl border border-[#183a23]/10 bg-white p-3 shadow-xl">
            <p className="px-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#6b7468]">Preview date</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {PHASES.map((phase) => {
                const active = offer.previewKey === phase.key || (phase.key === "full_value" && offer.previewKey === "full_value");
                return (
                  <button
                    key={phase.key}
                    type="button"
                    className={`min-h-11 rounded-xl px-2 text-sm font-semibold ${active ? "bg-[#183a23] text-white" : "bg-[#f6f1e7] text-[#183a23]"}`}
                    onClick={() => setPreview(phase.key)}
                  >
                    {phase.label}
                  </button>
                );
              })}
            </div>
            <button type="button" className="mt-2 min-h-11 w-full rounded-xl bg-[#f6f1e7] text-sm font-semibold text-[#183a23]" onClick={() => setPreview(null)}>
              Live date
            </button>
            <button type="button" className="mt-2 min-h-11 w-full rounded-xl border border-[#183a23]/15 text-sm font-semibold text-[#183a23]" onClick={loadEmail}>
              Preview email
            </button>
            {offer.pricingNote && <p className="mt-2 px-1 text-xs leading-relaxed text-[#3d4a41]">{offer.pricingNote}</p>}
          </div>
        )}
      </div>
      {emailOpen && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#10261c]/50 p-3 sm:items-center" role="presentation" onClick={() => setEmailOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-4 py-3">
              <h2 id={titleId} className="font-heading text-lg text-[#183a23]">Email preview</h2>
              <button type="button" className="inline-flex h-11 items-center rounded-full px-3 text-sm font-semibold" onClick={() => setEmailOpen(false)}>Close</button>
            </div>
            <p className="px-4 pt-3 text-sm text-[#3d4a41]">Preview only. This email was not sent.</p>
            <div className="min-h-0 flex-1 p-3">
              {emailStatus === "loading" && <p className="p-4 text-sm">Loading the email…</p>}
              {emailStatus === "error" && <p className="p-4 text-sm" role="alert">The email preview could not be loaded.</p>}
              {emailStatus === "idle" && emailHtml && (
                <iframe title="Gift card email preview" className="h-[60vh] w-full rounded-xl border border-stone-200 bg-[#f6f1e7]" sandbox="" srcDoc={emailHtml} />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
