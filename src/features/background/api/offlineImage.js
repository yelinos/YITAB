import offlineImages from '../offline_images.json';

export const OFFLINE_IMAGE_HIDDEN_KEY = 'offlineBackgroundHidden';

export const getOfflineImageIds = () => {
  const ids = Object.values(offlineImages)
    .flatMap((entry) => (Array.isArray(entry?.photo) ? entry.photo : []))
    .filter((id) => typeof id !== 'undefined' && id !== null);
  return [...new Set(ids)];
};

export const getHiddenOfflineImageIds = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(OFFLINE_IMAGE_HIDDEN_KEY));
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
};

const getAvailableOfflineImageIds = () => {
  const hidden = new Set(getHiddenOfflineImageIds());
  return getOfflineImageIds().filter((id) => !hidden.has(id));
};

/**
 * Gets a random offline image from the bundled collection
 * @param {string} type - The background type (for storage)
 * @returns {object} Background data object with offline image
 */
export function getOfflineImage(type) {
  const availableImages = getAvailableOfflineImageIds();
  if (availableImages.length === 0) {
    const object = {
      type,
      style: 'background: #000',
      photoInfo: {},
    };
    localStorage.setItem('currentBackground', JSON.stringify(object));
    return object;
  }

  const randomImage = availableImages[Math.floor(Math.random() * availableImages.length)];

  const object = {
    url: `src/assets/offline-images/${randomImage}.png`,
    type,
    photoInfo: {},
  };

  localStorage.setItem('currentBackground', JSON.stringify(object));
  return object;
}
