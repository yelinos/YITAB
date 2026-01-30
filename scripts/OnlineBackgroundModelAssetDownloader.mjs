/**
 * @module OnlineBackgroundModelAssetDownloader - 在线背景模型资源预下载脚本
 *
 * @description 将在线背景本地分类所需的模型文件与运行时 wasm 文件预下载到 public 目录
 * - 让模型在构建时被打包进入扩展或静态资源
 * - 运行时不再依赖网络拉取模型
 *
 * @responsibilities 模块职责
 * - 下载 CLIP 模型的必需文件到 public/models
 * - 复制 ONNX Runtime wasm 文件到 public/onnx
 * - 仅在文件缺失时下载，避免重复拉取
 *
 * @input 模块输入
 * - Hugging Face 模型仓库: Xenova/clip-vit-base-patch32
 * - 模型文件清单与本地目标目录
 *
 * @output 模块输出
 * - public/models/Xenova/clip-vit-base-patch32/...
 * - public/onnx/ort-wasm*.wasm
 *
 * @dependencies 依赖项
 * - Node.js 内置模块: fs, path, stream
 * - undici: ProxyAgent (支持代理下载)
 * - Hugging Face 远程模型文件
 *
 * @example 使用示例
 * ```
 * node scripts/OnlineBackgroundModelAssetDownloader.mjs
 * ```
 */

import fs from 'node:fs';
import { promises as fsPromises } from 'node:fs';
import dns from 'node:dns';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { ProxyAgent } from 'undici';

const MODEL_ID = 'Xenova/clip-vit-base-patch32';
const MODEL_REVISION = 'main';
const MODEL_FILE_LIST = [
  'config.json',
  'preprocessor_config.json',
  'tokenizer.json',
  'tokenizer_config.json',
  'merges.txt',
  'vocab.json',
  'special_tokens_map.json',
  'onnx/model_quantized.onnx',
];
const DEFAULT_ONLINE_BACKGROUND_MODEL_ASSET_ENDPOINT = 'https://huggingface.co';
const DEFAULT_ONLINE_BACKGROUND_MODEL_DOWNLOAD_TIMEOUT_IN_MILLISECONDS = 20000;
const DEFAULT_ONLINE_BACKGROUND_MODEL_DOWNLOAD_MAX_RETRY_COUNT = 3;
const DEFAULT_ONLINE_BACKGROUND_MODEL_DOWNLOAD_RETRY_DELAY_IN_MILLISECONDS = 1200;
const MAXIMUM_ONLINE_BACKGROUND_MODEL_DOWNLOAD_RETRY_DELAY_IN_MILLISECONDS = 12000;
const DEFAULT_ONLINE_BACKGROUND_MODEL_FORCE_IPV4 = false;

/**
 * 【一句话功能描述】
 * 从环境变量中读取布尔值配置,用于开关 IPv4 优先或其他特性。
 *
 * 【功能说明】
 * - 支持 true/false/1/0/yes/no 等常见写法。
 * - 无效值会回退到默认值。
 *
 * 【为什么需要这个函数】
 * - 环境变量都是字符串,需要统一解析逻辑。
 * - 避免随手写错导致脚本行为不确定。
 *
 * @param {string} variableName - 环境变量名称
 * @param {boolean} defaultValue - 默认布尔值
 * @returns {boolean} 解析后的布尔值
 */
const parseBooleanFromEnvironmentVariable = (variableName, defaultValue) => {
  const rawValue = (process.env[variableName] ?? '').trim().toLowerCase();
  if (!rawValue) return defaultValue;
  if (['true', '1', 'yes', 'y', 'on'].includes(rawValue)) return true;
  if (['false', '0', 'no', 'n', 'off'].includes(rawValue)) return false;
  return defaultValue;
};

