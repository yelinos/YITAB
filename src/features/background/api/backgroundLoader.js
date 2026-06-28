import { getOfflineImage } from './offlineImage';
import { randomColourStyleBuilder } from './randomColour';
import videoCheck from './videoCheck';
import { local as localStorage } from 'utils/storage';

const COLOUR_MODES = ['custom', 'random_colour', 'random_gradient'];

const resolveBackgroundType = () => {
  const storedType = localStorage.get('backgroundType');
  if (!storedType || storedType === 'photo_pack') return 'custom';
  if (storedType === 'random_colour' || storedType === 'random_gradient') return 'colour';
  return storedType;
};

const getColourMode = () => {
  const storedMode = localStorage.get('backgroundColourMode');
  if (COLOUR_MODES.includes(storedMode)) return storedMode;
  return 'custom';
};

const migrateLegacyBackgroundSettings = () => {
  const storedType = localStorage.get('backgroundType');

  if (storedType === 'random_colour' || storedType === 'random_gradient') {
    localStorage.set('backgroundType', 'colour');
    localStorage.set('backgroundColourMode', storedType);
  } else if (!storedType || storedType === 'photo_pack') {
    localStorage.set('backgroundType', 'custom');
  }

  if (localStorage.get('backgroundType') === 'colour' && !COLOUR_MODES.includes(localStorage.get('backgroundColourMode'))) {
    localStorage.set('backgroundColourMode', 'custom');
  }

  if (!COLOUR_MODES.includes(localStorage.get('backgroundColourMode'))) {
    localStorage.set('backgroundColourMode', 'custom');
  }
};

migrateLegacyBackgroundSettings();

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
