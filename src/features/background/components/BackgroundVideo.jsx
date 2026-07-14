import { memo, useEffect, useState } from 'react';
import { local as localStorage } from 'utils/storage';
import EventBus from 'utils/eventbus';

const readPlaybackSettings = () => ({
  muted: localStorage.get('backgroundVideoMute') === 'true',
  loop: localStorage.get('backgroundVideoLoop') === 'true',
});

/**
 * BackgroundVideo component for rendering video backgrounds
 */
function BackgroundVideo({ url, filterStyle }) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [playbackSettings, setPlaybackSettings] = useState(readPlaybackSettings);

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

  useEffect(() => {
    const updatePlaybackSettings = (category) => {
      if (category === 'backgroundvideo' || category === 'other') {
        setPlaybackSettings(readPlaybackSettings());
      }
    };

    EventBus.on('refresh', updatePlaybackSettings);
    return () => EventBus.off('refresh', updatePlaybackSettings);
  }, []);

  return (
    <video
      autoPlay={!prefersReducedMotion}
      muted={playbackSettings.muted}
      loop={playbackSettings.loop}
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
