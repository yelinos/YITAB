/**
 * @module logger
 * @description 最小化日志封装。开发模式默认启用；生产环境可通过
 * `localStorage.yitab_debug = 'true'` 临时开启。默认关闭，避免向终端用户
 * 输出调试信息。
 */

import { local as localStorage } from 'utils/storage';

const isDebugEnabled = () => {
  try {
    return import.meta.env.DEV || localStorage.get('yitab_debug') === 'true';
  } catch {
    return false;
  }
};

export const logger = {
  debug: (...args) => {
    if (isDebugEnabled()) console.debug(...args);
  },
  info: (...args) => {
    if (isDebugEnabled()) console.info(...args);
  },
  warn: (...args) => {
    if (isDebugEnabled()) console.warn(...args);
  },
  error: (...args) => {
    if (isDebugEnabled()) console.error(...args);
  },
};
