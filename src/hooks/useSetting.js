import { useCallback, useRef, useState } from 'react';

import { writeSetting } from 'utils/settings/write';

/**
 * 表单控件的受控设置值:初始值来自 localStorage,更新走 writeSetting 统一链路。
 * 与直接 useState 的差别仅在"写入即持久化 + 广播刷新"。
 *
 * @param {string} name - 设置键
 * @param {() => any} read - 初始值读取器(惰性执行一次)
 * @param {{ category?: string, element?: string, onChange?: Function, persist?: boolean }} [options]
 *   persist:false 时仅更新内存态(对应 Dropdown 的 noSetting 模式)。
 * @returns {[any, Function]} [value, update] - update(value) 完成持久化与广播
 */
export const useSetting = (name, read, options = {}) => {
  const [value, setValue] = useState(read);

  const latestRef = useRef(options);
  latestRef.current = options;

  const update = useCallback((nextValue) => {
    setValue(nextValue);

    const { category, element, onChange, persist = true } = latestRef.current;
    if (!persist) {
      if (onChange) {
        onChange(nextValue);
      }
      return;
    }

    writeSetting(name, nextValue, { category, element, onChange });
  }, [name]);

  return [value, update];
};
