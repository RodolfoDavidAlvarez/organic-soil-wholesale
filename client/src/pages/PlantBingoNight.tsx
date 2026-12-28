import { FormEvent, useEffect, useMemo, useState, type ReactNode } from "react";
import { Helmet } from "react-helmet-async";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  Leaf,
  Loader2,
  MapPin,
  Share2,
  Ticket,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CUSTOMER_SUPPORT_PHONE_DIAL,
  CUSTOMER_SUPPORT_PHONE_DISPLAY,
  CUSTOMER_SUPPORT_PHONE_TEL,
} from "@/config/contact";
import { usePhoneNumberLock } from "@/hooks/usePhoneNumberLock";
import { trackEcommerceEvent, trackEvent } from "@/lib/analytics";
import { capturePageAttribution } from "@/lib/pageAttribution";

const CANONICAL = "https://www.organicsoilwholesale.com/plant-bingo";
const OG_IMAGE = "https://www.organicsoilwholesale.com/images/plant-bingo-og.jpg";
const MAPS_URL =
  "https://www.google.com/maps/dir/?api=1&destination=4750+N+Central+Ave%2C+Suite+100%2C+Phoenix%2C+AZ";
const ADDRESS = "4750 N Central Ave, Suite 100, Phoenix, AZ";
const GOOGLE_CALENDAR_URL =
  "https://calendar.google.com/calendar/render?action=TEMPLATE" +
  "&text=Plant%20Bingo%20Night%20%E2%80%94%20Nurturing%20Nature%20Grand%20Opening" +
  "&dates=20270124T000000Z%2F20270124T030000Z" +
  "&details=Free%20entry%20with%20RSVP.%20First%203%20bingo%20sheets%20are%20complimentary.%20https%3A%2F%2Fwww.organicsoilwholesale.com%2Fplant-bingo" +
  "&location=Nurturing%20Nature%2C%204750%20N%20Central%20Ave%2C%20Suite%20100%2C%20Phoenix%2C%20AZ";

const SOCIALS = [
  { label: "Soil Seed & Water on Instagram", href: "https://www.instagram.com/soilseedandwater/" },
  { label: "Soil Seed & Water on Facebook", href: "https://www.facebook.com/soilseedandwater" },
  { label: "Soil Seed & Water on TikTok", href: "https://www.tiktok.com/@soilseedandwaterusa" },
  { label: "Soil Seed & Water on YouTube", href: "https://www.youtube.com/@soilseedwater" },
  { label: "Nurturing Nature by Nessa", href: "https://www.nurturingnaturebynessa.com/" },
  { label: "Nurturing Nature on Instagram", href: "https://www.instagram.com/nurturingnature_bynessa/" },
] as const;

const RUN_OF_SHOW = [
  { time: "5:00 PM", title: "Doors Open & Check-In", detail: "Grab your 3 complimentary bingo sheets, stickers, snacks, and browse the storefront." },
  { time: "5:15 PM", title: "Welcome & Grand Opening Remarks", detail: "Vanessa from Nurturing Nature and Rodolfo Alvarez from Soil Seed & Water." },
  { time: "5:30–7:45 PM", title: "11 Rounds of Plant Bingo", detail: "Each round has its own prize: plants, Sabrina Kills Bugs, and Mikey's Worm Poop — high-quality vermicompost." },
  { time: "7:45–8:00 PM", title: "Closing & Garden Class Sign-Ups", detail: "Final shopping and Garden Class #1: Spring Soil sign-ups." },
] as const;

