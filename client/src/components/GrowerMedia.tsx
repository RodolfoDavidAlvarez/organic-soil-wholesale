import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Expand, Play, X } from "lucide-react";
import "./GrowerMedia.css";
import { trackEvent } from "@/lib/analytics";

type Photo = {
  src: string;
  alt: string;
  fullSrc?: string;
  fallbackSrc?: string;
  fallbackAlt?: string;
};
const galleryLayouts = {
  steps: ["grid grid-cols-2 gap-3 md:grid-cols-4", "aspect-[4/5]"],
  landscape: ["grid grid-cols-2 gap-3", "aspect-[4/3]"],
  fieldPair: [
    "grid gap-3 sm:grid-cols-[1.8fr_1fr] sm:gap-4",
    "aspect-[1.9] sm:aspect-auto sm:h-[clamp(14rem,31vw,22rem)]",
  ],
  hero: ["mt-5", "aspect-[2/1]"],
  application: ["grower-example", "aspect-video"],
  review: [
    "overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm",
    "h-auto",
  ],
};
export function PhotoGallery({
  photos: originals,
  layout = "steps",
}: {
  photos: Photo[];
  layout?: keyof typeof galleryLayouts;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<string>();
  const [failed, setFailed] = useState<string[]>([]);
  const fail = (src: string) =>
    setFailed((prev) => (prev.includes(src) ? prev : [...prev, src]));
  const photos = originals.flatMap((photo) => {
    const src = failed.includes(photo.src) ? photo.fallbackSrc : photo.src;
    if (!src || failed.includes(src)) return [];
    const fullSrc =
      photo.fullSrc && !failed.includes(photo.fullSrc) ? photo.fullSrc : src;
    return [
      {
        ...photo,
        src,
        fullSrc,
        alt: src === photo.src ? photo.alt : (photo.fallbackAlt ?? photo.alt),
      },
    ];
  });
  const start = useRef<number | null>(null);
  if (!photos.length) return null;
  const index = Math.max(
    0,
    photos.findIndex((photo) => photo.src === selected),
  );
  const move = (by: number) =>
    setSelected(photos[(index + by + photos.length) % photos.length].src);
  const current = photos[index];
  const [grid, ratio] = galleryLayouts[layout];
  const hero = layout === "hero";
  const heroGroup = hero && photos.length > 1;
  const wideLead = hero && photos.length >= 3;
  const heroGrid = photos.length === 4 ? "grid-cols-3" : "grid-cols-2";
  const review = layout === "review";
  return (
    <>
      <div
        className={
          heroGroup
            ? `grower-photos mt-5 grid ${heroGrid} gap-2 sm:gap-3`
            : grid
        }
      >
        {photos.map(({ src, alt }, i) => (
          <button
            key={src}
            type="button"
            aria-label={"Expand photo: " + alt}
            onClick={() => {
              if (review)
                trackEvent("Grower Review Opened", { screenshot: src });
              setSelected(src);
              dialog.current?.showModal();
            }}
            className={`group relative block w-full cursor-zoom-in overflow-hidden rounded-xl bg-stone-100 focus-visible:ring-4 ${wideLead && i === 0 ? "col-span-full" : ""}`}
          >
            <img
              src={src}
              alt={alt}
              loading={hero || layout === "application" ? "eager" : "lazy"}
              onError={() => fail(src)}
              className={`${wideLead && i === 0 ? "aspect-video" : heroGroup ? "aspect-[3/2]" : ratio} w-full object-cover ${review ? "" : "motion-safe:transition-transform motion-safe:group-hover:scale-105"}`}
            />
            <span
              className={`absolute right-2 top-2 rounded-full ${heroGroup && i > 0 ? "p-1.5" : "p-2"} ${review ? "bg-stone-100 text-[#203c29]" : "bg-black/70 text-white"}`}
            >
              <Expand size={heroGroup && i > 0 ? 13 : 17} />
            </span>
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        aria-label="Expanded photo"
        className="m-auto max-h-[96dvh] w-fit max-w-[96vw] rounded-xl bg-[#101d15] p-0 text-white backdrop:bg-black/85"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") move(-1);
          if (e.key === "ArrowRight") move(1);
        }}
      >
        <div className="flex items-center justify-between px-3 text-sm">
          <span>
            {index + 1} / {photos.length}
          </span>
          <button
            type="button"
            aria-label="Close photo"
            className="grid h-12 w-12 place-items-center"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <img
          key={current.fullSrc}
          src={current.fullSrc}
          onError={() => fail(current.fullSrc)}
          alt={current.alt}
          loading="lazy"
          className="mx-auto max-h-[68dvh] max-w-[95vw] object-contain"
          onTouchStart={(e) =>
            (start.current =
              e.touches.length === 1 ? e.touches[0].clientX : null)
          }
          onTouchEnd={(e) => {
            const x = start.current;
            start.current = null;
            if (x === null || !e.changedTouches.length) return;
            const dx = e.changedTouches[0].clientX - x;
            if (Math.abs(dx) > 55) move(dx < 0 ? 1 : -1);
          }}
        />
        <div className="flex items-center justify-between gap-2 p-3">
          {photos.length > 1 && (
            <button
              aria-label="Previous photo"
              className="p-3"
              onClick={() => move(-1)}
            >
              <ArrowLeft />
            </button>
          )}
          <p
            className="mx-auto max-w-md text-center text-sm"
            aria-live="polite"
          >
            {current.alt}
          </p>
          {photos.length > 1 && (
            <button
              aria-label="Next photo"
              className="p-3"
              onClick={() => move(1)}
            >
              <ArrowRight />
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}

export function GrowerVideo({
  clip,
  title,
  time,
}: {
  clip:
    | "buying"
    | "ready"
    | "amount"
    | "cure"
    | "orchard-field"
    | "compost-operation"
    | "worm-beds"
    | "dairy-reel"
    | "mulch"
    | "citrus"
    | "castings-compost";
  title: string;
  time: string;
}) {
  const wide = ["orchard-field", "compost-operation", "worm-beds"].includes(
    clip,
  );
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const originals: Record<string, string> = {
    "dairy-reel": "https://www.instagram.com/reel/Dg0haNBAmf4/",
    "castings-compost": "https://www.youtube.com/shorts/OsID5E8bjE0",
    mulch: "https://www.instagram.com/reel/DfP4tNDDk6I/",
    citrus: "https://www.instagram.com/reel/DgGuZuch2Hy/",
  };
  return (
    <figure className={wide ? "w-full" : "mx-auto w-full max-w-[310px]"}>
      <div
        className={`relative overflow-hidden rounded-2xl bg-black ${wide ? "aspect-video" : "aspect-[9/16]"}`}
      >
        <video
          controls={started}
          playsInline
          preload="none"
          aria-label={title}
          ref={video}
          poster={`/images/growers/${clip}.jpg`}
          src={`/images/growers/${clip}.mp4`}
          className="h-full w-full object-contain"
          onPlay={() => {
            document.querySelectorAll("video").forEach((v) => {
              if (v !== video.current) v.pause();
            });
            setStarted(true);
            trackEvent("Grower Video Played", { clip });
          }}
          onEnded={() => setStarted(false)}
          onError={() => setFailed(true)}
        />
        {!started && !failed && (
          <button
            type="button"
            aria-label={"Play " + title}
            onClick={() => video.current?.play().catch(() => setStarted(true))}
            className="absolute inset-0 grid place-items-center bg-black/10 text-white"
          >
            <span className="rounded-full bg-black/70 p-5">
              <Play size={28} fill="currentColor" />
            </span>
            <span className="absolute bottom-3 right-3 rounded bg-black/80 px-2 py-1 text-sm">
              {time}
            </span>
          </button>
        )}
        {failed && originals[clip] && (
          <a
            className="absolute inset-0 grid place-items-center bg-black/75 text-white underline"
            href={originals[clip]}
          >
            Watch on {clip === "castings-compost" ? "YouTube" : "Instagram"}
          </a>
        )}
        {failed && !originals[clip] && (
          <button
            className="absolute inset-0 text-white"
            onClick={() => {
              setFailed(false);
              video.current?.load();
              setStarted(false);
            }}
          >
            Reload video
          </button>
        )}
      </div>
      <figcaption className="mt-2 text-center text-sm font-semibold">
        {title}
      </figcaption>
    </figure>
  );
}

export function CustomerReview({
  text,
  source,
  screenshot,
}: {
  text: string;
  source: string;
  screenshot?: string;
}) {
  return (
    <figure
      className={
        screenshot
          ? "mt-4 w-full max-w-[390px]"
          : "mt-5 border-l-[3px] border-[#bf915c] pl-4 text-[#203c29]"
      }
    >
      {screenshot ? (
        <PhotoGallery
          layout="review"
          photos={[{ src: screenshot, alt: `${source}, 5 stars. “${text}”` }]}
        />
      ) : (
        <blockquote className="text-lg font-medium leading-snug">
          “{text}”
        </blockquote>
      )}
      <figcaption className="mt-2 text-sm text-stone-600">
        {screenshot && <q className="grower-quote">{text}</q>}
        {source}
      </figcaption>
    </figure>
  );
}

export function QuickPriceLink() {
  return (
    <a
      href="#bulk-order"
      className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#203c29] px-4 text-sm font-bold text-white lg:hidden"
    >
      Check my delivered price{" "}
      <ArrowRight className="rotate-90" size={16} aria-hidden />
    </a>
  );
}
