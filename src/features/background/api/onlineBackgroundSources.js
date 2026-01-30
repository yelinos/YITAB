/**
 * @module OnlineBackgroundSources - 在线背景图源适配与候选获取
 *
 * @description 将不同在线图源转为统一的候选结构
 * - 负责从各图源拉取候选图片列表
 * - 统一转换为标准字段,供本地分类模块使用
 *
 * @responsibilities 模块职责
 * - 根据 provider 与分类生成候选列表
 * - 处理各图源返回结构差异与基础字段补齐
 *
 * @input 模块输入
 * - provider: 'bing' | 'unsplash' | '360' | 'domestic'
 * - styleId: 分类 id,用于生成候选关键词
 * - limit: 需要的候选数量
 *
 * @output 模块输出
 * - fetchOnlineBackgroundCandidates(provider, styleId, limit)
 *
 * @dependencies 依赖项
 * - onlineBackgroundCategoryCatalog: 分类关键词与映射
 *
 * @example 使用示例
 * ```
 * const candidates = await fetchOnlineBackgroundCandidates('bing', 'scenery', 12);
 * ```
 */

import { getOnlineBackgroundStyleById } from './onlineBackgroundCategoryCatalog';

const BING_FEED_URL = 'https://peapix.com/bing/feed?country=cn';
const BTSU_API_URL = 'https://api.btstu.cn/sjbz/api.php';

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
    console.warn('Bing 图源获取失败:', error);
    return [];
  }
};

const fetchUnsplashCandidates = async (style, limit) => {
  const query = style?.unsplashQuery || 'wallpaper';
  const width = window.screen.width > 1920 ? window.screen.width : 1920;
  const height = window.screen.height > 1080 ? window.screen.height : 1080;

  return Array.from({ length: limit }).map((_, index) => {
    const randomSeed = Date.now() + Math.random() + index;
    const url = `https://loremflickr.com/${width}/${height}/${encodeURIComponent(query)}?random=${randomSeed}`;
    const thumbUrl = `https://loremflickr.com/320/240/${encodeURIComponent(query)}?random=${randomSeed}`;
    return createCandidate('unsplash', url, {
      thumbUrl,
      width,
      height,
      credit: 'Online Source',
      sourceUrl: 'https://loremflickr.com',
    });
  });
};

const fetchBtstuCandidates = async (provider, style, limit) => {
  const category = style?.btstuCategory || 'fengjing';
  const requests = Array.from({ length: limit }).map(async () => {
    try {
      const response = await fetch(`${BTSU_API_URL}?lx=${category}&format=json`);
      if (!response.ok) return null;
      const data = await response.json();
      if (!data?.imgurl) return null;
      return createCandidate(provider, data.imgurl, {
        credit: `Online (${category})`,
        sourceUrl: data.imgurl,
      });
    } catch (error) {
      console.warn('在线图源获取失败:', error);
      return null;
    }
  });

  const results = await Promise.all(requests);
  const unique = new Map();
  results.filter(Boolean).forEach((candidate) => {
    if (!unique.has(candidate.id)) {
      unique.set(candidate.id, candidate);
    }
  });
  return Array.from(unique.values());
};

export const fetchOnlineBackgroundCandidates = async (provider, styleId, limit = 15) => {
  const style = getOnlineBackgroundStyleById(styleId);

  if (provider === 'bing') {
    return fetchBingCandidates(limit);
  }
  if (provider === 'unsplash') {
    return fetchUnsplashCandidates(style, limit);
  }
  if (provider === '360') {
    return fetchBtstuCandidates('360', style, limit);
  }
  if (provider === 'domestic') {
    return fetchBtstuCandidates('domestic', style, limit);
  }
  return [];
};
