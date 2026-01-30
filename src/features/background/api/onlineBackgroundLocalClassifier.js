/**
 * @module OnlineBackgroundLocalClassifier - 在线背景本地模型分类与筛选
 *
 * @description 基于本地模型对在线图片进行分类与质量筛选
 * - 使用零样本图像分类模型在浏览器内完成推理
 * - 按最低分辨率与横屏比例筛选背景候选
 * - 结果缓存到 localStorage,减少重复推理
 *
 * @responsibilities 模块职责
 * - 懒加载模型并执行零样本图像分类
 * - 对候选图片进行分辨率与比例过滤
 * - 对分类结果进行缓存与复用
 *
 * @input 模块输入
 * - 候选图片列表: `{ id, provider, url, thumbUrl, width, height, credit, sourceUrl }[]`
 * - 分类目标: `targetStyleId`
 * - 过滤条件: `minimumResolution`, `minimumScore`
 *
 * @output 模块输出
 * - `classifyOnlineBackgroundCandidates(...)` 返回通过筛选的候选列表
 *
 * @dependencies 依赖项
 * - @xenova/transformers: 本地模型推理
 * - onlineBackgroundCategoryCatalog: 分类标签与映射
 *
 * @example 使用示例
 * ```
 * const results = await classifyOnlineBackgroundCandidates(candidates, {
 *   targetStyleId: 'scenery',
 *   minimumResolution: 1080,
 * });
 * ```
 */

import {
  getOnlineBackgroundClassificationLabels,
  getOnlineBackgroundClassificationLabelMap,
} from './onlineBackgroundCategoryCatalog';

const MODEL_ID = 'Xenova/clip-vit-base-patch32';
const MODEL_VERSION = 'clip-vit-base-patch32-quantized-v2';
const LOCAL_MODEL_BASE_PATH = '/models/';
const LOCAL_ONNX_WASM_BASE_PATH = '/onnx/';
const DEFAULT_MINIMUM_SCORE = 0.24;
const RELAXED_MINIMUM_SCORE = 0.14;
const ASPECT_RATIO_MIN = 1.2;
const ASPECT_RATIO_MAX = 2.2;
const CLASSIFICATION_CACHE_KEY = 'onlineBackgroundClassificationCache';
const CLASSIFICATION_CACHE_LIMIT = 180;
const HYPOTHESIS_TEMPLATE = 'This is a high quality background photo of {}';
let transformersModulePromise = null;
let classifierPromise = null;

const loadTransformersModule = async () => {
  if (!transformersModulePromise) {
    transformersModulePromise = import('@xenova/transformers');
  }
  return transformersModulePromise;
};

const configureLocalModelEnvironment = (env) => {
  // 只允许本地模型文件，避免运行时联网拉取。
  env.allowRemoteModels = false;
  env.allowLocalModels = true;
  env.localModelPath = LOCAL_MODEL_BASE_PATH;
  env.useBrowserCache = true;

  // 扩展页默认不是跨域隔离环境，WebAssembly 多线程会失败，强制单线程确保可用。
  if (env?.backends?.onnx?.wasm) {
    env.backends.onnx.wasm.numThreads = 1;
    env.backends.onnx.wasm.proxy = false;
    // 将 onnx wasm 文件指向本地静态资源目录，保证离线可用。
    env.backends.onnx.wasm.wasmPaths = LOCAL_ONNX_WASM_BASE_PATH;
  }
};

const loadOnlineBackgroundClassifier = async () => {
  if (!classifierPromise) {
    classifierPromise = (async () => {
      const { pipeline, env } = await loadTransformersModule();
      configureLocalModelEnvironment(env);
      return pipeline('zero-shot-image-classification', MODEL_ID, {
        quantized: true,
        local_files_only: true,
      });
    })();
  }
  try {
    return await classifierPromise;
  } catch (error) {
    classifierPromise = null;
    throw error;
  }
};

const createEmptyCache = () => ({
  version: MODEL_VERSION,
  order: [],
  items: {},
});

const readClassificationCache = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(CLASSIFICATION_CACHE_KEY) || 'null');
    if (!stored || stored.version !== MODEL_VERSION || !stored.items) {
      return createEmptyCache();
    }
    return stored;
  } catch {
    return createEmptyCache();
  }
};

const writeClassificationCache = (cache) => {
  localStorage.setItem(CLASSIFICATION_CACHE_KEY, JSON.stringify(cache));
};

const hashStringToCompactId = (value) => {
  let hash = 5381;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 33) ^ value.charCodeAt(i);
  }
  return Math.abs(hash).toString(36);
};

const buildCandidateCacheKey = (candidate) => {
  const raw = `${candidate.provider || 'unknown'}|${candidate.id || candidate.url}`;
  return hashStringToCompactId(raw);
};

const isAspectRatioValid = (width, height) => {
  if (!width || !height) return false;
  const ratio = width >= height ? width / height : height / width;
  return ratio >= ASPECT_RATIO_MIN && ratio <= ASPECT_RATIO_MAX;
};

const isResolutionValid = (width, height, minimumResolution) => {
  if (!width || !height) return false;
  const shorterSide = Math.min(width, height);
  return shorterSide >= minimumResolution;
};

const updateClassificationCache = (cache, cacheKey, value) => {
  cache.items[cacheKey] = value;
  cache.order = [cacheKey, ...cache.order.filter((item) => item !== cacheKey)];
  if (cache.order.length > CLASSIFICATION_CACHE_LIMIT) {
    const removed = cache.order.splice(CLASSIFICATION_CACHE_LIMIT);
    removed.forEach((key) => {
      delete cache.items[key];
    });
  }
  writeClassificationCache(cache);
};

