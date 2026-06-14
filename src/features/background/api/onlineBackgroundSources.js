/**
 * @module OnlineBackgroundSources - Bing 在线背景图源获取
 *
 * @description 在线背景只保留 Bing 图源，负责将 Bing 返回结果转为统一结构。
 */

import { logger } from 'utils/logger';
import { BING_FEED_URL } from 'config/urls';

const normalizeUrl = (url) => {
  if (!url) return '';
  return url.replace('http://', 'https://');
};

const hashStringToCompactId = (value) => {
  let hash = 5381;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 33) ^ value.charCodeAt(i);
  }
  return Math.abs(hash).toString(36);
};

const createCandidate = (provider, url, payload = {}) => {
  const normalizedUrl = normalizeUrl(url);
  return {
    id: payload.id || hashStringToCompactId(normalizedUrl),
    provider,
    url: normalizedUrl,
    thumbUrl: payload.thumbUrl ? normalizeUrl(payload.thumbUrl) : normalizedUrl,
    width: payload.width,
    height: payload.height,
    credit: payload.credit,
    sourceUrl: payload.sourceUrl || normalizedUrl,
  };
};

const shuffleArray = (items) => {
  const array = [...items];
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
};

const fetchBingCandidates = async (limit) => {
  try {
    const response = await fetch(BING_FEED_URL);
    if (!response.ok) {
      return [];
    }
    const data = await response.json();
    if (!Array.isArray(data)) {
      return [];
    }

    const shuffled = shuffleArray(data).slice(0, limit);
    return shuffled
      .map((item) =>
        createCandidate('bing', item.fullUrl || item.imageUrl, {
          thumbUrl: item.imageUrl,
          credit: item.copyright || 'Bing Wallpaper',
          sourceUrl: item.copyrightLink || 'https://www.bing.com',
        }),
      )
      .filter((candidate) => candidate.url);
  } catch (error) {
    logger.warn('Bing 图源获取失败:', error);
    return [];
  }
};

export const fetchBingBackgroundCandidates = async (limit = 15) => {
  return fetchBingCandidates(limit);
};
