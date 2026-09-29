import { useEffect, useRef } from 'react';

import EventBus from 'utils/eventbus';
import { EVENT } from 'config/events';

/**
 * 订阅 EventBus refresh 事件的声明式封装:
 * 分类的精确匹配通过后调用 resync(category)。
 *
 * 之前 15 处 useEffect 手写"on/off + 分类过滤 + 重读"样板,其中多数
 * 是简单的单/多分类匹配,可收敛到本 hook;对分类有差异化分支的逻辑
 * (如 useSearchLayout 对 search/scale 的不同处理)仍建议手写。
 *
 * @param {string|string[]} categories - 关心的分类;传空数组等于不订阅
 * @param {(category: string) => void} resync - 命中后的同步回调,无需 useCallback
 */
export const useSettingsSync = (categories, resync) => {
  const resyncRef = useRef(resync);
  resyncRef.current = resync;

  const list = Array.isArray(categories) ? categories : [categories];
  const categoryKey = list.join('\u0000');

  useEffect(() => {
    if (!categoryKey) {
      return undefined;
    }
    const allowed = categoryKey.split('\u0000');
    const handleRefresh = (category) => {
      if (allowed.includes(category)) {
        resyncRef.current(category);
      }
    };
    EventBus.on(EVENT.REFRESH, handleRefresh);
    return () => EventBus.off(EVENT.REFRESH, handleRefresh);
  }, [categoryKey]);
};