/**
 * 【一句话功能描述】
 * 从环境变量中读取正整数配置,用于控制下载超时和重试次数。
 *
 * 【功能说明】
 * - 只接受大于 0 的整数,避免无效配置让脚本异常。
 * - 如果读取失败或内容不是数字,就使用默认值。
 *
 * 【为什么需要这个函数】
 * - 不同网络环境需要不同的超时与重试策略。
 * - 统一解析逻辑可以减少重复代码与人为错误。
 *
 * @param {string} variableName - 环境变量名称,例如 ONLINE_BACKGROUND_MODEL_DOWNLOAD_TIMEOUT_IN_MILLISECONDS
 * @param {number} defaultValue - 当环境变量无效时使用的默认值
 * @returns {number} 解析后的正整数配置
 */
const parsePositiveIntegerFromEnvironmentVariable = (variableName, defaultValue) => {
  const rawValue = process.env[variableName];
  const parsedValue = Number.parseInt(rawValue ?? '', 10);
  if (Number.isFinite(parsedValue) && parsedValue > 0) {
    return parsedValue;
  }
  return defaultValue;
};

/**
 * 【一句话功能描述】
 * 解析在线背景模型的下载基地址,支持环境变量覆盖。
 *
 * 【功能说明】
 * - 如果设置了 ONLINE_BACKGROUND_MODEL_ASSET_BASE_URL,直接使用它作为完整基地址。
 * - 如果设置了 HF_ENDPOINT 或 HUGGING_FACE_ENDPOINT,就把它当作镜像入口再拼接模型路径。
 * - 都未设置时回退到 Hugging Face 官方地址。
 *
 * 【为什么需要这个函数】
 * - 部分网络环境无法直接访问 Hugging Face。
 * - 通过环境变量可以快速切换镜像或内网地址,提升构建稳定性。
 *
 * @returns {{ baseUrl: string, source: string }} baseUrl 为规范化后的下载基地址,source 为来源说明
 */
const resolveOnlineBackgroundModelAssetBaseUrl = () => {
  const directBaseUrl = (process.env.ONLINE_BACKGROUND_MODEL_ASSET_BASE_URL ?? '').trim();
  if (directBaseUrl) {
    return {
      baseUrl: directBaseUrl.endsWith('/') ? directBaseUrl : `${directBaseUrl}/`,
      source: 'ONLINE_BACKGROUND_MODEL_ASSET_BASE_URL',
    };
  }

  const endpointFromEnvironment = (process.env.HF_ENDPOINT ?? process.env.HUGGING_FACE_ENDPOINT ?? '').trim();
  if (endpointFromEnvironment) {
    const normalizedEndpoint = endpointFromEnvironment.replace(/\/+$/, '');
    return {
      baseUrl: `${normalizedEndpoint}/${MODEL_ID}/resolve/${MODEL_REVISION}/`,
      source: process.env.HF_ENDPOINT ? 'HF_ENDPOINT' : 'HUGGING_FACE_ENDPOINT',
    };
  }

  return {
    baseUrl: `${DEFAULT_ONLINE_BACKGROUND_MODEL_ASSET_ENDPOINT}/${MODEL_ID}/resolve/${MODEL_REVISION}/`,
    source: 'default',
  };
};

/**
 * 【一句话功能描述】
 * 解析下载代理地址,用于让 Node 端 fetch 走系统代理。
 *
 * 【功能说明】
 * - 优先读取 HTTPS_PROXY,其次 HTTP_PROXY。
 * - 空值时返回 null,表示不启用代理。
 *
 * 【为什么需要这个函数】
 * - Node 的 fetch 不会自动读取系统代理。
 * - 通过显式代理可避免连接被重置或被墙。
 *
 * @returns {string | null} 代理地址或 null
 */
const resolveOnlineBackgroundModelProxyUrl = () => {
  const proxyUrl = (process.env.HTTPS_PROXY ?? process.env.HTTP_PROXY ?? '').trim();
  if (!proxyUrl) return null;
  return proxyUrl;
};

