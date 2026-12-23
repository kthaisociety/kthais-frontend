"use client";

import { useEffect, useRef, useState } from "react";

export function FooterVideo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const preloadObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true);
          preloadObserver.disconnect();
        }
      },
      { rootMargin: "300px" },
    );

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      const visible = entry.isIntersecting;
      setIsVisible(visible);
      if (visible) {
        setShouldLoad(true);
      }
    });

    preloadObserver.observe(node);
    visibilityObserver.observe(node);
    return () => {
      preloadObserver.disconnect();
      visibilityObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!shouldLoad || !video) return;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncPlayback = () => {
      if (isVisible && !document.hidden && !reducedMotionQuery.matches) {
        void video.play().catch(() => {});
      } else {
        video.pause();
      }
    };

    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    reducedMotionQuery.addEventListener("change", syncPlayback);

    return () => {
      document.removeEventListener("visibilitychange", syncPlayback);
      reducedMotionQuery.removeEventListener("change", syncPlayback);
      video.pause();
    };
  }, [shouldLoad, isVisible]);

  return (
    <div
      ref={containerRef}
      className="absolute left-1/2 -bottom-20 md:top-20 -translate-x-1/2 max-h-[1500px] w-full md:w-auto aspect-square rounded-lg overflow-hidden opacity-30 bg-muted pointer-events-none -z-1"
    >
      {shouldLoad ? (
        <video
          ref={videoRef}
          loop
          muted
          playsInline
          preload="metadata"
          aria-hidden="true"
          className="w-full h-full object-cover scale-160 brightness-101 saturate-0"
        >
          <source src="/videos/kth-spin.mp4" type="video/mp4" />
        </video>
      ) : null}
    </div>
  );
}
