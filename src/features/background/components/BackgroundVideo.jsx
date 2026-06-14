import { memo, useEffect, useMemo, useState } from 'react';
import { local as localStorage } from 'utils/storage';

/**
 * BackgroundVideo component for rendering video backgrounds
 */
function BackgroundVideo({ url, filterStyle }) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPrefersReducedMotion(query.matches);
    update();

    if (query.addEventListener) {
      query.addEventListener('change', update);
    } else if (query.addListener) {
      query.addListener(update);
    }

    return () => {
      if (query.removeEventListener) {
        query.removeEventListener('change', update);
      } else if (query.removeListener) {
        query.removeListener(update);
      }
    };
  }, []);

  const isMuted = useMemo(() => localStorage.get('backgroundVideoMute') === 'true', []);
  const shouldLoop = useMemo(() => localStorage.get('backgroundVideoLoop') === 'true', []);

  return (
    <video
      autoPlay={!prefersReducedMotion}
      muted={isMuted}
      loop={shouldLoop}
      style={filterStyle}
      id="backgroundVideo"
      aria-label="Background video"
      playsInline
    >
      <source src={url} />
    </video>
  );
}

export default memo(BackgroundVideo);