const UPCOMING_EVENTS: Array<{
  id: string;
  kicker: string;
  title: string;
  when: string;
  detail: string;
  highlight?: boolean;
  tentative?: boolean;
}> = [
  {
    id: "spring-soil",
    kicker: "Garden Class #1",
    title: "Spring Soil Garden Class",
    when: "Saturday, February 6, 2027",
    detail: "With Elise from 10th Garden Girls.",
    highlight: true,
  },
  {
    id: "class-2",
    kicker: "Garden Class",
    title: "Garden Class #2",
    when: "Saturday, April 24, 2027",
    detail: "A Saturday garden class on the Soil Seed & Water 2027 calendar.",
    highlight: true,
  },
  {
    id: "fall-planting",
    kicker: "Garden Class",
    title: "Fall Planting Garden Class",
    when: "Saturday, September 18, 2027",
    detail: "Date is tentative and will be confirmed closer to fall.",
    tentative: true,
  },
  {
    id: "garden-live",
    kicker: "Monthly series",
    title: "Garden Live",
    when: "2nd Tuesday of each month, 6:30 PM",
    detail: "Jan 12, Feb 9, Mar 9, Apr 13, May 11, and Jun 8, 2027.",
  },
];

type Confirmation = {
  alreadyRegistered: boolean;
  classInterest?: boolean;
  message: string;
  name: string;
};

type FieldErrors = {
  name?: string;
  email?: string;
  phone?: string;
  consent?: string;
};

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

function fireMetaLead() {
  try {
    if (typeof window.fbq === "function") {
      window.fbq("track", "Lead", { content_name: "Plant Bingo Night RSVP" });
      window.fbq("track", "CompleteRegistration", {
        content_name: "Plant Bingo Night",
        status: "confirmed",
      });
    }
  } catch {
    // Pixel must never block the confirmation path.
  }
}

function downloadIcs() {
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Soil Seed & Water//Plant Bingo Night//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    "UID:plant-bingo-2027-01-23@organicsoilwholesale.com",
    "DTSTAMP:20261228T000000Z",
    "DTSTART:20270124T000000Z",
    "DTEND:20270124T030000Z",
    "SUMMARY:Plant Bingo Night — Nurturing Nature Grand Opening",
    `LOCATION:${ADDRESS}`,
    "DESCRIPTION:Free entry with RSVP. First 3 bingo sheets are complimentary. https://www.organicsoilwholesale.com/plant-bingo",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "plant-bingo-night-2027-01-23.ics";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function shareEvent() {
  const payload = {
    title: "Plant Bingo Night",
    text: "Join Plant Bingo Night on Saturday, January 23, 2027 at the Nurturing Nature storefront in Phoenix. Free RSVP.",
    url: CANONICAL,
  };
  if (navigator.share) {
    await navigator.share(payload);
    return;
  }
  await navigator.clipboard.writeText(CANONICAL);
}

const EVENT_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Event",
  name: "Plant Bingo Night — Nurturing Nature Storefront Grand Opening",
  description:
    "Free Plant Bingo Night celebrating the Nurturing Nature storefront grand opening with Soil Seed & Water. 11 rounds, plant prizes, and Garden Class sign-ups.",
  startDate: "2027-01-23T17:00:00-07:00",
  endDate: "2027-01-23T20:00:00-07:00",
  eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  eventStatus: "https://schema.org/EventScheduled",
  image: [OG_IMAGE],
  url: CANONICAL,
  isAccessibleForFree: true,
  offers: {
    "@type": "Offer",
    price: 0,
    priceCurrency: "USD",
    availability: "https://schema.org/InStock",
    url: CANONICAL,
    validFrom: "2026-12-28",
  },
  location: {
    "@type": "Place",
    name: "Nurturing Nature storefront",
    address: {
      "@type": "PostalAddress",
      streetAddress: "4750 N Central Ave, Suite 100",
      addressLocality: "Phoenix",
      addressRegion: "AZ",
      addressCountry: "US",
    },
  },
  organizer: [
    { "@type": "Organization", name: "Soil Seed & Water", url: "https://www.organicsoilwholesale.com" },
    { "@type": "Organization", name: "Nurturing Nature", url: "https://www.nurturingnaturebynessa.com/" },
  ],
};

