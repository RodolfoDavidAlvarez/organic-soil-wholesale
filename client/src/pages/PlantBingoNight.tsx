import { FormEvent, useEffect, useMemo, useState, type ReactNode } from "react";
import { Helmet } from "react-helmet-async";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Download,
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
import {
  DEFAULT_PLANT_BINGO_RSVP_KEYS,
  PLANT_BINGO_PAGE_EVENT_KEYS,
  PLANT_BINGO_PRIZE_PLANTS,
  PLANT_BINGO_SESSIONS,
  listSswEvents,
} from "@shared/sswEventCatalog.js";
import { EventSignupFields, type EventIntakeValues } from "@/components/events/EventSignupFields";

const CANONICAL = "https://www.organicsoilwholesale.com/plant-bingo";
const OG_IMAGE = "https://www.organicsoilwholesale.com/images/plant-bingo-og.jpg";
const MAPS_URL =
  "https://www.google.com/maps/dir/?api=1&destination=4750+N+Central+Ave%2C+Suite+100%2C+Phoenix%2C+AZ";
const ADDRESS = "4750 N Central Ave, Suite 100, Phoenix, AZ";
const FLYER_IG_WEBP = "/images/plant-bingo-flyer-ig.webp";
const FLYER_IG_PNG = "/images/plant-bingo-flyer-ig.png";
const FLYER_PRINT_WEBP = "/images/plant-bingo-flyer-print.webp";
const FLYER_PRINT_PNG = "/images/plant-bingo-flyer-print.png";
const FLYER_FB_WEBP = "/images/plant-bingo-flyer-fb.webp";
const FLYER_FB_PNG = "/images/plant-bingo-flyer-fb.png";
const QR_PNG = "/assets/plant-bingo-qr.png";
const SESSION_CALENDAR = {
  "session-1": {
    googleDates: "20270123T210000Z%2F20270124T000000Z",
    icsStart: "20270123T210000Z",
    icsEnd: "20270124T000000Z",
    label: "Session 1 · 2:00 PM – 5:00 PM",
  },
  "session-2": {
    googleDates: "20270124T000000Z%2F20270124T030000Z",
    icsStart: "20270124T000000Z",
    icsEnd: "20270124T030000Z",
    label: "Session 2 · 5:00 PM – 8:00 PM",
  },
} as const;

const SOCIALS = [
  { label: "Soil Seed & Water on Instagram", href: "https://www.instagram.com/soilseedandwater/" },
  { label: "Soil Seed & Water on Facebook", href: "https://www.facebook.com/soilseedandwater" },
  { label: "Soil Seed & Water on TikTok", href: "https://www.tiktok.com/@soilseedandwaterusa" },
  { label: "Soil Seed & Water on YouTube", href: "https://www.youtube.com/@soilseedwater" },
  { label: "Nurturing Nature by Nessa", href: "https://www.nurturingnaturebynessa.com/" },
  { label: "Nurturing Nature on Instagram", href: "https://www.instagram.com/nurturingnature_bynessa/" },
] as const;

const FOLLOW_FOR_UPDATES = [
  { label: "Instagram", href: "https://www.instagram.com/soilseedandwater/", network: "instagram" },
  { label: "Facebook", href: "https://www.facebook.com/soilseedandwater", network: "facebook" },
] as const;

const RUN_OF_SHOW = [
  { time: "Doors", title: "Doors Open & Check-In", detail: "Grab your 3 complimentary bingo cards, stickers, snacks, and browse the storefront. Session 1 starts at 2:00 PM. Session 2 starts at 5:00 PM." },
  { time: "+15 min", title: "Welcome Remarks", detail: "Vanessa from Nurturing Nature and Rodolfo Alvarez from Soil Seed & Water." },
  { time: "11 rounds", title: "Plant Bingo", detail: "Each round has its own prize: lush plants in a semi-hydroponic setup, Sabrina Kills Bugs, and Mikey's Worm Poop — high-quality vermicompost." },
  { time: "Close", title: "Closing & Garden Class Sign-Ups", detail: "Final shopping and Garden Class #1: Soil Health & Spring Prep sign-ups. Session 1 ends at 5:00 PM. Session 2 ends at 8:00 PM." },
] as const;

