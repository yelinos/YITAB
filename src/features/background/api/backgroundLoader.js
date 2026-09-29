import { getOfflineImage } from './offlineImage';
import { randomColourStyleBuilder } from './randomColour';
import videoCheck from './videoCheck';
import { local as localStorage } from 'utils/storage';

const COLOUR_MODES = ['custom', 'random_colour', 'random_gradient'];

/**
 * 解析当前生效的背景类型;旧值的迁移由 settings/migrations 统一负责,
 * 这里只做读取侧兜底,保证异常存量数据也能落到可用类型。
 */
export const resolveBackgroundType = () => {
  const storedType = localStorage.get('backgroundType');
  if (!storedType || storedType === 'api' || storedType === 'photo_pack') return 'custom';
  if (storedType === 'random_colour' || storedType === 'random_gradient') return 'colour';
  return storedType;
};

const getColourMode = () => {
  const storedMode = localStorage.get('backgroundColourMode');
  if (COLOUR_MODES.includes(storedMode)) return storedMode;
  return 'custom';
};

/**
 * Gets background data based on current configuration
 */
export async function getBackgroundData() {
  const isOffline = localStorage.get('offlineMode') === 'true';

  const type = resolveBackgroundType();

  switch (type) {
    case 'colour':
      return getColourBackground();

    case 'custom':
      return getCustomBackground(isOffline);

    case 'online': {
      const { getOnlineBackground } = await import('./onlineBackground');
      return await getOnlineBackground();
    }

    default:
      return null;
  }
}

/**
 * Gets solid colour background
 */
function getColourBackground() {
  const mode = getColourMode();
  if (mode === 'random_colour' || mode === 'random_gradient') {
    return randomColourStyleBuilder(mode);
  }

  return {
    type: 'colour',
    colourMode: mode,
    style: `background: ${localStorage.get('customBackgroundColour') || 'rgb(0,0,0)'}`,
  };
}

/**
 * Gets custom background
 */
function getCustomBackground(isOffline) {
  const backgrounds = localStorage.getObject('customBackground', []);

  if (backgrounds.length === 0) return getOfflineImage('custom');

  const selected = backgrounds[Math.floor(Math.random() * backgrounds.length)];

  if (isOffline && !selected.startsWith('data:')) return getOfflineImage('custom');

  const data = {
    url: selected,
    type: 'custom',
    video: videoCheck(selected),
    photoInfo: {},
  };

  localStorage.setObject('currentBackground', data);
  return data;
}

// Photo pack backgrounds were removed with Marketplace support.