export default function PlantBingoNight() {
  usePhoneNumberLock({ selector: "[data-phone-number]" });
  const attribution = useMemo(() => {
    const captured = capturePageAttribution(CANONICAL);
    if (typeof window === "undefined") return captured;
    const params = new URLSearchParams(window.location.search);
    return {
      ...captured,
      utm_source: params.get("utm_source") || captured.utm_source,
      utm_medium: params.get("utm_medium") || captured.utm_medium,
      utm_campaign: params.get("utm_campaign") || captured.utm_campaign,
      utm_content: params.get("utm_content") || captured.utm_content,
      utm_term: params.get("utm_term") || captured.utm_term,
    };
  }, []);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [eventUpdatesConsent, setEventUpdatesConsent] = useState(false);
  const [gardenClassInterest, setGardenClassInterest] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [interestName, setInterestName] = useState("");
  const [interestEmail, setInterestEmail] = useState("");
  const [interestPhone, setInterestPhone] = useState("");
  const [interestConsent, setInterestConsent] = useState(false);
  const [interestBusy, setInterestBusy] = useState(false);
  const [interestMessage, setInterestMessage] = useState("");
  const [shareNote, setShareNote] = useState("");

  useEffect(() => {
    trackEvent("Plant Bingo Page Viewed", { source: attribution.utm_source || "direct" });
  }, [attribution.utm_source]);

  useEffect(() => {
    if (!confirmation) return;
    document.getElementById("rsvp")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [confirmation]);

  function validateRsvpFields() {
    const next: FieldErrors = {};
    if (name.trim().length < 2) next.name = "Please enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Please enter a valid email address.";
    if (phone.replace(/\D/g, "").length < 10) next.phone = "Please enter a valid phone number.";
    if (!eventUpdatesConsent) next.consent = "Please confirm that we may email you about Plant Bingo Night.";
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submitRsvp(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!validateRsvpFields()) return;
    setSubmitting(true);
    try {
      const response = await fetch("/api/plant-bingo-rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          eventUpdatesConsent,
          gardenClassInterest,
          marketingConsent,
          website,
          source: "plant-bingo-rsvp",
          utm_source: attribution.utm_source,
          utm_medium: attribution.utm_medium,
          utm_campaign: attribution.utm_campaign,
          utm_content: attribution.utm_content,
          utm_term: attribution.utm_term,
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "We could not save your RSVP.");
      setConfirmation({
        alreadyRegistered: Boolean(body.alreadyRegistered),
        classInterest: gardenClassInterest || Boolean(body.gardenClassInterest),
        message: body.message || "You're on the list!",
        name,
      });
      trackEvent("Plant Bingo RSVP", {
        alreadyRegistered: Boolean(body.alreadyRegistered),
        gardenClassInterest,
        utm_source: attribution.utm_source,
        utm_campaign: attribution.utm_campaign,
      });
      trackEcommerceEvent("generate_lead", { lead_type: "plant_bingo_rsvp", source: "plant-bingo" });
      fireMetaLead();
    } catch (submitError: unknown) {
      setError(submitError instanceof Error ? submitError.message : "Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function submitInterest(event: FormEvent) {
    event.preventDefault();
    setInterestBusy(true);
    setInterestMessage("");
    try {
      const response = await fetch("/api/plant-bingo-rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "class-interest",
          name: interestName,
          email: interestEmail,
          phone: interestPhone,
          eventUpdatesConsent: interestConsent,
          gardenClassInterest: true,
          website,
          source: "plant-bingo-class-interest",
          utm_source: attribution.utm_source,
          utm_medium: attribution.utm_medium,
          utm_campaign: attribution.utm_campaign,
          utm_content: attribution.utm_content,
          utm_term: attribution.utm_term,
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "We could not save your class interest.");
      setInterestMessage(body.message || "You're on the Garden Class interest list.");
      setGardenClassInterest(true);
      trackEvent("Plant Bingo Class Interest", { utm_source: attribution.utm_source });
    } catch (interestError: unknown) {
      setInterestMessage(interestError instanceof Error ? interestError.message : "Please try again.");
    } finally {
      setInterestBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f3efe4] text-[#1b3326]">
      <Helmet>
        <title>Plant Bingo Night | Free RSVP · Phoenix · Jan 23, 2027</title>
        <meta
          name="description"
          content="RSVP free for Plant Bingo Night on Saturday, January 23, 2027, 5–8 PM at Nurturing Nature, 4750 N Central Ave, Suite 100, Phoenix. First 3 bingo sheets complimentary."
        />
        <link rel="canonical" href={CANONICAL} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={CANONICAL} />
        <meta property="og:title" content="Plant Bingo Night · Free RSVP · Phoenix" />
        <meta
          property="og:description"
          content="Saturday, January 23, 2027 · 5–8 PM · Nurturing Nature storefront grand opening with Soil Seed & Water. Free entry with RSVP."
        />
        <meta property="og:image" content={OG_IMAGE} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Plant Bingo Night free RSVP for Saturday, January 23, 2027 in Phoenix" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Plant Bingo Night · Free RSVP · Phoenix" />
        <meta
          name="twitter:description"
          content="Saturday, January 23, 2027 · 5–8 PM · 4750 N Central Ave, Suite 100, Phoenix. Free entry with RSVP."
        />
        <meta name="twitter:image" content={OG_IMAGE} />
        <script type="application/ld+json">{JSON.stringify(EVENT_SCHEMA)}</script>
      </Helmet>

      <header className="border-b border-[#d9c79a]/40 bg-[#173526] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <a href="/" className="flex min-h-11 items-center gap-2">
            <img src="/email-assets/ssw-logo-white.png" alt="Soil Seed & Water" className="h-10 w-auto" />
          </a>
          <a
            href="#rsvp"
            className="inline-flex min-h-11 items-center rounded-full bg-[#e4c37a] px-4 text-sm font-bold text-[#173526]"
          >
            RSVP free
          </a>
        </div>
      </header>

      <section className="bg-[#173526] px-4 pb-10 pt-8 text-white sm:pb-14 sm:pt-12">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#e4c37a]">
              Soil Seed &amp; Water × Nurturing Nature
            </p>
            <h1 className="mt-3 font-heading text-[2.35rem] font-extrabold leading-[0.95] tracking-[-0.03em] sm:text-6xl">
              Plant Bingo Night
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-white/85 sm:text-lg">
              Celebrate the Nurturing Nature storefront grand opening with 11 rounds of Plant Bingo, community, and garden prizes.
            </p>
            <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
              <HeroFact icon={<CalendarDays className="h-5 w-5" />} label="Saturday" value="January 23, 2027" />
              <HeroFact icon={<Clock3 className="h-5 w-5" />} label="Phoenix time" value="5:00–8:00 PM" />
              <HeroFact icon={<Ticket className="h-5 w-5" />} label="Entry" value="Free with RSVP" />
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a
                href="#rsvp"
                className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#e4c37a] px-6 text-base font-extrabold text-[#173526]"
              >
                Reserve my free seat
              </a>
              <a
                href={MAPS_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/30 px-6 text-base font-bold text-white"
              >
                Get directions
              </a>
            </div>
          </div>
          <div className="overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/5 shadow-2xl">
            <img
              src="/images/community/garden-class-1200.webp"
              alt="Gardeners gathered for a Soil Seed and Water community class"
              width={1200}
              height={675}
              className="h-40 w-full object-cover sm:h-72"
            />
            <div className="space-y-2 p-5">
              <p className="flex items-start gap-2 text-sm leading-6 text-white/90">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#e4c37a]" />
                <span>
                  <strong>Nurturing Nature storefront</strong>
                  <br />
                  {ADDRESS}
                </span>
              </p>
              <p className="text-sm leading-6 text-white/75">
                First 3 bingo sheets free · $3 each additional sheet · daubers $3 · stickers complimentary
              </p>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start lg:py-12">
        <section id="rsvp" className="scroll-mt-4 pb-4 lg:order-2 lg:sticky lg:top-6 lg:pb-0">
          <div className="rounded-[1.5rem] border border-[#d7c28a] bg-white p-5 shadow-xl sm:p-7">
            {confirmation ? (
              <div>
                <CheckCircle2 className="h-12 w-12 text-[#2f6b45]" />
                <h2 className="mt-3 font-heading text-2xl font-bold text-[#173526]">
                  {confirmation.alreadyRegistered ? confirmation.message : "You're on the list!"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#4b5d51]">
                  {`Thanks${confirmation.name ? `, ${confirmation.name}` : ""}. Free entry is reserved for Saturday, January 23, 2027, 5:00–8:00 PM.`}
                </p>
                {confirmation.classInterest ? (
                  <p className="mt-2 text-sm font-semibold text-[#2f6b45]">
                    You are also on the list for Garden Class #1 updates.
                  </p>
                ) : null}
                <dl className="mt-4 space-y-2 rounded-2xl bg-[#f7f1e3] p-4 text-sm leading-6">
                  <div><dt className="font-bold">When</dt><dd>Saturday, January 23, 2027 · 5:00–8:00 PM Phoenix time</dd></div>
                  <div><dt className="font-bold">Where</dt><dd>Nurturing Nature, {ADDRESS}</dd></div>
                  <div><dt className="font-bold">Bring</dt><dd>This confirmation. First 3 bingo sheets are waiting at check-in.</dd></div>
                </dl>
                <div className="mt-4 grid gap-2">
                  <a href={GOOGLE_CALENDAR_URL} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center justify-center rounded-md bg-[#173526] px-4 text-sm font-bold text-white">
                    Add to Google Calendar
                  </a>
                  <button type="button" onClick={downloadIcs} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-[#173526] px-4 text-sm font-bold text-[#173526]">
                    <Download className="h-4 w-4" /> Download .ics calendar file
                  </button>
                  <a href={MAPS_URL} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center justify-center rounded-md border border-[#d7c28a] px-4 text-sm font-bold text-[#173526]">
                    Get directions
                  </a>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await shareEvent();
                        setShareNote("Link ready to share.");
                      } catch {
                        setShareNote("Copy this link: https://www.organicsoilwholesale.com/plant-bingo");
                      }
                    }}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-[#d7c28a] px-4 text-sm font-bold text-[#173526]"
                  >
                    <Share2 className="h-4 w-4" /> Share Plant Bingo Night
                  </button>
                  {shareNote ? <p className="text-center text-xs text-[#4b5d51]">{shareNote}</p> : null}
                </div>
              </div>
            ) : (
              <form onSubmit={submitRsvp} className="space-y-4" noValidate>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8a6a42]">
                    Free RSVP
                  </p>
                  <h2 className="mt-2 font-heading text-2xl font-bold text-[#173526]">
                    Reserve your Plant Bingo seat
                  </h2>
                  <p className="mt-2 text-sm font-semibold text-[#2f6b45]">Free entry · Saturday, January 23, 2027</p>
                </div>
                <div>
                  <label htmlFor="bingo-name" className="mb-2 block text-sm font-semibold">Full name</label>
                  <Input id="bingo-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={120} className="h-12" aria-invalid={Boolean(fieldErrors.name)} />
                  {fieldErrors.name ? <p role="alert" className="mt-1 text-sm text-red-700">{fieldErrors.name}</p> : null}
                </div>
                <div>
                  <label htmlFor="bingo-email" className="mb-2 block text-sm font-semibold">Email address</label>
                  <Input id="bingo-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required maxLength={254} className="h-12" aria-invalid={Boolean(fieldErrors.email)} />
                  {fieldErrors.email ? <p role="alert" className="mt-1 text-sm text-red-700">{fieldErrors.email}</p> : null}
                </div>
                <div>
                  <label htmlFor="bingo-phone" className="mb-2 block text-sm font-semibold">Phone number</label>
                  <Input id="bingo-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" inputMode="tel" required maxLength={30} className="h-12" aria-invalid={Boolean(fieldErrors.phone)} />
                  {fieldErrors.phone ? <p role="alert" className="mt-1 text-sm text-red-700">{fieldErrors.phone}</p> : null}
                </div>
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="bingo-website">Website</label>
                  <Input id="bingo-website" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" />
                </div>
                <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-6 text-[#3d4f43]">
                  <input type="checkbox" checked={eventUpdatesConsent} onChange={(e) => setEventUpdatesConsent(e.target.checked)} required className="mt-0.5 h-6 w-6 shrink-0 accent-[#173526]" />
                  <span>Email me Plant Bingo Night updates, including check-in details.</span>
                </label>
                {fieldErrors.consent ? <p role="alert" className="text-sm text-red-700">{fieldErrors.consent}</p> : null}
                <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl bg-[#f7f1e3] p-3 text-sm leading-6 text-[#3d4f43]">
                  <input type="checkbox" checked={gardenClassInterest} onChange={(e) => setGardenClassInterest(e.target.checked)} className="mt-0.5 h-6 w-6 shrink-0 accent-[#173526]" />
                  <span>Notify me about Garden Class #1: Spring Soil on Saturday, February 6, 2027, with Elise from 10th Garden Girls.</span>
                </label>
                <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-6 text-[#3d4f43]">
                  <input type="checkbox" checked={marketingConsent} onChange={(e) => setMarketingConsent(e.target.checked)} className="mt-0.5 h-6 w-6 shrink-0 accent-[#173526]" />
                  <span>Also send me Soil Seed &amp; Water garden tips and future event news. Optional.</span>
                </label>
                {error ? <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
                <Button type="submit" disabled={submitting} className="h-12 w-full bg-[#173526] text-base font-extrabold hover:bg-[#214833]">
                  {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving your RSVP…</> : "Reserve my free seat"}
                </Button>
                <p className="text-center text-xs leading-5 text-[#6a776e]">One RSVP per email. Free entry with RSVP.</p>
              </form>
            )}
          </div>
        </section>

        <div className="space-y-6 lg:order-1">
          <section className="rounded-[1.5rem] border border-[#ddd3bc] bg-white p-5 shadow-sm sm:p-7">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8a6a42]">The night</p>
            <h2 className="mt-2 font-heading text-2xl font-bold text-[#173526]">How Plant Bingo works</h2>
            <ul className="mt-4 grid gap-3 text-sm leading-6 text-[#3d4f43]">
              <li>Free entry with RSVP.</li>
              <li>First 3 bingo sheets are complimentary, then $3 per additional sheet.</li>
              <li>Bingo daubers are $3. Stickers are complimentary.</li>
              <li>11 rounds with a prize each round: 9 plants, 1 Sabrina Kills Bugs, and 1 bag of Mikey&apos;s Worm Poop — high-quality vermicompost.</li>
            </ul>
          </section>

          <section className="rounded-[1.5rem] border border-[#ddd3bc] bg-white p-5 shadow-sm sm:p-7">
            <h2 className="font-heading text-2xl font-bold text-[#173526]">Run of show</h2>
            <ol className="mt-5 space-y-4">
              {RUN_OF_SHOW.map((item) => (
                <li key={item.time} className="grid grid-cols-[6.5rem_1fr] gap-3 sm:grid-cols-[8rem_1fr]">
                  <p className="text-sm font-extrabold text-[#8a6a42]">{item.time}</p>
                  <div>
                    <p className="font-bold text-[#173526]">{item.title}</p>
                    <p className="mt-1 text-sm leading-6 text-[#4b5d51]">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-[1.5rem] border border-[#ddd3bc] bg-white p-5 shadow-sm sm:p-7">
            <h2 className="font-heading text-2xl font-bold text-[#173526]">Follow along</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {SOCIALS.map((social) => (
                <a
                  key={social.href}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center rounded-full border border-[#d9c79a] bg-[#f7f1e3] px-4 text-sm font-semibold text-[#173526]"
                >
                  {social.label}
                </a>
              ))}
            </div>
            <p className="mt-4 text-sm leading-6 text-[#4b5d51]">
              Questions? Call{" "}
              <a
                href={CUSTOMER_SUPPORT_PHONE_TEL}
                aria-label={`Call ${CUSTOMER_SUPPORT_PHONE_DISPLAY}`}
                data-official-support-phone="true"
                data-phone-number={CUSTOMER_SUPPORT_PHONE_DIAL}
                data-callrail-ignore="true"
                className="inline-flex min-h-11 items-center font-bold text-[#173526] underline"
              >
                <span data-official-support-phone-text="true">{CUSTOMER_SUPPORT_PHONE_DISPLAY}</span>
              </a>
              .
            </p>
          </section>
        </div>
      </main>

      <section id="events" className="mx-auto max-w-6xl px-4 pb-10">
        <div className="rounded-[1.5rem] border border-[#d7c28a] bg-[#fffaf0] p-5 shadow-sm sm:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8a6a42]">Upcoming 2027 SSW events</p>
          <h2 className="mt-2 font-heading text-2xl font-bold text-[#173526] sm:text-3xl">Garden classes after Bingo Night</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#4b5d51]">
            Start with Spring Soil on February 6, then keep growing with the rest of the 2027 calendar.
          </p>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {UPCOMING_EVENTS.map((item) => (
              <article
                key={item.id}
                className={`rounded-2xl border p-4 ${item.highlight ? "border-[#173526]/15 bg-white" : "border-[#eadcb8] bg-[#fffdf8]"}`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8a6a42]">{item.kicker}</p>
                  {item.tentative ? (
                    <span className="rounded-full bg-[#f3e2b8] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#7a5a28]">
                      Tentative
                    </span>
                  ) : null}
                </div>
                <h3 className="mt-1 font-heading text-xl font-bold text-[#173526]">{item.title}</h3>
                <p className="mt-1 text-sm font-semibold text-[#2d4636]">{item.when}</p>
                <p className="mt-1 text-sm leading-6 text-[#4b5d51]">{item.detail}</p>
              </article>
            ))}
          </div>

          <form onSubmit={submitInterest} className="mt-5 space-y-3 rounded-2xl border border-[#eadcb8] bg-white p-4 md:max-w-xl">
            <div>
              <h3 className="font-bold text-[#173526]">Notify me about garden classes</h3>
              <p className="mt-1 text-sm leading-6 text-[#4b5d51]">
                Leave your info if you want class dates without reserving a Bingo seat.
              </p>
            </div>
            <Input value={interestName} onChange={(e) => setInterestName(e.target.value)} placeholder="Full name" aria-label="Full name" autoComplete="name" required minLength={2} className="h-12" />
            <Input value={interestEmail} onChange={(e) => setInterestEmail(e.target.value)} placeholder="Email" aria-label="Email" type="email" autoComplete="email" required className="h-12" />
            <Input value={interestPhone} onChange={(e) => setInterestPhone(e.target.value)} placeholder="Phone" aria-label="Phone" type="tel" autoComplete="tel" required className="h-12" />
            <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-6 text-[#3d4f43]">
              <input type="checkbox" checked={interestConsent} onChange={(e) => setInterestConsent(e.target.checked)} required className="mt-0.5 h-6 w-6 shrink-0 accent-[#173526]" />
              <span>Email me about Garden Class #1 and later 2027 Soil Seed &amp; Water classes.</span>
            </label>
            <Button type="submit" disabled={interestBusy} className="h-12 w-full bg-[#173526] text-base font-bold hover:bg-[#214833]">
              {interestBusy ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : "Notify me"}
            </Button>
            {interestMessage ? <p className="text-sm font-semibold text-[#173526]">{interestMessage}</p> : null}
          </form>
        </div>
      </section>

      <footer className="border-t border-[#ddd3bc] bg-[#173526] px-4 py-8 text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-sm"><Leaf className="h-4 w-4 text-[#e4c37a]" /> Soil Seed &amp; Water × Nurturing Nature</p>
          <a href="/" className="text-sm font-semibold text-[#e4c37a] underline">organicsoilwholesale.com</a>
        </div>
      </footer>

      {confirmation ? null : (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#d7c28a] bg-[#fffaf0]/95 p-3 backdrop-blur lg:hidden">
          <a href="#rsvp" className="flex min-h-12 items-center justify-center rounded-full bg-[#173526] text-sm font-extrabold text-white">
            RSVP free
          </a>
        </div>
      )}
      <div className={`lg:hidden ${confirmation ? "h-6" : "h-24"}`} />
    </div>
  );
}

function HeroFact({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-2 sm:p-3">
      <div className="text-[#e4c37a]">{icon}</div>
      <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.12em] text-white/60 sm:text-[11px]">{label}</p>
      <p className="mt-1 text-xs font-bold leading-4 sm:text-sm">{value}</p>
    </div>
  );
}
