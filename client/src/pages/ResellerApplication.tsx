import { ChangeEvent, FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { CheckCircle2, Store } from "lucide-react";
import SEO from "@/components/layout/SEO";
import { CUSTOMER_SUPPORT_PHONE_DISPLAY, CUSTOMER_SUPPORT_PHONE_TEL } from "@/config/contact";
import {
  BUSINESS_TYPES,
  FULFILLMENT_OPTIONS,
  HEARD_ABOUT_OPTIONS,
  RESELLER_OPENING_MINIMUM_LABEL,
  RESELLER_PROGRAM_REQUIREMENTS,
  ResellerApplicationError,
  normalizeResellerApplication,
} from "@shared/resellerApplications.js";

type CatalogSize = { key: string; label: string };
type CatalogProduct = { id: number; name: string; detail: string; sizes: CatalogSize[] };
type CatalogGroup = { id: string; title: string; products: CatalogProduct[] };
type Catalog = { groups: CatalogGroup[] };

const emptyForm = {
  businessName: "",
  dba: "",
  businessType: "",
  businessTypeOther: "",
  contactName: "",
  title: "",
  email: "",
  phone: "",
  storeAddress: "",
  locationCount: "1",
  website: "",
  tptLicense: "",
  ein: "",
  productsOther: "",
  includeOther: false,
  estimatedFirstOrder: "",
  displaySpace: "",
  heardAbout: "",
  heardAboutDetail: "",
  fulfillment: "",
  notes: "",
  authorizedSigner: "",
  agreeToTerms: false,
  understandsOpeningMinimum: false,
  companyFax: "",
};

const fieldClass =
  "mt-1.5 flex min-h-12 w-full rounded-xl border border-[#d5ddd6] bg-white px-3 py-2 text-base text-[#183a23] outline-none transition focus:border-[#183a23] focus:ring-2 focus:ring-[#183a23]/30";

function Field({
  label,
  hint,
  children,
  optional = false,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  optional?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-[#183a23]">
        {label}
        {optional ? <span className="ml-2 font-medium text-[#6b7468]">Optional</span> : null}
      </span>
      {hint ? <span className="mt-1 block text-sm text-[#5c675f]">{hint}</span> : null}
      {children}
    </label>
  );
}

export default function ResellerApplication() {
  const [form, setForm] = useState(emptyForm);
  const [productKeys, setProductKeys] = useState<string[]>([]);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const honeypotRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/reseller/products")
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.error || "The product list is unavailable.");
        return body as Catalog;
      })
      .then((body) => {
        if (!cancelled) setCatalog(body);
      })
      .catch((loadError) => {
        if (!cancelled) setCatalogError(loadError.message || "The product list is unavailable. Please refresh the page.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedCount = productKeys.length + (form.includeOther ? 1 : 0);

  const set = (key: keyof typeof emptyForm) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const target = event.target;
    const value = target instanceof HTMLInputElement && target.type === "checkbox" ? target.checked : target.value;
    setForm((current) => ({ ...current, [key]: value }));
  };

  const toggleProduct = (key: string) => {
    setProductKeys((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!catalog) {
      setError(catalogError || "The product list is still loading.");
      return;
    }
    const payload = {
      ...form,
      locationCount: Number(form.locationCount),
      productKeys,
      company_fax: honeypotRef.current?.value || form.companyFax,
    };
    try {
      normalizeResellerApplication(payload, catalog);
    } catch (validationError) {
      setError(validationError instanceof ResellerApplicationError ? validationError.message : "Check the form and try again.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/reseller", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || body.ok === false) {
        throw new Error(body.error || "We could not submit your application. Please try again.");
      }
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "We could not submit your application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-[70vh] bg-[#f5f2ea] px-4 py-12 sm:py-20">
        <SEO title="Reseller Application Received" robots="noindex,follow" canonical="https://www.organicsoilwholesale.com/reseller" />
        <div className="mx-auto max-w-2xl rounded-3xl border border-[#dfe7e1] bg-white px-6 py-10 text-center shadow-sm sm:px-12 sm:py-14">
          <CheckCircle2 className="mx-auto h-16 w-16 text-[#397854]" aria-hidden="true" />
          <h1 className="mt-6 font-heading text-3xl font-bold text-[#183a23]">Application received</h1>
          <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-slate-600">
            Soil Seed &amp; Water received your reseller application. A representative will follow up.
          </p>
          <Link href="/" className="mt-8 inline-flex min-h-12 items-center justify-center rounded-xl bg-[#183a23] px-6 text-sm font-bold text-white transition hover:bg-[#215330]">
            Return to Organic Soil Wholesale
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#f5f2ea]">
      <SEO
        title="Reseller Application"
        description="Hardware stores, nurseries, and garden centers can apply to resell Soil Seed & Water bagged soils, compost, castings, mulch, and specialty blends."
        canonical="https://www.organicsoilwholesale.com/reseller"
      />

      <section className="bg-[#183a23] text-white">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#d9b879]">Soil Seed &amp; Water</p>
          <h1 className="mt-3 font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">Reseller application</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
            Hardware stores, nurseries, garden centers, and feed stores can apply to carry our bagged soils, compost, worm castings, mulch, specialty blends, and add-ons.
          </p>
          <a href={CUSTOMER_SUPPORT_PHONE_TEL} className="mt-6 inline-flex min-h-11 items-center text-sm font-semibold text-[#e8d3a8] underline-offset-4 hover:underline">
            Questions? Call {CUSTOMER_SUPPORT_PHONE_DISPLAY}
          </a>
        </div>
      </section>

      <form onSubmit={onSubmit} className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-12" noValidate>
        <section className="rounded-3xl border border-[#e4d3ae] bg-[#fffaf0] p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <Store className="mt-0.5 h-6 w-6 shrink-0 text-[#8f7000]" aria-hidden="true" />
            <div>
              <h2 className="font-heading text-xl font-bold text-[#183a23]">Program requirements</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#3d4a41] sm:text-base">{RESELLER_PROGRAM_REQUIREMENTS}</p>
            </div>
          </div>
          <label className="mt-4 flex min-h-12 items-start gap-3 rounded-2xl bg-white px-3 py-3 text-sm font-semibold text-[#183a23] sm:text-base">
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 shrink-0 accent-[#183a23]"
              checked={form.understandsOpeningMinimum}
              onChange={set("understandsOpeningMinimum")}
              required
            />
            <span>{RESELLER_OPENING_MINIMUM_LABEL}</span>
          </label>
        </section>

        <section className="rounded-3xl border border-[#dfe7e1] bg-white p-5 shadow-sm sm:p-7">
          <h2 className="font-heading text-2xl font-bold text-[#183a23]">Business</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Business name">
              <input className={fieldClass} value={form.businessName} onChange={set("businessName")} autoComplete="organization" required />
            </Field>
            <Field label="DBA" optional>
              <input className={fieldClass} value={form.dba} onChange={set("dba")} autoComplete="organization" />
            </Field>
            <Field label="Business type">
              <select className={fieldClass} value={form.businessType} onChange={set("businessType")} required>
                <option value="">Choose one</option>
                {BUSINESS_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </Field>
            {form.businessType === "other" ? (
              <Field label="Describe the business">
                <input className={fieldClass} value={form.businessTypeOther} onChange={set("businessTypeOther")} required />
              </Field>
            ) : null}
            <Field label="Number of locations">
              <input className={fieldClass} inputMode="numeric" min={1} max={500} type="number" value={form.locationCount} onChange={set("locationCount")} required />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Store address">
                <textarea className={`${fieldClass} min-h-24`} value={form.storeAddress} onChange={set("storeAddress")} autoComplete="street-address" required />
              </Field>
            </div>
            <Field label="Website" optional>
              <input className={fieldClass} inputMode="url" value={form.website} onChange={set("website")} autoComplete="url" placeholder="https://" />
            </Field>
            <Field label="Arizona TPT / resale license">
              <input className={fieldClass} value={form.tptLicense} onChange={set("tptLicense")} autoComplete="off" required />
            </Field>
            <Field label="EIN" optional hint="Federal employer identification number.">
              <input className={fieldClass} value={form.ein} onChange={set("ein")} autoComplete="off" inputMode="numeric" placeholder="XX-XXXXXXX" />
            </Field>
          </div>
        </section>

        <section className="rounded-3xl border border-[#dfe7e1] bg-white p-5 shadow-sm sm:p-7">
          <h2 className="font-heading text-2xl font-bold text-[#183a23]">Contact</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Contact name">
              <input className={fieldClass} value={form.contactName} onChange={set("contactName")} autoComplete="name" required />
            </Field>
            <Field label="Title">
              <input className={fieldClass} value={form.title} onChange={set("title")} autoComplete="organization-title" required />
            </Field>
            <Field label="Email">
              <input className={fieldClass} type="email" inputMode="email" value={form.email} onChange={set("email")} autoComplete="email" required />
            </Field>
            <Field label="Phone">
              <input className={fieldClass} type="tel" inputMode="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" required />
            </Field>
          </div>
        </section>

        <section className="rounded-3xl border border-[#dfe7e1] bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-end justify-between gap-3">
            <h2 className="font-heading text-2xl font-bold text-[#183a23]">Products of interest</h2>
            <p className="text-sm font-semibold text-[#397854]">{selectedCount} selected</p>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#5c675f]">Choose the bag sizes you want to carry. The list comes from the current Soil Seed &amp; Water catalog.</p>

          {catalogError ? <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{catalogError}</p> : null}
          {!catalog && !catalogError ? <p className="mt-4 text-sm text-[#5c675f]">Loading the current product list…</p> : null}

          <div className="mt-6 space-y-8">
            {catalog?.groups.map((group) => (
              <fieldset key={group.id}>
                <legend className="font-heading text-lg font-bold text-[#183a23]">{group.title}</legend>
                <div className="mt-3 space-y-3">
                  {group.products.map((product) => (
                    <div key={product.id} className="rounded-2xl border border-[#e4ebe6] p-3 sm:p-4">
                      <p className="font-semibold text-[#183a23]">{product.name}</p>
                      {product.detail ? <p className="text-sm text-[#5c675f]">{product.detail}</p> : null}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {product.sizes.map((size) => {
                          const checked = productKeys.includes(size.key);
                          return (
                            <label
                              key={size.key}
                              className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm font-semibold ${
                                checked ? "border-[#183a23] bg-[#183a23] text-white" : "border-[#d5ddd6] bg-[#f7f6f1] text-[#183a23]"
                              }`}
                            >
                              <input
                                type="checkbox"
                                className="h-4 w-4 accent-[#d9b879]"
                                checked={checked}
                                onChange={() => toggleProduct(size.key)}
                              />
                              {size.label}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>

          <label className="mt-6 flex min-h-12 items-center gap-3 text-sm font-semibold text-[#183a23]">
            <input type="checkbox" className="h-5 w-5 accent-[#183a23]" checked={form.includeOther} onChange={set("includeOther")} />
            Other
          </label>
          {form.includeOther ? (
            <Field label="Which other product?">
              <input className={fieldClass} value={form.productsOther} onChange={set("productsOther")} required />
            </Field>
          ) : null}
        </section>

        <section className="rounded-3xl border border-[#dfe7e1] bg-white p-5 shadow-sm sm:p-7">
          <h2 className="font-heading text-2xl font-bold text-[#183a23]">First order</h2>
          <div className="mt-5 grid gap-4">
            <Field label="Estimated first order" hint="Quantity only. For example, 24 bags of 1 CF products, or 4 cases of 7.5 qt bags.">
              <input className={fieldClass} value={form.estimatedFirstOrder} onChange={set("estimatedFirstOrder")} required />
            </Field>
            <Field label="Display space available">
              <input className={fieldClass} value={form.displaySpace} onChange={set("displaySpace")} placeholder="Shelf, endcap, outdoor stack" required />
            </Field>
            <Field label="How did you hear about us?">
              <select className={fieldClass} value={form.heardAbout} onChange={set("heardAbout")} required>
                <option value="">Choose one</option>
                {HEARD_ABOUT_OPTIONS.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </Field>
            {form.heardAbout === "Other" ? (
              <Field label="Where did you hear about us?">
                <input className={fieldClass} value={form.heardAboutDetail} onChange={set("heardAboutDetail")} required />
              </Field>
            ) : null}
            <fieldset>
              <legend className="text-sm font-semibold text-[#183a23]">Preferred delivery or pickup</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {FULFILLMENT_OPTIONS.map((option) => (
                  <label key={option.value} className="flex min-h-12 items-center gap-2 rounded-xl border border-[#d5ddd6] px-3 text-sm font-semibold text-[#183a23]">
                    <input
                      type="radio"
                      name="fulfillment"
                      className="h-5 w-5 accent-[#183a23]"
                      value={option.value}
                      checked={form.fulfillment === option.value}
                      onChange={set("fulfillment")}
                      required
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="Notes" optional>
              <textarea className={`${fieldClass} min-h-28`} value={form.notes} onChange={set("notes")} />
            </Field>
          </div>
        </section>

        <section className="rounded-3xl border border-[#dfe7e1] bg-white p-5 shadow-sm sm:p-7">
          <h2 className="font-heading text-2xl font-bold text-[#183a23]">Authorization</h2>
          <div className="mt-5 grid gap-4">
            <Field label="Authorized signer name">
              <input className={fieldClass} value={form.authorizedSigner} onChange={set("authorizedSigner")} autoComplete="name" required />
            </Field>
            <label className="flex min-h-12 items-start gap-3 text-sm leading-relaxed text-[#183a23] sm:text-base">
              <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[#183a23]" checked={form.agreeToTerms} onChange={set("agreeToTerms")} required />
              <span>I am authorized to apply for this business, and the information in this application is accurate.</span>
            </label>
          </div>

          {error ? (
            <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{error}</p>
          ) : null}

          <button
            type="submit"
            disabled={submitting || !catalog}
            className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#183a23] px-6 text-base font-bold text-white transition hover:bg-[#215330] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {submitting ? "Sending application…" : "Submit application"}
          </button>
        </section>

        <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
          <label>
            Fax
            <input ref={honeypotRef} name="company_fax" tabIndex={-1} autoComplete="off" value={form.companyFax} onChange={set("companyFax")} />
          </label>
        </div>
      </form>
    </div>
  );
}