/**
 * 【一句话功能描述】
 * 创建代理调度器,让下载请求走指定代理。
 *
 * 【功能说明】
 * - 使用 undici ProxyAgent 接管请求。
 * - 没有代理配置时返回 null。
 *
 * 【为什么需要这个函数】
 * - 避免每次下载重复创建代理实例。
 * - 统一管理下载使用的网络出口。
 *
 * @param {string | null} proxyUrl - 代理地址
 * @returns {ProxyAgent | null} 代理调度器
 */
const createOnlineBackgroundModelDownloadDispatcher = (proxyUrl) => {
  if (!proxyUrl) return null;
  return new ProxyAgent(proxyUrl);
};

const ONLINE_BACKGROUND_MODEL_DOWNLOAD_TIMEOUT_IN_MILLISECONDS = parsePositiveIntegerFromEnvironmentVariable(
  'ONLINE_BACKGROUND_MODEL_DOWNLOAD_TIMEOUT_IN_MILLISECONDS',
  DEFAULT_ONLINE_BACKGROUND_MODEL_DOWNLOAD_TIMEOUT_IN_MILLISECONDS,
);
const ONLINE_BACKGROUND_MODEL_DOWNLOAD_MAX_RETRY_COUNT = parsePositiveIntegerFromEnvironmentVariable(
  'ONLINE_BACKGROUND_MODEL_DOWNLOAD_MAX_RETRY_COUNT',
  DEFAULT_ONLINE_BACKGROUND_MODEL_DOWNLOAD_MAX_RETRY_COUNT,
);
const ONLINE_BACKGROUND_MODEL_DOWNLOAD_RETRY_DELAY_IN_MILLISECONDS = parsePositiveIntegerFromEnvironmentVariable(
  'ONLINE_BACKGROUND_MODEL_DOWNLOAD_RETRY_DELAY_IN_MILLISECONDS',
  DEFAULT_ONLINE_BACKGROUND_MODEL_DOWNLOAD_RETRY_DELAY_IN_MILLISECONDS,
);
const ONLINE_BACKGROUND_MODEL_FORCE_IPV4 = parseBooleanFromEnvironmentVariable(
  'ONLINE_BACKGROUND_MODEL_FORCE_IPV4',
  DEFAULT_ONLINE_BACKGROUND_MODEL_FORCE_IPV4,
);
const ONLINE_BACKGROUND_MODEL_DOWNLOAD_MAX_ATTEMPT_COUNT =
  ONLINE_BACKGROUND_MODEL_DOWNLOAD_MAX_RETRY_COUNT + 1;
const {
  baseUrl: ONLINE_BACKGROUND_MODEL_ASSET_BASE_URL,
  source: ONLINE_BACKGROUND_MODEL_ASSET_BASE_URL_SOURCE,
} = resolveOnlineBackgroundModelAssetBaseUrl();
const ONLINE_BACKGROUND_MODEL_PROXY_URL = resolveOnlineBackgroundModelProxyUrl();
const ONLINE_BACKGROUND_MODEL_DOWNLOAD_DISPATCHER =
  createOnlineBackgroundModelDownloadDispatcher(ONLINE_BACKGROUND_MODEL_PROXY_URL);

const PROJECT_ROOT = process.cwd();
const PUBLIC_DIR = path.join(PROJECT_ROOT, 'public');
const MODEL_TARGET_ROOT = path.join(PUBLIC_DIR, 'models', MODEL_ID);
const ONNX_WASM_SOURCE_DIR = path.join(
  PROJECT_ROOT,
  'node_modules',
  '@xenova',
  'transformers',
  'dist',
);
const ONNX_WASM_TARGET_DIR = path.join(PUBLIC_DIR, 'onnx');

if (ONLINE_BACKGROUND_MODEL_FORCE_IPV4) {
  dns.setDefaultResultOrder('ipv4first');
}

/**
 * 确保目录存在，如果不存在就创建。
 *
 * @param {string} directoryPath - 需要保证存在的目录路径
 */
const ensureDirectoryExists = async (directoryPath) => {
  await fsPromises.mkdir(directoryPath, { recursive: true });
};

