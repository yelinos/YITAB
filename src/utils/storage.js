/**
 * @module storage
 * @description 浏览器 Storage 的轻量封装。统一捕获 QuotaExceededError、
 * SecurityError 等异常，避免扩展在隐私模式、沙箱或存储配额耗尽时崩溃。
 */

const isAvailable = (store) => {
  try {
    const testKey = '__yitab_storage_test__';
    store.setItem(testKey, '1');
    store.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
};

const safeGet = (store, key, fallback = null) => {
  if (!store) return fallback;
  try {
    return store.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
};

const safeSet = (store, key, value) => {
  if (!store) return false;
  try {
    store.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

const safeRemove = (store, key) => {
  if (!store) return false;
  try {
    store.removeItem(key);
    return true;
  } catch {
    return false;
  }
};

const safeGetObject = (store, key, fallback = null) => {
  const raw = safeGet(store, key, null);
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

const safeSetObject = (store, key, value) => safeSet(store, key, JSON.stringify(value));

const safeKeys = (store) => {
  if (!store) return [];
  try {
    return Object.keys(store);
  } catch {
    return [];
  }
};

const safeClear = (store) => {
  if (!store) return false;
  try {
    store.clear();
    return true;
  } catch {
    return false;
  }
};

export const local = {
  // 用 getter 保持动态检测:旧版的模块级静态布尔在运行期存储状态变化
  // (如隐私模式开启/存储被禁用)后会永远停留在初始 true,导致误判
  get available() {
    return typeof localStorage !== 'undefined' && isAvailable(localStorage);
  },
  isAvailable: () => local.available,
  get: (key, fallback) => safeGet(localStorage, key, fallback),
  set: (key, value) => safeSet(localStorage, key, value),
  remove: (key) => safeRemove(localStorage, key),
  clear: () => safeClear(localStorage),
  keys: () => safeKeys(localStorage),
  getObject: (key, fallback) => safeGetObject(localStorage, key, fallback),
  setObject: (key, value) => safeSetObject(localStorage, key, value),
};

export const session = {
  get available() {
    return typeof sessionStorage !== 'undefined' && isAvailable(sessionStorage);
  },
  isAvailable: () => session.available,
  get: (key, fallback) => safeGet(sessionStorage, key, fallback),
  set: (key, value) => safeSet(sessionStorage, key, value),
  remove: (key) => safeRemove(sessionStorage, key),
  clear: () => safeClear(sessionStorage),
  keys: () => safeKeys(sessionStorage),
  getObject: (key, fallback) => safeGetObject(sessionStorage, key, fallback),
  setObject: (key, value) => safeSetObject(sessionStorage, key, value),
};

export const storage = { local, session };
