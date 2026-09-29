/**
 * 浏览器扩展 API(chrome / browser 命名空间)的统一入口。
 *
 * 此前 6 处调用各自手写 `globalThis.chrome?.runtime || globalThis.browser?.runtime`
 * 等 5 种解析变体;现在统一从本模块获取,并额外提供 Promise 化的消息发送。
 *
 * 消息协议常量(RUNTIME_MESSAGE)与 manifest/background.js 的字符串约定对应;
 * background.js 是独立打包的 service worker,无法 import 本模块,改名需两侧同步。
 */

export const RUNTIME_MESSAGE = {
  SEARCH: 'search',
  GET_BOOKMARKS: 'getBookmarks',
};

export const getExtensionApi = () => globalThis.browser ?? globalThis.chrome ?? null;

export const getRuntimeApi = () => getExtensionApi()?.runtime ?? null;

export const isFirefoxExtension = () => {
  try {
    const extensionUrl = getExtensionApi()?.runtime?.getURL?.('') || '';
    return extensionUrl.startsWith('moz-extension://');
  } catch {
    return false;
  }
};

/**
 * Promise 化的 runtime.sendMessage,runtime.lastError 转为 reject。
 * resolve(null) 表示 runtime 不可用(非扩展环境),调用方自行降级。
 */
export const sendRuntimeMessage = (payload) =>
  new Promise((resolve, reject) => {
    const runtime = getRuntimeApi();
    if (!runtime?.sendMessage) {
      resolve(null);
      return;
    }
    try {
      runtime.sendMessage(payload, (response) => {
        if (runtime.lastError) {
          reject(new Error(runtime.lastError.message));
          return;
        }
        resolve(response);
      });
    } catch (error) {
      reject(error);
    }
  });

export const getSessionStorageArea = () => getExtensionApi()?.storage?.session ?? null;

/**
 * 经扩展 API 打开新标签页;浏览器拒绝内部 URL 或 API 不可用时回退 window.open。
 */
export const openExtensionTab = async (url) => {
  const extensionApi = getExtensionApi();
  if (extensionApi?.tabs?.create) {
    try {
      const result = extensionApi.tabs.create({ url });
      if (result && typeof result.then === 'function') {
        await result;
      }
      return;
    } catch {
      // Fall through to window.open when the browser rejects an internal URL.
    }
  }

  window.open(url, '_blank', 'noopener,noreferrer');
};
