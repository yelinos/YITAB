/**
 * 统一的 HTTP 请求封装。
 * 此前天气/在线背景/以图搜图各自手写 fetch + resp.ok + JSON 解析,风格不一
 * 且没有任何超时——慢端点会挂起整条请求链(IP 定位曾串行尝试 3 个 provider
 * 共用一个外部 signal,首个 provider 挂起时整个天气请求都无法推进)。
 *
 * 超时通过独立的 AbortController 与外部 signal 桥接实现,不依赖 AbortSignal.any,
 * 以兼容稍旧的扩展运行时。
 */

const DEFAULT_TIMEOUT_MS = 10000;

const composeTimeoutSignal = (externalSignal, timeoutMs) => {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    return { signal: externalSignal ?? null, cleanup: () => {} };
  }

  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(new DOMException('Request timed out', 'TimeoutError')),
    timeoutMs,
  );

  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          controller.abort(externalSignal.reason);
        },
        { once: true },
      );
    }
  }

  return {
    signal: controller.signal,
    cleanup: () => clearTimeout(timer),
  };
};

/**
 * fetch + 状态检查 + JSON 解析。
 * 非 2xx 抛 `REQUEST_FAILED_<status>`(与天气模块既有错误码一致)。
 * @param {string} url
 * @param {{ signal?: AbortSignal, headers?: object, timeoutMs?: number, method?: string, body?: any }} [options]
 */
export const fetchJson = async (url, options = {}) => {
  const { signal: externalSignal, headers, timeoutMs = DEFAULT_TIMEOUT_MS, ...rest } = options;
  const { signal, cleanup } = composeTimeoutSignal(externalSignal, timeoutMs);

  try {
    const resp = await fetch(url, { ...rest, signal, headers });
    if (!resp.ok) {
      throw new Error(`REQUEST_FAILED_${resp.status}`);
    }
    return resp.json();
  } finally {
    cleanup();
  }
};