const PLANT_BINGO_FAQS = [
  {
    question: "Can I win more than one plant?",
    answer: "Yes! There's no limit to how many rounds you can play.",
  },
  {
    question: "Are kids allowed?",
    answer: "This is an adults-only event, as we may have alcohol vendors on site.",
  },
  {
    question: "Can I bring a friend?",
    answer: "Yes! Capacity is limited, so share this signup link with them so they can reserve their spot too.",
    shareSignupLink: true,
  },
] as const;

const PAGE_EVENTS = listSswEvents(PLANT_BINGO_PAGE_EVENT_KEYS);
const MAIN_PRIZE_PLANT = PLANT_BINGO_PRIZE_PLANTS.find((plant) => plant.id === "variegated-monstera")!;
const SHOWCASE_PRIZE_PLANTS = PLANT_BINGO_PRIZE_PLANTS.filter(
  (plant) => plant.id !== "variegated-monstera" && plant.verifiedPhoto,
);

type SelectedEvent = {
  key: string;
  name: string;
  whenLabel: string;
  tentative?: boolean;
};

type Confirmation = {
  alreadyRegistered: boolean;
  message: string;
  name: string;
  sessionKey: string;
  selectedEvents: SelectedEvent[];
};

type SessionStatus = {
  key: string;
  name: string;
  label: string;
  remaining: number;
  full: boolean;
};