/**
 * 【一句话功能描述】
 * 带超时控制地请求远程文件,防止网络卡住导致脚本一直等待。
 *
 * 【功能说明】
 * - 使用 AbortController 实现超时中断。
 * - 无论成功或失败都会清理定时器,避免资源泄漏。
 *
 * 【为什么需要这个函数】
 * - 远程下载可能因为网络问题无限挂起。
 * - 构建脚本需要可预期的完成时间。
 *
 * @param {string} remoteUrl - 远程文件地址
 * @param {number} timeoutInMilliseconds - 超时时间(毫秒)
 * @returns {Promise<Response>} fetch 返回的响应对象
 */
const fetchRemoteFileWithTimeout = async (remoteUrl, timeoutInMilliseconds) => {
  const abortController = new AbortController();
  const timeoutId = setTimeout(() => {
    abortController.abort();
  }, timeoutInMilliseconds);

  const fetchOptions = { signal: abortController.signal };
  if (ONLINE_BACKGROUND_MODEL_DOWNLOAD_DISPATCHER) {
    fetchOptions.dispatcher = ONLINE_BACKGROUND_MODEL_DOWNLOAD_DISPATCHER;
  }

  try {
    return await fetch(remoteUrl, fetchOptions);
  } finally {
    clearTimeout(timeoutId);
  }
};

/**
 * 【一句话功能描述】
 * 判断下载错误是否适合重试,避免无意义的重复请求。
 *
 * 【功能说明】
 * - 网络中断、超时、DNS 问题视为可重试。
 * - 429/408/5xx 等服务端错误视为可重试。
 * - 明确的权限/磁盘错误视为不可重试。
 *
 * 【为什么需要这个函数】
 * - 提升构建稳定性,避免偶发网络问题导致失败。
 * - 防止对不可恢复错误进行无意义重试。
 *
 * @param {Error} error - 下载过程中捕获的错误
 * @returns {boolean} 是否应该重试
 */
const isRetryableDownloadError = (error) => {
  if (!error) return false;

  if (error.name === 'AbortError') {
    return true;
  }

  if (error.isBodyMissing) {
    return true;
  }

  if (typeof error.httpStatus === 'number') {
    if ([408, 425, 429].includes(error.httpStatus)) {
      return true;
    }
    return error.httpStatus >= 500 && error.httpStatus <= 599;
  }

  const errorCode = error.code || error.cause?.code;
  if (typeof errorCode === 'string') {
    const retryableNetworkErrorCodes = new Set([
      'ECONNRESET',
      'ETIMEDOUT',
      'ENOTFOUND',
      'EAI_AGAIN',
      'ECONNREFUSED',
      'EHOSTUNREACH',
      'ENETUNREACH',
    ]);
    if (retryableNetworkErrorCodes.has(errorCode)) {
      return true;
    }

    const nonRetryableFileSystemErrorCodes = new Set([
      'EACCES',
      'EPERM',
      'ENOSPC',
      'ENOENT',
      'ENAMETOOLONG',
    ]);
    if (nonRetryableFileSystemErrorCodes.has(errorCode)) {
      return false;
    }
  }

  return true;
};

/**
 * 【一句话功能描述】
 * 下载远程文件到本地路径,支持超时与重试,若已存在则跳过。
 *
 * 【功能说明】
 * - 先检查文件是否存在且完整,存在就直接复用。
 * - 每次下载设置超时,失败后按指数退避重试。
 * - 使用临时文件写入并原子替换,避免产生半成品文件。
 *
 * 【为什么需要这个函数】
 * - 网络波动会导致构建失败,需要重试保障。
 * - 确保生成文件完整,避免运行时读取损坏文件。
 *
 * @param {string} remoteUrl - 远程文件地址
 * @param {string} targetFilePath - 本地目标文件路径
 */
