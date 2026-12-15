import { FormEvent, useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import ProtectedAdminRoute from "@/components/admin/ProtectedAdminRoute";
import SEO from "@/components/layout/SEO";

type Report = {
  reps: { slug: string; name: string; faceCents: number; cashCents: number; earningsCents: number; cardCount: number; goalCents: number; rank: number }[];
  purchases: {
    id: string;
    buyer_email: string;
    quantity: number;
    face_value_cents: number;
    total_paid_cents: number;
    rep_slug: string | null;
    status: string;
    review_flag: string | null;
    created_at: string;
  }[];
  customers: { email: string; faceCents: number }[];
  capCents: number;
  goalCents: number;
};

function dollars(cents: number) {
  return (Math.round(cents) / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function authHeaders() {
  const token = window.localStorage.getItem("adminToken") || "";
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

export default function AdminGiftCards() {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [amount, setAmount] = useState("");
  const [notice, setNotice] = useState("");

  const load = async () => {
    const response = await fetch("/api/admin/gift-cards", { headers: authHeaders() });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      setError(data?.error || "The gift card report could not be loaded.");
      return;
    }
    setReport(data);
    setError("");
  };

  useEffect(() => {
    load().catch(() => setError("The gift card report could not be loaded."));
  }, []);

  const post = async (path: string, body: object) => {
    const response = await fetch(path, { method: "POST", headers: authHeaders(), body: JSON.stringify(body) });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(data?.error || "That action failed.");
    setNotice("Saved.");
    await load();
  };

  const redeem = async (event: FormEvent) => {
    event.preventDefault();
    setNotice("");
    try {
      await post("/api/admin/gift-cards/redeem", { code, amountCents: Math.round(Number(amount) * 100), note: "Yard redemption" });
      setCode("");
      setAmount("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not redeem that card.");
    }
  };

  return (
    <ProtectedAdminRoute>
      <AdminLayout>
        <SEO title="Gift cards" robots="noindex, nofollow" />
        <div className="space-y-8 p-4 md:p-6">
          <div>
            <h1 className="text-2xl font-bold text-[#183a23]">Gift cards</h1>
            <p className="text-sm text-stone-600">Staff only. Ranked by cash collected. $100 earned for every $2,000 collected. Refunds are excluded.</p>
          </div>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          {notice && <p className="text-sm text-[#215330]">{notice}</p>}
          <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {(report?.reps || []).map((rep) => (
              <article key={rep.slug} className="rounded-2xl border border-stone-200 bg-white p-4">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#8f7000]">Rank {rep.rank}</p>
                <h2 className="mt-1 text-lg font-bold">{rep.name}</h2>
                <p className="mt-2 text-2xl font-extrabold text-[#183a23]">{dollars(rep.cashCents || 0)}</p>
                <p className="text-sm text-stone-600">Cash collected · earned {dollars(rep.earningsCents || 0)}</p>
                <p className="text-sm text-stone-600">{rep.cardCount} cards · {dollars(rep.faceCents)} face value</p>
              </article>
            ))}
          </section>
          <section>
            <h2 className="text-lg font-bold">Purchases</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="text-stone-500">
                    <th className="py-2 pr-3">Buyer</th>
                    <th className="py-2 pr-3">Paid</th>
                    <th className="py-2 pr-3">Face</th>
                    <th className="py-2 pr-3">Rep</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(report?.purchases || []).map((row) => (
                    <tr key={row.id} className="border-t border-stone-100">
                      <td className="py-2 pr-3">{row.buyer_email}</td>
                      <td className="py-2 pr-3">{dollars(row.total_paid_cents)}</td>
                      <td className="py-2 pr-3">{dollars(row.quantity * row.face_value_cents)}</td>
                      <td className="py-2 pr-3">
                        <select
                          className="h-11 rounded-lg border px-2"
                          value={row.rep_slug || ""}
                          onChange={(event) => post("/api/admin/gift-cards/rep", { purchaseId: row.id, repSlug: event.target.value || null }).catch((err) => setError(err.message))}
                        >
                          <option value="">Unassigned</option>
                          {(report?.reps || []).map((rep) => <option key={rep.slug} value={rep.slug}>{rep.name}</option>)}
                        </select>
                      </td>
                      <td className="py-2 pr-3">{row.status}{row.review_flag ? ` · ${row.review_flag}` : ""}</td>
                      <td className="py-2">
                        <button type="button" className="mr-2 min-h-11 font-semibold underline" onClick={() => post("/api/admin/gift-cards/resend", { purchaseId: row.id }).catch((err) => setError(err.message))}>Resend</button>
                        {row.review_flag === "over_limit" && (
                          <button type="button" className="min-h-11 font-semibold underline" onClick={() => post("/api/admin/gift-cards/issue", { purchaseId: row.id }).catch((err) => setError(err.message))}>Issue anyway</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section>
            <h2 className="text-lg font-bold">Customer totals</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {(report?.customers || []).map((customer) => (
                <li key={customer.email}>{customer.email} · {dollars(customer.faceCents)} of {dollars(report?.capCents || 250000)}</li>
              ))}
            </ul>
          </section>
          <form className="max-w-md space-y-3 rounded-2xl border border-stone-200 bg-white p-4" onSubmit={redeem}>
            <h2 className="text-lg font-bold">Redeem at the yard</h2>
            <input className="h-12 w-full rounded-xl border px-3 text-base" placeholder="Gift card code" value={code} onChange={(event) => setCode(event.target.value)} />
            <input className="h-12 w-full rounded-xl border px-3 text-base" placeholder="Amount in dollars" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} />
            <button type="submit" className="h-12 rounded-full bg-[#183a23] px-5 font-semibold text-white">Redeem</button>
          </form>
        </div>
      </AdminLayout>
    </ProtectedAdminRoute>
  );
}
