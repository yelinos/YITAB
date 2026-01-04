import { getOfflineImage } from './offlineImage';
import { randomColourStyleBuilder } from './randomColour';
import videoCheck from './videoCheck';
import { getOnlineBackground } from './onlineBackground';

const parseJSON = (key, fallback = null) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
};

const COLOUR_MODES = ['custom', 'random_colour', 'random_gradient'];

const resolveBackgroundType = () => {
  const storedType = localStorage.getItem('backgroundType');

  if (storedType === 'random_colour' || storedType === 'random_gradient') {
    localStorage.setItem('backgroundType', 'colour');
    localStorage.setItem('backgroundColourMode', storedType);
    return 'colour';
  }

  if (!storedType || storedType === 'photo_pack') {
    localStorage.setItem('backgroundType', 'custom');
    return 'custom';
  }

  if (storedType === 'colour' && !COLOUR_MODES.includes(localStorage.getItem('backgroundColourMode'))) {
    localStorage.setItem('backgroundColourMode', 'custom');
  }

  return storedType;
};

const getColourMode = () => {
  const storedMode = localStorage.getItem('backgroundColourMode');
  if (COLOUR_MODES.includes(storedMode)) {
    return storedMode;
  }

  localStorage.setItem('backgroundColourMode', 'custom');
  return 'custom';
};

/**
 * Gets background data based on current configuration
 */
export async function getBackgroundData() {
  if (localStorage.getItem('offlineMode') !== 'true') {
    localStorage.setItem('offlineMode', 'true');
  }
  const isOffline = true;

  const type = resolveBackgroundType();

  switch (type) {
    case 'colour':
      return getColourBackground();

    case 'custom':
      return getCustomBackground(isOffline);

    case 'online':
      const provider = localStorage.getItem('backgroundOnlineProvider') || 'bing';
      return await getOnlineBackground(provider);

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
    style: `background: ${localStorage.getItem('customBackgroundColour') || 'rgb(0,0,0)'}`,
  };
}

/**
 * Gets custom background
 */
function getCustomBackground(isOffline) {
  const backgrounds = parseJSON('customBackground', []);

  if (backgrounds.length === 0) return getOfflineImage('custom');

  const selected = backgrounds[Math.floor(Math.random() * backgrounds.length)];

  if (isOffline && !selected.startsWith('data:')) return getOfflineImage('custom');

  const data = {
    url: selected,
    type: 'custom',
    video: videoCheck(selected),
    photoInfo: {},
  };

  localStorage.setItem('currentBackground', JSON.stringify(data));
  return data;
}

// Photo pack backgrounds were removed with Marketplace support.
