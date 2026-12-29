import { useEffect } from "react";
import { Link } from "wouter";
import { CalendarDays, MapPin } from "lucide-react";
import SEO from "@/components/layout/SEO";
import { listEventsHub } from "@shared/sswEventCatalog.js";
import { trackEvent } from "@/lib/analytics";

const EVENTS = listEventsHub();

export default function EventsHub() {
  useEffect(() => {
    trackEvent("Events Hub Viewed", { source: "events-hub" });
  }, []);

  return (
    <div className="min-h-screen bg-[#f6f5ee] text-[#1b3326]">
      <SEO
        title="2027 Events"
        description="See upcoming Soil Seed & Water events in Phoenix, including the Home & Garden Show, Plant Bingo Night, garden classes, and the Valentine's plant exchange."
        canonical="https://www.organicsoilwholesale.com/events"
      />
      <section className="border-b border-[#d7dfd0] bg-[#173526] px-4 py-12 text-white sm:py-16">
        <div className="mx-auto max-w-5xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#e4c37a]">Soil Seed &amp; Water</p>
          <h1 className="mt-3 font-heading text-4xl font-bold tracking-[-0.03em] sm:text-5xl">2027 Events</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-white/85">
            Garden classes, community nights, and local shows. Pick an event and save your spot.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-10">
        <h2 className="font-heading text-2xl font-bold text-[#173526]">Upcoming schedule</h2>
        <ol className="mt-6 space-y-4">
          {EVENTS.map((event) => (
            <li key={event.key}>
              <article className="rounded-[1.35rem] border border-[#ddd3bc] bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8a6a42]">{event.kicker}</p>
                  {event.tentative ? (
                    <span className="rounded-full bg-[#f3e2b8] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#7a5a28]">
                      Tentative
                    </span>
                  ) : null}
                </div>
                <h3 className="mt-2 font-heading text-2xl font-bold text-[#173526]">{event.name}</h3>
                <p className="mt-2 flex items-start gap-2 text-sm font-semibold text-[#2d4636]">
                  <CalendarDays className="mt-0.5 h-4 w-4 shrink-0" />
                  {event.whenLabel}
                </p>
                <p className="mt-1 flex items-start gap-2 text-sm leading-6 text-[#4b5d51]">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    {event.locationName}
                    {event.locationAddress ? ` · ${event.locationAddress}` : ""}
                  </span>
                </p>
                <p className="mt-3 text-sm leading-6 text-[#4b5d51]">{event.detail}</p>
                <Link
                  href={event.href}
                  className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#173526] px-5 text-sm font-bold text-white sm:w-auto"
                >
                  {event.signupLabel || "View event"}
                </Link>
              </article>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
