"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Media } from "@/components/ui/Media";
import { imageSrcSet, optimizedVariant } from "@/lib/images";

export interface HighlightSlide {
  slug: string;
  image: string;
  imageAlt: string;
  heading: string;
  description: string;
  project: string;
  link: string;
  linkLabel: string;
}

const INTERVAL_MS = 5000;
const IMAGE_SIZES =
  "(min-width: 1152px) 436px, (min-width: 1024px) calc(42.5vw - 54.4px), (min-width: 448px) 384px, calc(100vw - 32px)";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeMotion(callback: () => void) {
  const media = window.matchMedia(REDUCED_MOTION);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function subscribeVisibility(callback: () => void) {
  document.addEventListener("visibilitychange", callback);
  return () => document.removeEventListener("visibilitychange", callback);
}

function preloadImage(src: string) {
  const image = new window.Image();
  const optimized = optimizedVariant(src);
  if (optimized) {
    image.sizes = IMAGE_SIZES;
    image.srcset = imageSrcSet(optimized);
  }
  image.src = src;
  return image;
}

export function ProjectHighlightsCarousel({ slides }: { slides: HighlightSlide[] }) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [touching, setTouching] = useState(false);
  const [keyboardFocused, setKeyboardFocused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const touches = useRef(new Set<number>());
  const requestId = useRef(0);
  const reducedMotion = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => true,
  );
  const pageVisible = useSyncExternalStore(
    subscribeVisibility,
    () => document.visibilityState === "visible",
    () => false,
  );
  const slide = slides[index];
  const rotating =
    visible &&
    pageVisible &&
    !reducedMotion &&
    !userPaused &&
    !hovered &&
    !touching &&
    !keyboardFocused;

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const section = containerRef.current?.closest("section");
    if (!section) return;
    const enter = (event: PointerEvent) => {
      if (event.pointerType === "mouse") setHovered(true);
    };
    const leave = (event: PointerEvent) => {
      if (event.pointerType === "mouse") setHovered(false);
    };
    const press = (event: PointerEvent) => {
      setKeyboardFocused(false);
      if (event.pointerType === "touch") {
        touches.current.add(event.pointerId);
        setTouching(true);
      }
    };
    const release = (event: PointerEvent) => {
      if (event.pointerType === "touch" && touches.current.delete(event.pointerId)) {
        if (touches.current.size === 0) setTouching(false);
      }
    };
    section.addEventListener("pointerenter", enter);
    section.addEventListener("pointerleave", leave);
    section.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      section.removeEventListener("pointerenter", enter);
      section.removeEventListener("pointerleave", leave);
      section.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      requestId.current += 1;
    };
  }, []);

  useEffect(() => {
    if (visible && pageVisible) preloadImage(slides[(index + 1) % slides.length].image);
  }, [index, pageVisible, slides, visible]);

  const showSlide = useCallback(
    (next: number, manual: boolean, stillActive: () => boolean = () => true) => {
      const request = ++requestId.current;
      const nextSlide = slides[next];
      const image = preloadImage(nextSlide.image);
      image.onload = () => {
        if (request !== requestId.current || !stillActive()) return;
        setError("");
        setIndex(next);
        if (manual) {
          setAnnouncement(
            `Wyróżnik ${next + 1} z ${slides.length}: ${nextSlide.heading}`,
          );
        }
      };
      image.onerror = () => {
        if (request !== requestId.current || !stillActive()) return;
        setUserPaused(true);
        setError(
          "Nie udało się wczytać zdjęcia. Spróbuj ponownie lub wybierz inną realizację.",
        );
      };
    },
    [slides],
  );

  useEffect(() => {
    if (!rotating) return;
    let active = true;
    const timer = window.setTimeout(
      () => showSlide((index + 1) % slides.length, false, () => active),
      INTERVAL_MS,
    );
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [index, rotating, showSlide, slides.length]);

  return (
    <div
      ref={containerRef}
      role="group"
      aria-roledescription="karuzela"
      aria-label="Wyróżniki realizacji"
      className="mt-12"
      onFocusCapture={(event) => {
        if (event.target.matches(":focus-visible")) setKeyboardFocused(true);
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setKeyboardFocused(false);
      }}
    >
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-16">
        <ul className="divide-y divide-paper/15 border-y border-paper/15">
          {slides.map((item, slideIndex) => (
            <li key={item.slug} className="py-2">
              <h3>
                <button
                  type="button"
                  aria-expanded={slideIndex === index}
                  aria-controls={
                    slideIndex === index ? `highlight-${item.slug}` : undefined
                  }
                  onClick={() => showSlide(slideIndex, true)}
                  className="group flex min-h-14 w-full items-center gap-5 text-left sm:gap-7"
                >
                  <span
                    aria-hidden="true"
                    className="text-xs font-semibold tracking-widest text-gold-400"
                  >
                    {String(slideIndex + 1).padStart(2, "0")}
                  </span>
                  <span
                    className={`flex-1 text-xl font-bold transition-colors sm:text-2xl ${slideIndex === index ? "text-paper" : "text-paper/65 group-hover:text-paper"}`}
                  >
                    {item.heading}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`h-px w-8 transition-colors ${slideIndex === index ? "bg-gold-400" : "bg-paper/20"}`}
                  />
                </button>
              </h3>
              {slideIndex === index && (
                <div
                  id={`highlight-${item.slug}`}
                  className="pb-5 pl-10 motion-safe:animate-[highlight-enter_500ms_ease-out] sm:pl-12"
                >
                  <p className="max-w-xl leading-relaxed text-paper/75 sm:text-lg">
                    {item.description}
                  </p>
                  <Link
                    href={item.link}
                    className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-gold-300 underline decoration-gold-400/50 underline-offset-4 transition-colors hover:text-paper"
                  >
                    {item.linkLabel} <span aria-hidden="true">→</span>
                  </Link>
                </div>
              )}
            </li>
          ))}
        </ul>

        <figure className="relative w-full max-w-sm overflow-hidden rounded-xl bg-ink-800 lg:max-w-none lg:justify-self-end">
          <div
            key={slide.slug}
            className="relative aspect-[4/3] motion-safe:animate-[highlight-enter_500ms_ease-out]"
          >
            <Media
              src={slide.image}
              alt={slide.imageAlt}
              fill
              sizes={IMAGE_SIZES}
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-transparent to-ink-950/20"
            />
            <figcaption className="absolute inset-x-0 bottom-0 p-5">
              <p className="text-xs font-semibold tracking-widest text-gold-300 uppercase">
                Z naszych realizacji
              </p>
              <p className="mt-1 text-sm font-semibold text-paper">{slide.project}</p>
            </figcaption>
          </div>
          <div className="highlight-controls absolute top-3 right-3 flex items-center rounded-full bg-ink-950/75 p-1 backdrop-blur-sm">
            <button
              type="button"
              aria-label="Poprzedni wyróżnik"
              onClick={() =>
                showSlide((index - 1 + slides.length) % slides.length, true)
              }
              className="flex h-11 w-11 items-center justify-center rounded-full text-paper transition-colors hover:bg-paper/10 hover:text-gold-300"
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>
            {!reducedMotion && (
              <button
                type="button"
                aria-label={userPaused ? "Wznów przewijanie" : "Zatrzymaj przewijanie"}
                onClick={() => setUserPaused((paused) => !paused)}
                className="flex h-11 w-11 items-center justify-center rounded-full text-paper transition-colors hover:bg-paper/10 hover:text-gold-300"
              >
                {userPaused ? (
                  <svg
                    aria-hidden="true"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M8 5v14l11-7z" />
                  </svg>
                ) : (
                  <svg
                    aria-hidden="true"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M7 5h3v14H7zm7 0h3v14h-3z" />
                  </svg>
                )}
              </button>
            )}
            <button
              type="button"
              aria-label="Następny wyróżnik"
              onClick={() => showSlide((index + 1) % slides.length, true)}
              className="flex h-11 w-11 items-center justify-center rounded-full text-paper transition-colors hover:bg-paper/10 hover:text-gold-300"
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </figure>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-paper">
          {error}
        </p>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
    </div>
  );
}
