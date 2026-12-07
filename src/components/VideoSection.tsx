import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getPublicVideoSettings } from '../api/client';

type VideoSource = { type: 'embed' | 'file'; url: string };

function centerReel(row: HTMLDivElement | null, index: number, behavior: ScrollBehavior) {
  const card = row?.children[index] as HTMLElement | undefined;
  if (!row || !card) return;
  row.scrollTo({ left: card.offsetLeft + (card.offsetWidth - row.clientWidth) / 2, behavior });
}

function getVideoSource(rawUrl: string): VideoSource | null {
  try {
    const url = new URL(rawUrl);
    if (!['http:', 'https:'].includes(url.protocol)) return null;

    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id ? { type: 'embed', url: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` } : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const pathParts = url.pathname.split('/').filter(Boolean);
      const id = url.searchParams.get('v') || (['embed', 'shorts', 'live'].includes(pathParts[0]) ? pathParts[1] : '');
      return id ? { type: 'embed', url: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` } : null;
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const id = url.pathname.split('/').filter(Boolean).find((part) => /^\d+$/.test(part));
      return id ? { type: 'embed', url: `https://player.vimeo.com/video/${id}` } : null;
    }
    return { type: 'file', url: url.toString() };
  } catch {
    return null;
  }
}

export const VideoSection: React.FC = () => {
  const [sources, setSources] = useState<VideoSource[]>([]);
  const [center, setCenter] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const activeVideo = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = activeVideo.current;
    if (!video) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      video.muted = true;
      void video.play().catch(() => {
        // Keep native controls available if the browser blocks autoplay.
      });
    }, { threshold: 0.5 });
    observer.observe(video);
    return () => observer.disconnect();
  }, [center, sources]);

  useEffect(() => {
    let active = true;
    getPublicVideoSettings().then((result) => {
      if (!active || !result.success) return;
      const urls = result.video_urls ?? [result.video_url];
      const reels = urls.map(getVideoSource).filter((source) => source !== null);
      setCenter(Math.max(0, Math.floor((reels.length - 1) / 2)));
      setSources(reels);
    });
    return () => { active = false; };
  }, []);

  useLayoutEffect(() => {
    centerReel(track.current, Math.floor((sources.length - 1) / 2), 'instant');
  }, [sources.length]);

  if (!sources.length) return null;

  function scrollToReel(index: number) {
    centerReel(track.current, index, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');
  }

  function updateCenter(event: React.UIEvent<HTMLDivElement>) {
    const row = event.currentTarget;
    const first = row.children[0] as HTMLElement;
    const second = row.children[1] as HTMLElement | undefined;
    if (!second) return;
    const nearest = Math.max(0, Math.min(sources.length - 1, Math.round(row.scrollLeft / (second.offsetLeft - first.offsetLeft))));
    setCenter(nearest);
  }

  return (
    <section className="site-container my-10 md:my-16" aria-labelledby="video-section-title">
      <div className="mb-5 text-center">
        {/* <h2 id="video-section-title" className="text-[2.8rem] font-black tracking-tight text-gray-950 md:text-[3.6rem]">Smart Driver Reels</h2> */}
      </div>
      <div ref={track} onScroll={updateCenter} className="no-scrollbar relative flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-[calc((100%_-_var(--reel-width))/2)] pb-8 pt-4 [--reel-width:min(66vw,280px)]">
        {sources.map((source, index) => (
          <div key={`${index}-${source.url}`} className="w-[var(--reel-width)] shrink-0 snap-center">
            <div className={`relative aspect-[9/16] overflow-hidden rounded-[28px] bg-neutral-900 text-white motion-safe:transition-transform motion-safe:duration-300 ${index === center ? 'shadow-xl' : 'translate-y-5 scale-90'}`}>
              {center !== index ? (
                <>
                  {source.type === 'file' ? (
                    <video aria-hidden="true" src={source.url} muted playsInline preload="auto" className="pointer-events-none h-full w-full object-contain" />
                  ) : (
                    <iframe aria-hidden="true" tabIndex={-1} title={`Reel ${index + 1} preview`} src={source.url} loading="lazy" className="pointer-events-none h-full w-full" />
                  )}
                  <button type="button" onClick={() => scrollToReel(index)} className="absolute inset-0 grid place-items-center" aria-label={`Center reel ${index + 1}`}>
                    <span aria-hidden="true" className="grid size-12 place-items-center rounded-full bg-black/50 text-[1.8rem]">▶</span>
                  </button>
                </>
              ) : source.type === 'embed' ? (
                <iframe
                  src={`${source.url}?autoplay=1&${source.url.startsWith('https://player.vimeo.com/') ? 'muted=1' : 'mute=1&playsinline=1'}`}
                  title={`Smart Driver reel ${index + 1}`}
                  className="h-full w-full"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video ref={activeVideo} src={source.url} className="h-full w-full object-contain" muted controls playsInline>
                  Your browser does not support embedded videos.
                </video>
              )}
            </div>
          </div>
        ))}
      </div>
      {sources.length > 1 && (
        <div className="flex items-center justify-center gap-5">
          <button type="button" aria-label="Previous reel" disabled={center === 0} onClick={() => scrollToReel(center - 1)} className="size-12 rounded-full border border-neutral-300 bg-white text-[2rem] disabled:opacity-40">‹</button>
          <span className="tabular-nums" aria-live="polite">{center + 1} / {sources.length}</span>
          <button type="button" aria-label="Next reel" disabled={center === sources.length - 1} onClick={() => scrollToReel(center + 1)} className="size-12 rounded-full border border-neutral-300 bg-white text-[2rem] disabled:opacity-40">›</button>
        </div>
      )}
    </section>
  );
};
