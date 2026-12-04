'use client';

import { useEffect, useRef } from 'react';

export function LandingHeroVideo({ src, poster }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pauseForReducedMotion = () => {
      if (motionPreference.matches) video?.pause();
    };

    pauseForReducedMotion();
    motionPreference.addEventListener('change', pauseForReducedMotion);

    return () => motionPreference.removeEventListener('change', pauseForReducedMotion);
  }, []);

  return (
    <video
      ref={videoRef}
      className="tg-hero-video"
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      poster={poster}
      aria-hidden="true"
    >
      <source src={src} type="video/mp4" />
    </video>
  );
}
