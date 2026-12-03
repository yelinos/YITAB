import { fetchBingBackgroundCandidates } from './onlineBackgroundSources';
import { logger } from 'utils/logger';
import { local as localStorage } from 'utils/storage';

const BUFFER_KEY = 'onlineBackgroundBuffer';
const BUFFER_SIZE = 3;
const PREVIEW_LIMIT = 15;
const CANDIDATE_LIMIT = 12;

const getBuffer = () => localStorage.getObject(BUFFER_KEY, []);

const setBuffer = (buffer) => {
  localStorage.setObject(BUFFER_KEY, buffer);
};

const isValidItem = (item) => {
  if (!item) return false;
  if (item.provider !== 'bing') return false;
  if (!item.data?.url) return false;
  return true;
};

const pendingImages = [];

const warmCache = (urls) => {
  pendingImages.forEach((img) => {
    img.src = '';
  });
  pendingImages.length = 0;

  if (!urls || !urls.length) return;
  new Set(urls.filter(Boolean)).forEach((url) => {
    const img = new Image();
    img.src = url;
    pendingImages.push(img);
  });
};

const pickRandomItem = (items) => {
  if (!items.length) return null;
  const index = Math.floor(Math.random() * items.length);
  return items[index];
};

const buildBackgroundData = (candidate) => {
  return {
    url: candidate.url,
    type: 'online',
    video: false,
    photoInfo: {
      credit: candidate.credit || 'Online Source',
      link: candidate.sourceUrl || candidate.url,
      previewUrl: candidate.thumbUrl || candidate.url,
    },
  };
};

const fetchNewBackground = async () => {
  const candidates = await fetchBingBackgroundCandidates(CANDIDATE_LIMIT);
  const selected = pickRandomItem(candidates);
  if (!selected) return null;

  return {
    provider: 'bing',
    data: buildBackgroundData(selected),
  };
};

let pendingRefill = null;

const refillBuffer = async () => {
  if (pendingRefill) return pendingRefill;

  pendingRefill = (async () => {
    try {
      let buffer = getBuffer();
      const validItems = buffer.filter(isValidItem);

      if (validItems.length < BUFFER_SIZE) {
        const newItem = await fetchNewBackground();
        if (newItem) {
          buffer = getBuffer();
          const nextBuffer = [...buffer.filter(isValidItem), newItem].slice(-BUFFER_SIZE);
          setBuffer(nextBuffer);
          warmCache([newItem.data.url, newItem.data.photoInfo.previewUrl]);
        } else {
          setBuffer(buffer.filter(isValidItem));
        }
      }
    } catch (error) {
      logger.error('Failed to refill online background buffer', error);
    } finally {
      pendingRefill = null;
    }
  })();

  return pendingRefill;
};

export async function getOnlineBackground() {
  try {
    let buffer = getBuffer().filter(isValidItem);
    const validIndex = buffer.findIndex(isValidItem);

    let selectedItem = null;
    if (validIndex !== -1) {
      selectedItem = buffer[validIndex];
      buffer.splice(validIndex, 1);
      setBuffer(buffer);
    } else {
      selectedItem = await fetchNewBackground();
    }

    refillBuffer();

    return selectedItem ? selectedItem.data : null;
  } catch (error) {
    logger.error('Failed to fetch online background', error);
    return null;
  }
}

export function consumePreparedOnlineBackground(data) {
  setBuffer(getBuffer().filter((item) => item?.data?.url !== data.url));
  return refillBuffer();
}

export const prepareOnlineBackground = () => refillBuffer();

export async function getOnlinePreviews() {
  try {
    const candidates = await fetchBingBackgroundCandidates(PREVIEW_LIMIT);
    return candidates.map((item) => item.thumbUrl || item.url);
  } catch (error) {
    logger.error('Failed to get previews', error);
    return [];
  }
}
