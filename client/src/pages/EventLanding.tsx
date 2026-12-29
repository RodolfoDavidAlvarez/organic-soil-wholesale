import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { CalendarDays, CheckCircle2, Loader2, MapPin } from "lucide-react";
import SEO from "@/components/layout/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EventSignupFields, type EventIntakeErrors, type EventIntakeValues } from "@/components/events/EventSignupFields";
import { getSswEventBySlug } from "@shared/sswEventCatalog.js";
import { trackEvent } from "@/lib/analytics";
import NotFound from "@/pages/not-found";

type FieldErrors = EventIntakeErrors & {
  name?: string;
  email?: string;
  phone?: string;
  consent?: string;
};

export default function EventLanding() {
  const [location, setLocation] = useLocation();
  const slug = location.startsWith("/events/") ? decodeURIComponent(location.slice("/events/".length).split("/")[0] || "") : "";
  const event = useMemo(() => getSswEventBySlug(slug), [slug]);

  useEffect(() => {
    if (event?.key === "plant-bingo-2027-01-23") setLocation("/plant-bingo");
  }, [event?.key, setLocation]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [intake, setIntake] = useState<EventIntakeValues>({
    customerType: "",
    zipCode: "",
    heardAbout: "",
    gardeningFocus: "",
  });
  const [eventUpdatesConsent, setEventUpdatesConsent] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [confirmation, setConfirmation] = useState<{ alreadyRegistered: boolean; message: string } | null>(null);

  if (!event) return <NotFound />;
  if (event.key === "plant-bingo-2027-01-23") return null;

  function validate() {
    const next: FieldErrors = {};
    if (name.trim().length < 2) next.name = "Please enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Please enter a valid email address.";
    if (phone.replace(/\D/g, "").length < 10) next.phone = "Please enter a valid phone number.";
    if (!intake.customerType) next.customerType = "Please tell us who you are.";
    if (!/^\d{5}$/.test(intake.zipCode)) next.zipCode = "Please enter a 5-digit ZIP code.";
    if (!eventUpdatesConsent) next.consent = "Please confirm that we may email you about this event.";
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit(formEvent: FormEvent) {
    formEvent.preventDefault();
    setError("");
    if (!validate()) return;
    setSubmitting(true);
    try {
      const response = await fetch("/api/events/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          eventKey: event.key,
          slug: event.slug,
          customerType: intake.customerType,
          zipCode: intake.zipCode,
          heardAbout: intake.heardAbout,
          gardeningFocus: intake.gardeningFocus,
          eventUpdatesConsent,
          marketingConsent,
          website,
          source: `events-${event.slug}`,
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "We could not save your RSVP.");
      setConfirmation({
        alreadyRegistered: Boolean(body.alreadyRegistered),
        message: body.message || "You're on the list!",
      });
      trackEvent("Event Signup", { eventKey: event.key, slug: event.slug });
    } catch (submitError: unknown) {
      setError(submitError instanceof Error ? submitError.message : "Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f5ee] text-[#1b3326]">
      <SEO
        title={event.name}
        description={`${event.whenLabel}. ${event.detail}`}
        canonical={`https://www.organicsoilwholesale.com${event.href}`}
      />
      <section className="border-b border-[#d7dfd0] bg-[#173526] px-4 py-12 text-white sm:py-16">
        <div className="mx-auto max-w-3xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#e4c37a]">{event.kicker}</p>
          <h1 className="mt-3 font-heading text-4xl font-bold tracking-[-0.03em] sm:text-5xl">{event.name}</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-white/85">{event.detail}</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <p className="flex items-start gap-2 text-sm font-semibold">
              <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#e4c37a]" />
              {event.whenLabel}{event.tentative ? " · Tentative" : ""}
            </p>
            <p className="flex items-start gap-2 text-sm font-semibold">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#e4c37a]" />
              <span>
                {event.locationName}
                {event.locationAddress ? <><br />{event.locationAddress}</> : null}
              </span>
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-xl px-4 py-10">
        <div className="rounded-[1.5rem] border border-[#d7c28a] bg-white p-5 shadow-sm sm:p-7">
          {confirmation ? (
            <div>
              <CheckCircle2 className="h-12 w-12 text-[#2f6b45]" />
              <h2 className="mt-3 font-heading text-2xl font-bold text-[#173526]">
                {confirmation.alreadyRegistered ? confirmation.message : "You're on the list!"}
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#4b5d51]">{confirmation.message}</p>
              <Link href="/events" className="mt-5 inline-flex min-h-12 items-center justify-center rounded-full border border-[#173526] px-5 text-sm font-bold text-[#173526]">
                See all 2027 events
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4" noValidate>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8a6a42]">Free signup</p>
                <h2 className="mt-2 font-heading text-2xl font-bold text-[#173526]">{event.signupLabel}</h2>
              </div>
              <div>
                <label htmlFor="event-name" className="mb-2 block text-sm font-semibold">Full name</label>
                <Input id="event-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={120} className="h-12" />
                {fieldErrors.name ? <p role="alert" className="mt-1 text-sm text-red-700">{fieldErrors.name}</p> : null}
              </div>
              <div>
                <label htmlFor="event-email" className="mb-2 block text-sm font-semibold">Email address</label>
                <Input id="event-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required maxLength={254} className="h-12" />
                {fieldErrors.email ? <p role="alert" className="mt-1 text-sm text-red-700">{fieldErrors.email}</p> : null}
              </div>
              <div>
                <label htmlFor="event-phone" className="mb-2 block text-sm font-semibold">Phone number</label>
                <Input id="event-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" inputMode="tel" required maxLength={30} className="h-12" />
                {fieldErrors.phone ? <p role="alert" className="mt-1 text-sm text-red-700">{fieldErrors.phone}</p> : null}
              </div>
              <EventSignupFields
                idPrefix="event"
                values={intake}
                errors={fieldErrors}
                onChange={(patch) => setIntake((current) => ({ ...current, ...patch }))}
              />
              <div className="hidden" aria-hidden="true">
                <label htmlFor="event-website">Website</label>
                <Input id="event-website" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" />
              </div>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-6 text-[#3d4f43]">
                <input type="checkbox" checked={eventUpdatesConsent} onChange={(e) => setEventUpdatesConsent(e.target.checked)} required className="mt-0.5 h-6 w-6 shrink-0 accent-[#173526]" />
                <span>Email me updates for this event, including reminders and check-in details.</span>
              </label>
              {fieldErrors.consent ? <p role="alert" className="text-sm text-red-700">{fieldErrors.consent}</p> : null}
              <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-6 text-[#3d4f43]">
                <input type="checkbox" checked={marketingConsent} onChange={(e) => setMarketingConsent(e.target.checked)} className="mt-0.5 h-6 w-6 shrink-0 accent-[#173526]" />
                <span>Also send me Soil Seed &amp; Water garden tips and future event news. Optional.</span>
              </label>
              {error ? <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
              <Button type="submit" disabled={submitting} className="h-12 w-full bg-[#173526] text-base font-extrabold hover:bg-[#214833]">
                {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : event.signupLabel}
              </Button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
