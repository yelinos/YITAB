/**
 * 统一读取布尔设置，区分默认启用与默认禁用两种语义。
 */
import { local as localStorage } from 'utils/storage';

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