const downloadRemoteFileIfMissing = async (remoteUrl, targetFilePath) => {
  if (fs.existsSync(targetFilePath)) {
    const stat = await fsPromises.stat(targetFilePath);
    if (stat.size > 0) {
      console.log(`✅ 已存在，跳过: ${path.relative(PROJECT_ROOT, targetFilePath)}`);
      return;
    }
    await fsPromises.rm(targetFilePath, { force: true });
  }

  await ensureDirectoryExists(path.dirname(targetFilePath));

  const temporaryFilePath = `${targetFilePath}.tmp`;
  let lastError = null;

  for (let attemptIndex = 0; attemptIndex < ONLINE_BACKGROUND_MODEL_DOWNLOAD_MAX_ATTEMPT_COUNT; attemptIndex += 1) {
    const attemptNumber = attemptIndex + 1;
    try {
      await fsPromises.rm(temporaryFilePath, { force: true });
      console.log(`⬇️  开始下载(${attemptNumber}/${ONLINE_BACKGROUND_MODEL_DOWNLOAD_MAX_ATTEMPT_COUNT}): ${remoteUrl}`);

      const response = await fetchRemoteFileWithTimeout(
        remoteUrl,
        ONLINE_BACKGROUND_MODEL_DOWNLOAD_TIMEOUT_IN_MILLISECONDS,
      );

      if (!response.ok || !response.body) {
        const error = new Error(`模型文件下载失败: ${remoteUrl} (status: ${response.status})`);
        error.httpStatus = response.status;
        error.isBodyMissing = !response.body;
        throw error;
      }

      await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(temporaryFilePath));
      await fsPromises.rename(temporaryFilePath, targetFilePath);
      console.log(`✅ 下载完成: ${path.relative(PROJECT_ROOT, targetFilePath)}`);
      return;
    } catch (error) {
      lastError = error;
      await fsPromises.rm(temporaryFilePath, { force: true });

      const isLastAttempt = attemptIndex >= ONLINE_BACKGROUND_MODEL_DOWNLOAD_MAX_RETRY_COUNT;
      const shouldRetry = isRetryableDownloadError(error);
      if (!shouldRetry || isLastAttempt) {
        throw error;
      }

      const delayInMilliseconds = Math.min(
        ONLINE_BACKGROUND_MODEL_DOWNLOAD_RETRY_DELAY_IN_MILLISECONDS * 2 ** attemptIndex,
        MAXIMUM_ONLINE_BACKGROUND_MODEL_DOWNLOAD_RETRY_DELAY_IN_MILLISECONDS,
      );
      const errorMessage = error?.cause?.message || error?.message || '未知错误';
      console.warn(`⚠️ 下载失败(${attemptNumber}/${ONLINE_BACKGROUND_MODEL_DOWNLOAD_MAX_ATTEMPT_COUNT}): ${errorMessage}`);
      console.warn(`🔁 ${Math.round(delayInMilliseconds)} 毫秒后重试...`);
      await new Promise((resolve) => setTimeout(resolve, delayInMilliseconds));
    }
  }

  throw lastError;
};

/**
 * 【一句话功能描述】
 * 复制 ONNX Runtime wasm 文件到 public/onnx,保证运行时离线可用。
 *
 * 【功能说明】
 * - 从依赖包 dist 目录读取 wasm 文件。
 * - 目标文件存在且大小一致时跳过复制。
 *
 * 【为什么需要这个函数】
 * - 避免运行时依赖 CDN 或外部网络。
 * - 确保扩展在离线环境也能正常加载推理引擎。
 */
const copyOnnxWasmFilesIfMissing = async () => {
  await ensureDirectoryExists(ONNX_WASM_TARGET_DIR);
  const files = await fsPromises.readdir(ONNX_WASM_SOURCE_DIR);
  const wasmFiles = files.filter(
    (fileName) => fileName.startsWith('ort-wasm') && fileName.endsWith('.wasm'),
  );

  for (const fileName of wasmFiles) {
    const sourcePath = path.join(ONNX_WASM_SOURCE_DIR, fileName);
    const targetPath = path.join(ONNX_WASM_TARGET_DIR, fileName);

    if (fs.existsSync(targetPath)) {
      const [sourceStat, targetStat] = await Promise.all([
        fsPromises.stat(sourcePath),
        fsPromises.stat(targetPath),
      ]);
      if (sourceStat.size === targetStat.size && targetStat.size > 0) {
        console.log(`✅ wasm 已存在，跳过: ${path.relative(PROJECT_ROOT, targetPath)}`);
        continue;
      }
    }

    await fsPromises.copyFile(sourcePath, targetPath);
    console.log(`✅ wasm 已复制: ${path.relative(PROJECT_ROOT, targetPath)}`);
  }
};

