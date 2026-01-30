import {
  getStoredOnlineBackgroundMinimumResolution,
  getStoredOnlineBackgroundStyleId,
  resolveOnlineBackgroundMinimumResolution,
  resolveOnlineBackgroundStyleId,
} from './onlineBackgroundCategoryCatalog';
import { classifyOnlineBackgroundCandidates } from './onlineBackgroundLocalClassifier';
import { fetchOnlineBackgroundCandidates } from './onlineBackgroundSources';

const BUFFER_KEY = 'onlineBackgroundBuffer';
const BUFFER_SIZE = 3;
const PREVIEW_LIMIT = 15;
const CANDIDATE_LIMIT = 18;
const RELAXED_MINIMUM_SCORE = 0.14;

const getBuffer = () => {
  try {
    return JSON.parse(localStorage.getItem(BUFFER_KEY) || '[]');
  } catch {
    return [];
  }
};

const setBuffer = (buffer) => {
  localStorage.setItem(BUFFER_KEY, JSON.stringify(buffer));
};

const isValidItem = (item, provider, styleId, minimumResolution) => {
  if (!item) return false;
  if (item.provider !== provider) return false;
  if (item.styleId !== styleId) return false;
  if (item.minimumResolution !== minimumResolution) return false;
  return true;
};

const warmCache = (urls) => {
  if (!urls || !urls.length) return;
  urls.forEach((url) => {
    const img = new Image();
    img.src = url;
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
    },
  };
};

const fetchClassifiedCandidates = async (
  provider,
  styleId,
  minimumResolution,
  minimumScore,
  maxResults,
) => {
  const candidates = await fetchOnlineBackgroundCandidates(provider, styleId, CANDIDATE_LIMIT);
  return classifyOnlineBackgroundCandidates(candidates, {
    targetStyleId: styleId,
    minimumResolution,
    minimumScore,
    maxResults,
  });
};

const fetchNewBackground = async (provider, styleId, minimumResolution) => {
  let classified = await fetchClassifiedCandidates(
    provider,
    styleId,
    minimumResolution,
    undefined,
    BUFFER_SIZE,
  );

  if (!classified.length) {
    classified = await fetchClassifiedCandidates(
      provider,
      styleId,
      minimumResolution,
      RELAXED_MINIMUM_SCORE,
      BUFFER_SIZE,
    );
  }

  const selected = pickRandomItem(classified);
  if (!selected) return null;

  return {
    provider,
    styleId,
    minimumResolution,
    data: buildBackgroundData(selected),
    candidate: selected,
  };
};

const refillBuffer = async (provider, styleId, minimumResolution) => {
  Promise.resolve().then(async () => {
    let buffer = getBuffer();
    const validItems = buffer.filter((item) => isValidItem(item, provider, styleId, minimumResolution));

    if (validItems.length < BUFFER_SIZE) {
      const newItem = await fetchNewBackground(provider, styleId, minimumResolution);
      if (newItem) {
        buffer = getBuffer();
        buffer.push(newItem);
        setBuffer(buffer);
        warmCache([newItem.data.url]);
      }
    }
  });
};

export async function getOnlineBackground(provider) {
  try {
    const styleId = getStoredOnlineBackgroundStyleId();
    const minimumResolution = getStoredOnlineBackgroundMinimumResolution();

    let buffer = getBuffer();
    const validIndex = buffer.findIndex((item) =>
      isValidItem(item, provider, styleId, minimumResolution),
    );

    let selectedItem = null;
    if (validIndex !== -1) {
      selectedItem = buffer[validIndex];
      buffer.splice(validIndex, 1);
      setBuffer(buffer);
    } else {
      selectedItem = await fetchNewBackground(provider, styleId, minimumResolution);
    }

    refillBuffer(provider, styleId, minimumResolution);

    return selectedItem ? selectedItem.data : null;
  } catch (error) {
    console.error('Failed to fetch online background', error);
    return null;
  }
}

export async function getOnlinePreviews(provider, styleId, minimumResolution) {
  try {
    const resolvedStyleId = resolveOnlineBackgroundStyleId(
      styleId || getStoredOnlineBackgroundStyleId(),
    );
    const resolvedMinimumResolution = resolveOnlineBackgroundMinimumResolution(
      minimumResolution || getStoredOnlineBackgroundMinimumResolution(),
    );

    const classified = await fetchClassifiedCandidates(
      provider,
      resolvedStyleId,
      resolvedMinimumResolution,
      undefined,
      PREVIEW_LIMIT,
    );

    return classified.map((item) => item.thumbUrl || item.url);
  } catch (error) {
    console.error('Failed to get previews', error);
    return [];
  }
}
