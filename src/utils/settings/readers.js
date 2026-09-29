/**
 * 设置读取的常用形态:数字(带范围钳制)、布尔(带默认语义)、枚举(白名单)。
 * 各 feature 此前手写了约 20 个 `Number(...) → isFinite → clamp → fallback`
 * 变体与 35 处 `=== 'true'` 比较,能对上这三种形态的优先用这里的读取器;
 * 语义有差异(如"非正数回退默认")的保留原实现,不要硬套。
 */
import { local as localStorage } from 'utils/storage';

export const readNumberSetting = (key, { min, max, fallback } = {}) => {
  const value = Number(localStorage.get(key));
  if (!Number.isFinite(value)) {
    return fallback;
  }
  let next = value;
  if (Number.isFinite(min)) {
    next = Math.max(min, next);
  }
  if (Number.isFinite(max)) {
    next = Math.min(max, next);
  }
  return next;
};

/**
 * @param {string} key - 设置键
 * @param {{ defaultTrue?: boolean }} [options] - 键不存在时按 true 处理
 *   (`!== 'false'` 语义);默认 false(`=== 'true'` 语义)。
 */
export const readBoolSetting = (key, { defaultTrue = false } = {}) => {
  const stored = localStorage.get(key);
  if (stored === 'true') return true;
  if (stored === 'false') return false;
  return defaultTrue;
};

export const readEnumSetting = (key, allowed, fallback) => {
  const stored = localStorage.get(key);
  return allowed.includes(stored) ? stored : fallback;
};