type FieldErrors = {
  name?: string;
  email?: string;
  phone?: string;
  consent?: string;
  events?: string;
  session?: string;
  customerType?: string;
  zipCode?: string;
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

function calendarForSession(sessionKey: string) {
  return SESSION_CALENDAR[sessionKey as keyof typeof SESSION_CALENDAR] || SESSION_CALENDAR["session-2"];
}

function googleCalendarUrl(sessionKey: string) {
  const calendar = calendarForSession(sessionKey);
  return (
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    "&text=Plant%20Bingo%20Night%20%E2%80%94%20Nurturing%20Nature" +
    `&dates=${calendar.googleDates}` +
    "&details=Free%20entry%20with%20RSVP.%20First%203%20bingo%20cards%20are%20complimentary.%20https%3A%2F%2Fwww.organicsoilwholesale.com%2Fplant-bingo" +
    "&location=Nurturing%20Nature%2C%204750%20N%20Central%20Ave%2C%20Suite%20100%2C%20Phoenix%2C%20AZ"
  );
}

function downloadIcs(sessionKey: string) {
  const calendar = calendarForSession(sessionKey);
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Soil Seed & Water//Plant Bingo Night//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:plant-bingo-2027-01-23-${sessionKey || "session-2"}@organicsoilwholesale.com`,
    "DTSTAMP:20261228T000000Z",
    `DTSTART:${calendar.icsStart}`,
    `DTEND:${calendar.icsEnd}`,
    `SUMMARY:Plant Bingo Night — ${calendar.label}`,
    `LOCATION:${ADDRESS}`,
    "DESCRIPTION:Free entry with RSVP. First 3 bingo cards are complimentary. https://www.organicsoilwholesale.com/plant-bingo",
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

async function copyText(value: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const field = document.createElement("textarea");
  field.value = value;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.left = "-9999px";
  document.body.appendChild(field);
  field.select();
  document.execCommand("copy");
  field.remove();
}

function sessionSpotsLabel(session: SessionStatus) {
  if (session.full) return "This session is full.";
  const capacity = PLANT_BINGO_SESSIONS.find((item) => item.key === session.key)?.capacity;
  if (typeof capacity === "number" && session.remaining >= capacity) {
    return "Capacity is limited";
  }
  return `${session.remaining} spots remaining`;
}

const EVENT_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Event",
  name: "Plant Bingo Night — Nurturing Nature Storefront",
  description:
    "Free Plant Bingo Night by Soil Seed & Water at the Nurturing Nature storefront. 11 rounds, semi-hydroponic plant prizes, and Garden Class sign-ups.",
  startDate: "2027-01-23T14:00:00-07:00",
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
  subEvent: [
    {
      "@type": "Event",
      name: "Plant Bingo Night · Session 1",
      startDate: "2027-01-23T14:00:00-07:00",
      endDate: "2027-01-23T17:00:00-07:00",
    },
    {
      "@type": "Event",
      name: "Plant Bingo Night · Session 2",
      startDate: "2027-01-23T17:00:00-07:00",
      endDate: "2027-01-23T20:00:00-07:00",
    },
  ],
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
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [sessionKey, setSessionKey] = useState("");
  const [sessions, setSessions] = useState<SessionStatus[]>(
    PLANT_BINGO_SESSIONS.map((session) => ({ ...session, remaining: session.capacity, full: false })),
  );
  const [intake, setIntake] = useState<EventIntakeValues>({
    customerType: "",
    zipCode: "",
    heardAbout: "",
    gardeningFocus: "",
  });
  const [selectedEventKeys, setSelectedEventKeys] = useState<string[]>([...DEFAULT_PLANT_BINGO_RSVP_KEYS]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [shareNote, setShareNote] = useState("");
  const [signupLinkCopied, setSignupLinkCopied] = useState(false);

  const selectedEvents = PAGE_EVENTS.filter((event) => selectedEventKeys.includes(event.key));

  useEffect(() => {
    trackEvent("Plant Bingo Page Viewed", { source: attribution.utm_source || "direct" });
  }, [attribution.utm_source]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/plant-bingo-rsvp")
      .then((response) => response.json())
      .then((body) => {
        if (cancelled || !Array.isArray(body?.sessions)) return;
        setSessions(body.sessions);
      })
      .catch(() => {
        // Remaining-spot counts are helpful, but RSVP can still proceed.
      });
    return () => {
      cancelled = true;
    };
  }, [confirmation]);

  useEffect(() => {
    if (!confirmation) return;
    document.getElementById("rsvp")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [confirmation]);

  useEffect(() => {
    if (!signupLinkCopied) return;
    const timer = window.setTimeout(() => setSignupLinkCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [signupLinkCopied]);

  async function copySignupLink() {
    try {
      await copyText(CANONICAL);
      setSignupLinkCopied(true);
    } catch {
      setSignupLinkCopied(false);
    }
  }

  function toggleEvent(key: string) {
    setSelectedEventKeys((current) => (
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key]
    ));
    setFieldErrors((current) => ({ ...current, events: undefined }));
  }

  function validateRsvpFields() {
    const next: FieldErrors = {};
    if (name.trim().length < 2) next.name = "Please enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Please enter a valid email address.";
    if (phone.replace(/\D/g, "").length < 10) next.phone = "Please enter a valid phone number.";
    if (!eventUpdatesConsent) next.consent = "Please confirm that we may email you about the events you selected.";
    if (!selectedEventKeys.length) next.events = "Please select at least one event.";
    if (selectedEventKeys.includes("plant-bingo-2027-01-23") && !sessionKey) {
      next.session = "Please choose Session 1 or Session 2.";
    }
    if (!intake.customerType) next.customerType = "Please tell us who you are.";
    if (!/^\d{5}$/.test(intake.zipCode)) next.zipCode = "Please enter a 5-digit ZIP code.";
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
          marketingConsent,
          website,
          selectedEventKeys,
          sessionKey,
          customerType: intake.customerType,
          zipCode: intake.zipCode,
          heardAbout: intake.heardAbout,
          gardeningFocus: intake.gardeningFocus,
          gardenClassInterest: selectedEventKeys.includes("spring-soil-garden-class-2027-02-06"),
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
        message: body.message || "You're on the list!",
        name,
        sessionKey: body.sessionKey || sessionKey,
        selectedEvents: Array.isArray(body.selectedEvents) && body.selectedEvents.length
          ? body.selectedEvents
          : selectedEvents.map((item) => ({
              key: item.key,
              name: item.name,
              whenLabel: item.whenLabel,
              tentative: item.tentative,
            })),
      });
      trackEvent("Plant Bingo RSVP", {
        alreadyRegistered: Boolean(body.alreadyRegistered),
        selectedEventKeys,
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

  return (
    <div className="min-h-screen bg-[#f3efe4] text-[#1b3326]">
      <Helmet>
        <title>Plant Bingo Night | Free RSVP · Phoenix · Jan 23, 2027</title>
        <meta
          name="description"
          content="RSVP free for Plant Bingo Night by Soil Seed & Water on Saturday, January 23, 2027. Choose Session 1 (2–5 PM) or Session 2 (5–8 PM) at Nurturing Nature, 4750 N Central Ave, Suite 100, Phoenix. First 3 bingo cards complimentary."
        />
        <link rel="canonical" href={CANONICAL} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={CANONICAL} />
        <meta property="og:title" content="Plant Bingo Night · Free RSVP · Phoenix" />
        <meta
          property="og:description"
          content="Saturday, January 23, 2027 · Session 1 2–5 PM or Session 2 5–8 PM · Plant Bingo Night by Soil Seed & Water at the Nurturing Nature storefront. Free entry with RSVP."
        />
        <meta property="og:image" content={OG_IMAGE} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Plant Bingo Night free RSVP for Saturday, January 23, 2027 in Phoenix" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Plant Bingo Night · Free RSVP · Phoenix" />
        <meta
          name="twitter:description"
          content="Saturday, January 23, 2027 · two sessions, 2–5 PM and 5–8 PM · 4750 N Central Ave, Suite 100, Phoenix. Free entry with RSVP."
        />
        <meta name="twitter:image" content={OG_IMAGE} />
        <script type="application/ld+json">{JSON.stringify(EVENT_SCHEMA)}</script>
      </Helmet>

      <section id="hero" className="bg-[#173526] px-4 pb-6 pt-4 text-white sm:pb-12 sm:pt-10">
        <div className="mx-auto grid max-w-6xl gap-5 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-10">
          <div className="order-2 lg:order-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#e4c37a]">
              Plant Bingo Night · by Soil Seed &amp; Water
            </p>
            <h1 className="mt-2 font-heading text-[2.15rem] font-extrabold leading-[0.95] tracking-[-0.03em] sm:mt-3 sm:text-6xl">
              Plant Bingo Night
            </h1>
            <p className="mt-3 max-w-xl text-base leading-7 text-white/85 sm:mt-4 sm:text-lg">
              Come enjoy, play Plant Bingo, and learn plants — 11 rounds with a chance to win lush plants in a semi-hydroponic setup.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2 sm:mt-6 sm:gap-3">
              <HeroFact icon={<CalendarDays className="h-5 w-5" />} label="Saturday" value="January 23, 2027" />
              <HeroFact icon={<Clock3 className="h-5 w-5" />} label="Two sessions" value="2–5 PM & 5–8 PM" />
              <HeroFact icon={<Ticket className="h-5 w-5" />} label="Entry" value="Free with RSVP" />
            </div>
            <div className="mt-4 flex flex-col gap-3 sm:mt-6 sm:flex-row">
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
            <p className="mt-4 flex items-start gap-2 text-sm leading-6 text-white/90 sm:mt-5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#e4c37a]" />
              <span>
                Hosted at <strong>Nurturing Nature storefront</strong>
                <br />
                {ADDRESS}
              </span>
            </p>
          </div>
          <figure className="order-1 mx-auto w-full max-w-[22.5rem] sm:max-w-[26rem] lg:order-2 lg:max-w-[28rem]">
            <img
              src={FLYER_IG_WEBP}
              alt="Official Plant Bingo Night flyer for Saturday, January 23, 2027 at the Nurturing Nature storefront in Phoenix"
              width={1080}
              height={1350}
              fetchPriority="high"
              loading="eager"
              className="aspect-[4/5] h-auto w-full rounded-[1.35rem] object-contain shadow-[0_28px_56px_-22px_rgba(0,0,0,0.58)]"
            />
          </figure>
        </div>
      </section>

      <section id="follow-updates" className="mx-auto max-w-6xl scroll-mt-28 px-4 pt-5 sm:pt-6">
        <div className="flex flex-col gap-3 rounded-[1.35rem] border border-[#d7c28a] bg-white px-4 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6">
          <h2 className="font-heading text-xl font-bold text-[#173526] sm:text-2xl">Follow for updates</h2>
          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:gap-3">
            {FOLLOW_FOR_UPDATES.map((social) => (
              <a
                key={social.href}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Soil Seed & Water on ${social.label}`}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#d7c28a] bg-[#fffaf0] px-3.5 text-sm font-extrabold text-[#173526] shadow-[0_10px_20px_-16px_rgba(23,53,38,0.55)] transition hover:border-[#173526] hover:bg-white sm:min-w-[10.5rem] sm:px-4"
              >
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#173526] text-white">
                  {social.network === "instagram" ? (
                    <InstagramBrandIcon className="h-3.5 w-3.5" />
                  ) : (
                    <FacebookBrandIcon className="h-3.5 w-3.5" />
                  )}
                </span>
                {social.label}
              </a>
            ))}
          </div>
        </div>
      </section>

      <section id="prizes" className="mx-auto max-w-6xl scroll-mt-28 px-4 py-8 lg:py-12">
        <div className="rounded-[1.75rem] border border-[#e6ddd0] bg-[#FAF7F2] px-4 py-8 shadow-sm sm:px-8 sm:py-10 lg:px-10 lg:py-12">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#8a6a42]">Prizes</p>
          <h2 className="mt-2 font-heading text-3xl font-bold tracking-[-0.03em] text-[#173526] sm:text-4xl">
            Featured Plant Prizes
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#4b5d51] sm:text-base sm:leading-7">
            Living plants in a semi-hydroponic setup, photographed in the studio and ready to take home.
          </p>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#4b5d51] sm:text-base sm:leading-7">
            The 11-round prize lineup: 9 living semi-hydroponic plants, 1 round of Sabrina Kills Bugs, and 1 round of Mikey&apos;s Worm Poop — high-quality vermicompost.
          </p>

          <figure className="mt-8 grid items-center gap-6 lg:mt-10 lg:grid-cols-2 lg:gap-10">
            <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-[1.35rem] border border-[#e4d9c8] bg-[#FAF7F2] shadow-[0_18px_40px_-28px_rgba(23,53,38,0.4)] lg:max-w-none">
              <img
                src={MAIN_PRIZE_PLANT.image}
                alt={MAIN_PRIZE_PLANT.alt}
                width={MAIN_PRIZE_PLANT.width || 600}
                height={MAIN_PRIZE_PLANT.height || 661}
                loading="lazy"
                className="aspect-[4/5] h-auto w-full object-cover"
              />
              <span className="absolute left-3 top-3 inline-flex min-h-8 items-center rounded-full border border-[#d9c7a4] bg-white px-3.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#8a6a42]">
                MAIN PRIZE
              </span>
            </div>
            <figcaption className="text-center lg:px-2 lg:text-left">
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#8a6a42]">Main Prize</p>
              <p className="mt-2 font-heading text-3xl font-bold tracking-[-0.03em] text-[#173526] sm:text-4xl">
                Variegated Monstera
              </p>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#3d4f43] sm:text-base sm:leading-7 lg:mx-0">
                This living Variegated Monstera is already growing in a semi-hydroponic glass vessel, ready to take home and keep thriving.
              </p>
            </figcaption>
          </figure>

          <div className="mt-10 grid grid-cols-2 gap-5 sm:gap-6 lg:mt-12 lg:grid-cols-3 lg:gap-7">
            {SHOWCASE_PRIZE_PLANTS.map((plant) => (
              <figure key={plant.id} className="group">
                <div className="overflow-hidden rounded-[1.25rem] border border-[#e4d9c8] bg-[#FAF7F2] transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_18px_36px_-24px_rgba(23,53,38,0.42)]">
                  <img
                    src={plant.image}
                    alt={plant.alt}
                    width={plant.width || 480}
                    height={plant.height || 640}
                    loading="lazy"
                    className="aspect-[3/4] h-auto w-full object-cover"
                  />
                </div>
                <figcaption className="mt-3 text-center text-sm font-semibold tracking-[-0.01em] text-[#173526] sm:text-base">
                  {plant.name}
                </figcaption>
              </figure>
            ))}
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <article className="rounded-[1.25rem] border border-[#e4d9c8] bg-white p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8a6a42]">1 round</p>
              <h3 className="mt-2 font-heading text-xl font-bold text-[#173526]">Sabrina Kills Bugs</h3>
              <p className="mt-2 text-sm leading-6 text-[#4b5d51]">
                One round awards Sabrina Kills Bugs for gardeners who want a clean, all-organic way to handle pests.
              </p>
            </article>
            <article className="rounded-[1.25rem] border border-[#e4d9c8] bg-white p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8a6a42]">1 round</p>
              <h3 className="mt-2 font-heading text-xl font-bold text-[#173526]">Mikey&apos;s Worm Poop</h3>
              <p className="mt-2 text-sm leading-6 text-[#4b5d51]">
                One round awards a bag of Mikey&apos;s Worm Poop — high-quality vermicompost.
              </p>
            </article>
          </div>
        </div>
      </section>

      <main className="mx-auto grid max-w-6xl gap-8 px-4 pb-8 lg:py-4">
        <section id="rsvp" className="scroll-mt-24">
          <div className="mx-auto max-w-xl rounded-[1.5rem] border border-[#d7c28a] bg-white p-5 shadow-xl sm:p-7">
            {confirmation ? (
              <div>
                <CheckCircle2 className="h-12 w-12 text-[#2f6b45]" />
                <h2 className="mt-3 font-heading text-2xl font-bold text-[#173526]">
                  {confirmation.alreadyRegistered ? confirmation.message : "You're on the list!"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#4b5d51]">
                  {`Thanks${confirmation.name ? `, ${confirmation.name}` : ""}. Your selected events are saved.`}
                </p>
                <ul className="mt-4 space-y-2 rounded-2xl bg-[#f7f1e3] p-4 text-sm leading-6">
                  {confirmation.selectedEvents.map((item) => (
                    <li key={item.key}>
                      <p className="font-bold text-[#173526]">{item.name}{item.tentative ? " · Tentative" : ""}</p>
                      <p className="text-[#4b5d51]">{item.whenLabel}</p>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 grid gap-2">
                  {confirmation.selectedEvents.some((item) => item.key === "plant-bingo-2027-01-23") ? (
                    <>
                      <a href={googleCalendarUrl(confirmation.sessionKey)} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center justify-center rounded-md bg-[#173526] px-4 text-sm font-bold text-white">
                        Add Plant Bingo to Google Calendar
                      </a>
                      <button type="button" onClick={() => downloadIcs(confirmation.sessionKey)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-[#173526] px-4 text-sm font-bold text-[#173526]">
                        <Download className="h-4 w-4" /> Download Plant Bingo .ics
                      </button>
                    </>
                  ) : null}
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
                    Reserve your events
                  </h2>
                  <p className="mt-2 text-sm font-semibold text-[#2f6b45]">Plant Bingo Night is selected. Add any garden class you want.</p>
                </div>
                <fieldset className="space-y-2">
                  <legend className="mb-2 text-sm font-semibold">Events on this RSVP</legend>
                  {PAGE_EVENTS.map((item) => {
                    const checked = selectedEventKeys.includes(item.key);
                    return (
                      <label key={item.key} className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm leading-6 ${checked ? "border-[#173526] bg-[#f7f1e3]" : "border-[#eadcb8] bg-white"}`}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleEvent(item.key)}
                          className="mt-0.5 h-6 w-6 shrink-0 accent-[#173526]"
                        />
                        <span>
                          <span className="font-bold text-[#173526]">{item.name}{item.tentative ? " · Tentative" : ""}</span>
                          <span className="mt-0.5 block text-[#4b5d51]">{item.whenLabel}</span>
                        </span>
                      </label>
                    );
                  })}
                  {fieldErrors.events ? <p role="alert" className="text-sm text-red-700">{fieldErrors.events}</p> : null}
                </fieldset>
                {selectedEventKeys.includes("plant-bingo-2027-01-23") ? (
                  <fieldset className="space-y-2">
                    <legend className="mb-2 text-sm font-semibold">Choose your Plant Bingo session</legend>
                    {sessions.map((session) => {
                      const selected = sessionKey === session.key;
                      return (
                        <label
                          key={session.key}
                          className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm leading-6 ${selected ? "border-[#173526] bg-[#f7f1e3]" : "border-[#eadcb8] bg-white"} ${session.full ? "opacity-60" : ""}`}
                        >
                          <input
                            type="radio"
                            name="plant-bingo-session"
                            checked={selected}
                            disabled={session.full}
                            onChange={() => {
                              setSessionKey(session.key);
                              setFieldErrors((current) => ({ ...current, session: undefined }));
                            }}
                            className="mt-0.5 h-6 w-6 shrink-0 accent-[#173526]"
                          />
                          <span>
                            <span className="font-bold text-[#173526]">{session.name} · {session.label}</span>
                            <span className="mt-0.5 block text-[#4b5d51]">
                              {sessionSpotsLabel(session)}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                    {fieldErrors.session ? <p role="alert" className="text-sm text-red-700">{fieldErrors.session}</p> : null}
                  </fieldset>
                ) : null}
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
                <EventSignupFields
                  idPrefix="bingo"
                  values={intake}
                  errors={fieldErrors}
                  onChange={(patch) => setIntake((current) => ({ ...current, ...patch }))}
                />
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="bingo-website">Website</label>
                  <Input id="bingo-website" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" />
                </div>
                <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-6 text-[#3d4f43]">
                  <input type="checkbox" checked={eventUpdatesConsent} onChange={(e) => setEventUpdatesConsent(e.target.checked)} required className="mt-0.5 h-6 w-6 shrink-0 accent-[#173526]" />
                  <span>Email me updates for the events I selected, including check-in details.</span>
                </label>
                {fieldErrors.consent ? <p role="alert" className="text-sm text-red-700">{fieldErrors.consent}</p> : null}
                <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-6 text-[#3d4f43]">
                  <input type="checkbox" checked={marketingConsent} onChange={(e) => setMarketingConsent(e.target.checked)} className="mt-0.5 h-6 w-6 shrink-0 accent-[#173526]" />
                  <span>Also send me Soil Seed &amp; Water garden tips and future event news. Optional.</span>
                </label>
                {error ? <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
                <Button type="submit" disabled={submitting} className="h-12 w-full bg-[#173526] text-base font-extrabold hover:bg-[#214833]">
                  {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving your RSVP…</> : "Reserve my free seat"}
                </Button>
                <p className="text-center text-xs leading-5 text-[#6a776e]">One RSVP per email for each selected event. Free entry with RSVP.</p>
              </form>
            )}
          </div>
        </section>

        <section id="faq" className="scroll-mt-24">
          <div className="rounded-[1.5rem] border border-[#ddd3bc] bg-white p-5 shadow-sm sm:p-7">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8a6a42]">FAQ</p>
            <h2 className="mt-2 font-heading text-2xl font-bold text-[#173526]">Frequently Asked Questions</h2>
            <dl className="mt-5 divide-y divide-[#eadcb8]">
              {PLANT_BINGO_FAQS.map((faq) => (
                <div key={faq.question} className="py-4 first:pt-0 last:pb-0">
                  <dt className="font-heading text-lg font-bold text-[#173526]">{faq.question}</dt>
                  <dd className="mt-2 text-sm leading-6 text-[#4b5d51]">
                    <p>{faq.answer}</p>
                    {"shareSignupLink" in faq && faq.shareSignupLink ? (
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                        <a
                          href={CANONICAL}
                          className="inline-flex min-h-11 max-w-full items-center break-all text-sm font-semibold text-[#173526] underline"
                        >
                          {CANONICAL}
                        </a>
                        <button
                          type="button"
                          onClick={copySignupLink}
                          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#173526] bg-[#fffaf0] px-4 text-sm font-bold text-[#173526]"
                        >
                          {signupLinkCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                          Copy signup link
                        </button>
                        <p className="text-sm font-semibold text-[#2f6b45]" aria-live="polite">
                          {signupLinkCopied ? "Link copied!" : ""}
                        </p>
                      </div>
                    ) : null}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <div id="how-it-works" className="scroll-mt-24 space-y-6">
          <section className="rounded-[1.5rem] border border-[#ddd3bc] bg-white p-5 shadow-sm sm:p-7">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8a6a42]">The night</p>
            <h2 className="mt-2 font-heading text-2xl font-bold text-[#173526]">How Plant Bingo works</h2>
            <ul className="mt-4 grid gap-3 text-sm leading-6 text-[#3d4f43]">
              <li>Free entry with RSVP.</li>
              <li>First 3 bingo cards are complimentary, then $3 per additional card.</li>
              <li>Bingo daubers are $3. Stickers are complimentary.</li>
              <li>There is no tiebreaker. If two verified players bingo in the same round, both win a plant. The first person to call bingo gets first pick.</li>
              <li>11 rounds with a prize each round: 9 lush plants in a semi-hydroponic setup, 1 Sabrina Kills Bugs, and 1 bag of Mikey&apos;s Worm Poop — high-quality vermicompost.</li>
            </ul>
          </section>

          <section className="rounded-[1.5rem] border border-[#ddd3bc] bg-white p-5 shadow-sm sm:p-7">
            <h2 className="font-heading text-2xl font-bold text-[#173526]">Run of show</h2>
            <p className="mt-2 text-sm leading-6 text-[#4b5d51]">
              Session 1 runs 2:00–5:00 PM. Session 2 runs 5:00–8:00 PM. Each session has its own check-in and 11 rounds.
            </p>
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
            Tap Select / Add to RSVP on any card. Plant Bingo Night starts selected, and you can add more than one event.
            {" "}
            <a href="/events" className="font-semibold text-[#173526] underline">See the full 2027 events calendar</a>.
          </p>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {PAGE_EVENTS.map((item) => {
              const selected = selectedEventKeys.includes(item.key);
              return (
                <article
                  key={item.key}
                  className={`rounded-2xl border p-4 ${selected ? "border-[#173526]/30 bg-white" : "border-[#eadcb8] bg-[#fffdf8]"}`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8a6a42]">{item.kicker}</p>
                    {item.tentative ? (
                      <span className="rounded-full bg-[#f3e2b8] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#7a5a28]">
                        Tentative
                      </span>
                    ) : null}
                    {selected ? (
                      <span className="rounded-full bg-[#173526] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                        On your RSVP
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-1 font-heading text-xl font-bold text-[#173526]">{item.title || item.name}</h3>
                  <p className="mt-1 text-sm font-semibold text-[#2d4636]">{item.whenLabel}</p>
                  <p className="mt-1 text-sm leading-6 text-[#4b5d51]">{item.detail}</p>
                  <button
                    type="button"
                    onClick={() => toggleEvent(item.key)}
                    className={`mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full px-4 text-sm font-bold ${selected ? "border border-[#173526] text-[#173526]" : "bg-[#173526] text-white"}`}
                  >
                    {selected ? "Selected for RSVP" : "Select / Add to RSVP"}
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="flyer" className="mx-auto max-w-6xl scroll-mt-28 px-4 pb-12">
        <div className="rounded-[1.5rem] border border-[#d7c28a] bg-white p-5 shadow-sm sm:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8a6a42]">Share the night</p>
          <h2 className="mt-2 font-heading text-2xl font-bold text-[#173526]">Share &amp; Download Flyer</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#4b5d51]">
            Download the official Plant Bingo flyers or the event QR, then share organicsoilwholesale.com/plant-bingo.
          </p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <figure>
              <img src={FLYER_PRINT_WEBP} alt="Print-ready Plant Bingo Night flyer with RSVP QR code" width={1000} height={1545} className="h-auto w-full rounded-2xl border border-[#eadcb8] shadow-[0_18px_36px_-24px_rgba(23,53,38,0.42)]" />
              <a href={FLYER_PRINT_PNG} download="plant-bingo-night-print-flyer.png" className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-md bg-[#173526] px-4 text-sm font-bold text-white">
                Download print-ready flyer
              </a>
            </figure>
            <figure>
              <img src={FLYER_IG_WEBP} alt="Instagram 4:5 Plant Bingo Night flyer" width={1080} height={1350} className="h-auto w-full rounded-2xl border border-[#eadcb8] shadow-[0_18px_36px_-24px_rgba(23,53,38,0.42)]" />
              <a href={FLYER_IG_PNG} download="plant-bingo-night-instagram-flyer.png" className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-md border border-[#173526] px-4 text-sm font-bold text-[#173526]">
                Download Instagram flyer
              </a>
            </figure>
            <figure>
              <img src={FLYER_FB_WEBP} alt="Facebook square Plant Bingo Night flyer" width={1080} height={1080} className="h-auto w-full rounded-2xl border border-[#eadcb8] shadow-[0_18px_36px_-24px_rgba(23,53,38,0.42)]" />
              <a href={FLYER_FB_PNG} download="plant-bingo-night-facebook-flyer.png" className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-md border border-[#173526] px-4 text-sm font-bold text-[#173526]">
                Download Facebook flyer
              </a>
            </figure>
            <figure className="rounded-2xl border border-[#eadcb8] bg-[#fffaf0] p-4">
              <img src={QR_PNG} alt="QR code for organicsoilwholesale.com/plant-bingo" width={320} height={320} className="mx-auto h-auto w-full max-w-[220px]" />
              <p className="mt-3 text-center text-sm font-semibold text-[#173526]">Scan to RSVP</p>
              <a href={QR_PNG} download="plant-bingo-qr.png" className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-md border border-[#173526] px-4 text-sm font-bold text-[#173526]">
                Download QR
              </a>
            </figure>
          </div>
        </div>
      </section>

      {confirmation ? null : (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#d7c28a] bg-[#fffaf0]/95 p-3 backdrop-blur lg:hidden">
          <a href="#rsvp" className="flex min-h-12 items-center justify-center rounded-full bg-[#173526] text-sm font-extrabold text-white">
            RSVP free{selectedEventKeys.length > 1 ? ` · ${selectedEventKeys.length} events` : ""}
          </a>
        </div>
      )}
      <div className={`lg:hidden ${confirmation ? "h-6" : "h-24"}`} />
    </div>
  );
}

function InstagramBrandIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"
      />
    </svg>
  );
}

function FacebookBrandIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"
      />
    </svg>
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
