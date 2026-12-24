import { useEffect, useRef, useState } from "react";

/*
 * Looping, muted, full-bleed background video for the homepage hero.
 *
 * Renditions are chosen declaratively: the browser takes the first <source>
 * whose `media` and `type` both match, so the ordering below is significant.
 * Within a size, AV1 is tried first, then VP9, then H.264 (the universal fallback).
 *
 * Media lives on Cloudflare R2. VITE_MEDIA_BASE_URL is the public base URL of
 * that bucket (for example https://media.example.com). When unset, the files
 * in public/media/hero are used, which is fine for local development only.
 *
 * The video is skipped entirely (the static hero photo stays) when the user
 * prefers reduced motion or has asked for Save-Data. It pauses when the hero
 * scrolls out of view or the tab is hidden. There is no on-screen pause control.
 */

const MEDIA_BASE = (import.meta.env.VITE_MEDIA_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "";
const HERO_DIR = `${MEDIA_BASE}/media/hero`;
const POSTER = `${HERO_DIR}/hero-poster.webp`;

const SIZES = [
  // 2560px and wider: true 4K (3840x2160) rendition.
  { file: "2160", media: "(min-width: 2560px)" },
  { file: "1080", media: "(min-width: 1200px)" },
  // Default and mobile.
  { file: "720", media: "" },
] as const;

const CODECS = [
  { ext: ".av1.mp4", type: 'video/mp4; codecs="av01.0.05M.08"' },
  { ext: ".webm", type: 'video/webm; codecs="vp9"' },
  { ext: ".mp4", type: 'video/mp4; codecs="avc1.640028"' },
] as const;

type NetworkInfo = { saveData?: boolean };

export function canPlayHeroVideo(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const connection = (navigator as Navigator & { connection?: NetworkInfo }).connection;
  return !connection?.saveData;
}

export function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [enabled] = useState(canPlayHeroVideo);

  useEffect(() => {
    const video = ref.current;
    if (!video || !enabled) return;

    let inView = true;
    const sync = () => {
      if (inView && !document.hidden) {
        void video.play().catch(() => {
          // Autoplay can be refused by the browser; the poster and static photo remain.
        });
      } else {
        video.pause();
      }
    };

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
            sync();
          })
        : null;
    observer?.observe(video);
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <video
      ref={ref}
      className="hero-video"
      muted
      playsInline
      autoPlay
      loop
      preload="metadata"
      poster={POSTER}
      aria-hidden="true"
      tabIndex={-1}
    >
      {SIZES.flatMap((size) =>
        CODECS.map((codec) => (
          <source
            key={`${size.file}${codec.ext}`}
            src={`${HERO_DIR}/hero-${size.file}${codec.ext}`}
            type={codec.type}
            media={size.media || undefined}
          />
        )),
      )}
    </video>
  );
}