/**
 * 【一句话功能描述】
 * 执行模型文件与 wasm 资源的预下载,为构建准备完整静态资源。
 *
 * 【功能说明】
 * - 输出当前使用的下载源与超时/重试配置。
 * - 依次下载模型文件并复制 wasm 文件。
 *
 * 【为什么需要这个函数】
 * - 构建时把模型资源打包进产物,运行时不依赖网络。
 * - 在网络受限环境中也能通过配置保持构建稳定。
 */
const downloadOnlineBackgroundModelAssets = async () => {
  console.log('🚀 开始准备在线背景模型资源...');
  console.log(`🌐 模型下载地址: ${ONLINE_BACKGROUND_MODEL_ASSET_BASE_URL}`);
  if (ONLINE_BACKGROUND_MODEL_ASSET_BASE_URL_SOURCE !== 'default') {
    console.log(`ℹ️ 使用环境变量 ${ONLINE_BACKGROUND_MODEL_ASSET_BASE_URL_SOURCE} 指定下载源。`);
  }
  console.log(
    `⏱️ 单次请求超时: ${ONLINE_BACKGROUND_MODEL_DOWNLOAD_TIMEOUT_IN_MILLISECONDS} 毫秒`,
  );
  console.log(`🔁 最大重试次数: ${ONLINE_BACKGROUND_MODEL_DOWNLOAD_MAX_RETRY_COUNT} 次`);
  if (ONLINE_BACKGROUND_MODEL_PROXY_URL) {
    console.log('🧭 下载代理已启用: 使用 HTTPS_PROXY/HTTP_PROXY');
  } else {
    console.log('🧭 下载代理未启用: 若在代理环境请设置 HTTPS_PROXY/HTTP_PROXY');
  }
  if (ONLINE_BACKGROUND_MODEL_FORCE_IPV4) {
    console.log('🧭 已启用 IPv4 优先解析。');
  }
  await ensureDirectoryExists(MODEL_TARGET_ROOT);

  for (const fileName of MODEL_FILE_LIST) {
    const remoteUrl = `${ONLINE_BACKGROUND_MODEL_ASSET_BASE_URL}${fileName}`;
    const targetFilePath = path.join(MODEL_TARGET_ROOT, fileName);
    await downloadRemoteFileIfMissing(remoteUrl, targetFilePath);
  }

  await copyOnnxWasmFilesIfMissing();
  console.log('✅ 在线背景模型资源准备完成。');
};

try {
  await downloadOnlineBackgroundModelAssets();
} catch (error) {
  console.error('❌ 在线背景模型资源准备失败:', error);
  console.error('💡 可能原因: 网络波动或下载源不可达。');
  console.error('💡 如在受限网络环境,可使用环境变量切换下载源或延长超时:');
  console.error('   - ONLINE_BACKGROUND_MODEL_ASSET_BASE_URL (完整模型地址前缀)');
  console.error('   - HF_ENDPOINT / HUGGING_FACE_ENDPOINT (镜像入口)');
  console.error('   - ONLINE_BACKGROUND_MODEL_DOWNLOAD_TIMEOUT_IN_MILLISECONDS');
  console.error('   - ONLINE_BACKGROUND_MODEL_DOWNLOAD_MAX_RETRY_COUNT');
  console.error('   - ONLINE_BACKGROUND_MODEL_DOWNLOAD_RETRY_DELAY_IN_MILLISECONDS');
  process.exitCode = 1;
}
