import { memo, useEffect, useState } from 'react';
import { local as localStorage } from 'utils/storage';
import EventBus from 'utils/eventbus';
import { EVENT, REFRESH_CATEGORY } from 'config/events';
import { finishStartup } from 'utils/startupPaint';
import { initialBackground } from '../../../startup/model';
import { rememberBackground } from '../../../startup/preview';

// 两项设置默认值均为 true(default_settings.json),用 !== 'false' 语义与
// 其他布尔设置保持一致,避免首次安装默认值尚未写入时读到 false。
const readPlaybackSettings = () => ({
  muted: localStorage.get('backgroundVideoMute') !== 'false',
  loop: localStorage.get('backgroundVideoLoop') !== 'false',
});

/**
 * BackgroundVideo component for rendering video backgrounds
 */
function BackgroundVideo({ url, filterStyle, backgroundData }) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [playbackSettings, setPlaybackSettings] = useState(readPlaybackSettings);
  const initial = initialBackground();
  const poster = initial?.data.url === url ? initial.preview : undefined;

  useEffect(() => {
    let active = true;
    if (poster) initial.previewReady.then((ready) => { if (active && ready) finishStartup(); });
    return () => { active = false; };
  }, [poster, initial]);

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
      if (category === REFRESH_CATEGORY.BACKGROUND_VIDEO || category === REFRESH_CATEGORY.OTHER) {
        setPlaybackSettings(readPlaybackSettings());
      }
    };

    EventBus.on(EVENT.REFRESH, updatePlaybackSettings);
    return () => EventBus.off(EVENT.REFRESH, updatePlaybackSettings);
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
      poster={poster}
      onLoadedData={(event) => {
        finishStartup();
        rememberBackground(backgroundData, event.currentTarget);
      }}
    >
      <source src={url} />
    </video>
  );
}

export default memo(BackgroundVideo);
