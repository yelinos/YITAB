import offlineImages from '../offline_images.json';
import { local as localStorage } from 'utils/storage';

export const OFFLINE_IMAGE_HIDDEN_KEY = 'offlineBackgroundHidden';

export const getOfflineImageIds = () => {
  const ids = Object.values(offlineImages)
    .flatMap((entry) => (Array.isArray(entry?.photo) ? entry.photo : []))
    .filter((id) => typeof id !== 'undefined' && id !== null);
  return [...new Set(ids)];
};

export const getHiddenOfflineImageIds = () => {
  const stored = localStorage.getObject(OFFLINE_IMAGE_HIDDEN_KEY, []);
  return Array.isArray(stored) ? stored : [];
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
    localStorage.setObject('currentBackground', object);
    return object;
  }

  const randomImage = availableImages[Math.floor(Math.random() * availableImages.length)];

  const object = {
    url: `/offline-images/${randomImage}.png`,
    type,
    photoInfo: {},
  };

  localStorage.setObject('currentBackground', object);
  return object;
}
