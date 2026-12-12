import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Expand, Play, X } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

type Photo = { src: string; alt: string };
export function PhotoGallery({
  photos,
  hero = false,
}: {
  photos: Photo[];
  hero?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const start = useRef<number | null>(null);
  const move = (by: number) =>
    setIndex((i) => (i + by + photos.length) % photos.length);
  const current = photos[index];
  return (
    <>
      <div className={hero ? "mt-5" : "grid grid-cols-2 gap-3 md:grid-cols-4"}>
        {photos.map(({ src, alt }, i) => (
          <button
            key={src}
            type="button"
            aria-label={"Expand photo: " + alt}
            onClick={() => {
              setIndex(i);
              dialog.current?.showModal();
            }}
            className="group relative block w-full cursor-zoom-in overflow-hidden rounded-xl bg-stone-100 focus-visible:ring-4"
          >
            <img
              src={src}
              alt={alt}
              loading={hero ? "eager" : "lazy"}
              className={
                (hero ? "aspect-[2/1]" : "aspect-[4/5]") +
                " w-full object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105"
              }
            />
            <span className="absolute right-2 top-2 rounded-full bg-black/70 p-2 text-white">
              <Expand size={17} />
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
          src={current.src}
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
    | "dairy-reel"
    | "mulch"
    | "citrus"
    | "castings";
  title: string;
  time: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const originals: Record<string, string> = {
    "dairy-reel": "Dg0haNBAmf4",
    castings: "DfFfqLTDtWt",
    mulch: "DfP4tNDDk6I",
    citrus: "DgGuZuch2Hy",
  };
  return (
    <figure className="mx-auto w-full max-w-[310px]">
      <div className="relative aspect-[9/16] overflow-hidden rounded-2xl bg-black">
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
            href={`https://www.instagram.com/reel/${originals[clip]}/`}
          >
            Watch on Instagram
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