const classifyCandidateWithModel = async (candidate, labels, labelMap, targetStyleId) => {
  const classifier = await loadOnlineBackgroundClassifier();
  const { RawImage } = await loadTransformersModule();
  const rawImage = await RawImage.read(candidate.url);

  const results = await classifier(rawImage, labels, {
    hypothesis_template: HYPOTHESIS_TEMPLATE,
  });

  let bestCategoryId = null;
  let bestScore = 0;
  const styleScores = {};

  results.forEach((result) => {
    const categoryId = labelMap[result.label];
    if (!categoryId) return;
    if (result.score > bestScore) {
      bestScore = result.score;
      bestCategoryId = categoryId;
    }
    const previousScore = styleScores[categoryId] || 0;
    if (result.score > previousScore) {
      styleScores[categoryId] = result.score;
    }
  });

  const targetScore = styleScores[targetStyleId] || 0;

  return {
    categoryId: bestCategoryId,
    score: bestScore,
    targetScore,
    styleScores,
    width: rawImage.width,
    height: rawImage.height,
  };
};

const buildQualityScore = (width, height, score) => {
  const areaScore = width * height;
  return areaScore + Math.round(score * 1000);
};

const resolveCachedClassification = (cacheKey, cache) => {
  const cached = cache.items[cacheKey];
  if (!cached) return null;
  return cached;
};

const resolveTargetMatchScore = (classification, targetStyleId) => {
  if (!classification) return 0;
  if (
    classification.styleScores &&
    Number.isFinite(classification.styleScores[targetStyleId])
  ) {
    return classification.styleScores[targetStyleId];
  }
  if (Number.isFinite(classification.targetScore)) {
    return classification.targetScore;
  }
  if (classification.categoryId === targetStyleId && Number.isFinite(classification.score)) {
    return classification.score;
  }
  return 0;
};

const shouldIncludeCandidate = ({
  classification,
  targetStyleId,
  minimumScore,
  minimumResolution,
  matchScore,
}) => {
  if (!classification) return false;
  const resolvedMatchScore = Number.isFinite(matchScore)
    ? matchScore
    : resolveTargetMatchScore(classification, targetStyleId);
  if (resolvedMatchScore < minimumScore) return false;
  if (!isResolutionValid(classification.width, classification.height, minimumResolution)) return false;
  if (!isAspectRatioValid(classification.width, classification.height)) return false;
  return true;
};

const enrichCandidateWithClassification = (candidate, classification, matchScore) => {
  const resolvedMatchScore = Number.isFinite(matchScore)
    ? matchScore
    : resolveTargetMatchScore(classification, classification.categoryId);
  return {
    ...candidate,
    width: classification.width,
    height: classification.height,
    classification: {
      categoryId: classification.categoryId,
      score: classification.score,
      targetScore: resolvedMatchScore,
    },
    qualityScore: buildQualityScore(
      classification.width,
      classification.height,
      resolvedMatchScore,
    ),
  };
};

const classifyCandidate = async (
  candidate,
  {
    targetStyleId,
    minimumResolution,
    minimumScore,
    labels,
    labelMap,
    cache,
  },
) => {
  const cacheKey = buildCandidateCacheKey(candidate);
  const cached = resolveCachedClassification(cacheKey, cache);

  let classification = cached;
  if (!classification) {
    try {
      classification = await classifyCandidateWithModel(candidate, labels, labelMap, targetStyleId);
      updateClassificationCache(cache, cacheKey, classification);
    } catch (error) {
      console.warn('在线背景分类失败:', error);
      return null;
    }
  }

  const matchScore = resolveTargetMatchScore(classification, targetStyleId);
  if (
    !shouldIncludeCandidate({
      classification,
      targetStyleId,
      minimumScore,
      minimumResolution,
      matchScore,
    })
  ) {
    return null;
  }

  return enrichCandidateWithClassification(candidate, classification, matchScore);
};

const sortByQuality = (items) => {
  return [...items].sort((a, b) => b.qualityScore - a.qualityScore);
};

const resolveMinimumScore = (minimumScore) => {
  if (Number.isFinite(minimumScore) && minimumScore >= 0) {
    return minimumScore;
  }
  return DEFAULT_MINIMUM_SCORE;
};

export const classifyOnlineBackgroundCandidates = async (
  candidates,
  {
    targetStyleId,
    minimumResolution,
    minimumScore,
    maxResults = 15,
  } = {},
) => {
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return [];
  }
  if (!targetStyleId || !minimumResolution) {
    return [];
  }

  const resolvedMinimumScore = resolveMinimumScore(minimumScore);
  const labels = getOnlineBackgroundClassificationLabels();
  const labelMap = getOnlineBackgroundClassificationLabelMap();
  const cache = readClassificationCache();
  const shouldFallbackToRelaxedScore = !Number.isFinite(minimumScore);

  const classifyWithScore = async (score) => {
    const results = [];
    for (const candidate of candidates) {
      const classified = await classifyCandidate(candidate, {
        targetStyleId,
        minimumResolution,
        minimumScore: score,
        labels,
        labelMap,
        cache,
      });
      if (classified) {
        results.push(classified);
        if (results.length >= maxResults) {
          break;
        }
      }
    }
    return sortByQuality(results);
  };

  const initialResults = await classifyWithScore(resolvedMinimumScore);
  if (
    !initialResults.length &&
    shouldFallbackToRelaxedScore &&
    resolvedMinimumScore > RELAXED_MINIMUM_SCORE
  ) {
    return classifyWithScore(RELAXED_MINIMUM_SCORE);
  }

  return initialResults;
};
