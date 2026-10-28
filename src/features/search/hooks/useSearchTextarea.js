import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { REFRESH_CATEGORY } from 'config/events';
import { useSettingsSync } from 'hooks/useSettingsSync';
import { readScreenScale } from 'utils/layout/screenMetrics';
import { getTextareaExpansion } from '../layout/textareaLayout';
import { getSearchEnterAction } from '../layout/searchKeyboard';
import { createTextareaViewport } from '../layout/textareaViewport';
import { configureTextareaMirrors, createTextareaMirrors, measureTextareaContent, readTextareaMetrics } from '../layout/textareaMeasurement';

export default function useSearchTextarea({
  searchMode,
  multilineEnabled,
  runSearch,
  searchHeight,
  searchScale,
  searchLength,
  positionTop,
  searchStackRef,
  textareaRef,
}) {
  const [searchValue, setSearchValue] = useState('');
  const [textareaHeight, setTextareaHeight] = useState(null);
  const [isMultiline, setIsMultiline] = useState(false);
  const textareaMirrorsRef = useRef(null);
  const textareaMetricsRef = useRef(null);
  const measurementRafRef = useRef(null);
  const measureCallbackRef = useRef(null);
  const collapsedInsetsRef = useRef(0);
  const textareaViewportRef = useRef(null);

  const pendingRafIds = useRef(new Set());
  const collapseBlocksRef = useRef([]);

  const registerRaf = useCallback((callback) => {
    const id = requestAnimationFrame((...args) => {
      pendingRafIds.current.delete(id);
      callback(...args);
    });
    pendingRafIds.current.add(id);
    return id;
  }, []);

  const handleSearchInput = useCallback((event) => {
    setSearchValue(event.target.value);
  }, []);

  // 计算 textarea 自动高度
  const [expandOffset, setExpandOffset] = useState(0); // 向上扩展的偏移量
  const expandStateRef = useRef({ offset: 0, height: null, multiline: false });

  const resetTextareaExpansion = useCallback((clearMultiline = false) => {
    const previous = expandStateRef.current;
    if (previous.height !== null) setTextareaHeight(null);
    if (previous.offset !== 0) setExpandOffset(0);
    if (clearMultiline && previous.multiline) setIsMultiline(false);
    expandStateRef.current = { offset: 0, height: null, multiline: clearMultiline ? false : previous.multiline };
  }, []);

  const calculateTextareaHeight = useCallback(() => {
    const textarea = textareaRef.current;
    const searchStack = searchStackRef.current;
    if (!textarea || !searchStack) return;
    const form = textarea.closest('.searchBar');
    if (!form) return;

    // 如果多行模式被禁用，不进行扩展
    if (!multilineEnabled) {
      resetTextareaExpansion(true);
      return;
    }

    // 获取基础高度（单行高度）- 逻辑像素
    const baseHeight = searchHeight;

    // 如果内容为空，直接重置为单行模式
    if (!textarea.value) {
      resetTextareaExpansion(true);
      return;
    }

    if (!textareaMirrorsRef.current) textareaMirrorsRef.current = createTextareaMirrors();
    if (!textareaMetricsRef.current) {
      const metrics = readTextareaMetrics({
        textarea, form, stack: searchStack, scale: searchScale * readScreenScale(),
        collapsedInsets: collapsedInsetsRef.current,
      });
      textareaMetricsRef.current = metrics;
      collapsedInsetsRef.current = metrics.insets;
      configureTextareaMirrors(textareaMirrorsRef.current, metrics);
    }
    const metrics = textareaMetricsRef.current;
    const { multiline: hasMultipleLines, height: desiredHeight } = measureTextareaContent(
      textareaMirrorsRef.current, metrics, textarea.value,
    );
    if (!hasMultipleLines) {
      resetTextareaExpansion(true);
      return;
    }

    if (!expandStateRef.current.multiline) {
      expandStateRef.current.multiline = true;
      setIsMultiline(true);
    }

    const desiredExtraHeight = Math.max(0, Math.ceil(desiredHeight - baseHeight));

    if (desiredExtraHeight <= 0) {
      resetTextareaExpansion();
      return;
    }

    const { offset: upwardOffset, height: newHeight } = getTextareaExpansion({
      baseHeight,
      desiredExtraHeight,
      scale: metrics.scale,
      baseTop: metrics.baseTop,
      viewportHeight: window.innerHeight,
      topReserve: metrics.topReserve,
      bottomReserve: metrics.bottomReserve,
    });

    // 稳定性检查：如果高度和偏移量没有实质性变化，跳过更新以避免跳动
    const prevState = expandStateRef.current;
    const heightDiff = Math.abs((prevState.height || baseHeight) - newHeight);
    const offsetDiff = Math.abs(prevState.offset - upwardOffset);

    // 只有当变化超过阈值时才更新（1px 以上视为实质性变化）
    if (heightDiff < 1 && offsetDiff < 1) {
      return;
    }

    // 更新 ref 和 state
    expandStateRef.current = { offset: upwardOffset, height: newHeight, multiline: true };
    if (prevState.offset !== upwardOffset) setExpandOffset(upwardOffset);
    if (prevState.height !== newHeight) setTextareaHeight(newHeight);
  }, [
    searchHeight,
    multilineEnabled,
    searchScale,
    searchStackRef,
    textareaRef,
    resetTextareaExpansion,
  ]);

  measureCallbackRef.current = calculateTextareaHeight;

  const scheduleMeasurement = useCallback(() => {
    textareaMetricsRef.current = null;
    if (measurementRafRef.current !== null) return;
    measurementRafRef.current = registerRaf(() => {
      measurementRafRef.current = null;
      measureCallbackRef.current?.();
    });
  }, [registerRaf]);

  useLayoutEffect(() => {
    textareaMetricsRef.current = null;
    calculateTextareaHeight();
  }, [searchMode, searchLength, positionTop, isMultiline, calculateTextareaHeight]);

  // 监听搜索值变化，自动调整高度
  useLayoutEffect(() => {
    calculateTextareaHeight();
  }, [searchValue, calculateTextareaHeight]);

  useLayoutEffect(() => {
    if (!textareaViewportRef.current) {
      textareaViewportRef.current = createTextareaViewport(requestAnimationFrame, cancelAnimationFrame);
    }
    textareaViewportRef.current.sync(textareaRef.current, multilineEnabled && isMultiline);
  }, [isMultiline, multilineEnabled, textareaRef]);

  useSettingsSync([REFRESH_CATEGORY.SCALE, REFRESH_CATEGORY.SEARCH_STYLE, REFRESH_CATEGORY.OTHER], () => {
    scheduleMeasurement();
  });

  useEffect(() => {
    const handleResize = scheduleMeasurement;
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [scheduleMeasurement]);

  useEffect(() => {
    const rafIds = pendingRafIds.current;
    const collapseBlocks = collapseBlocksRef.current;

    return () => {
      textareaViewportRef.current?.dispose();
      textareaViewportRef.current = null;
      rafIds.forEach(cancelAnimationFrame);
      rafIds.clear();
      collapseBlocks.forEach((block) => block.remove?.());
      collapseBlocksRef.current = [];
      if (textareaMirrorsRef.current) {
        Object.values(textareaMirrorsRef.current).forEach((mirror) => mirror.remove());
        textareaMirrorsRef.current = null;
      }
    };
  }, []);

  // 字体加载和宽度变化也会改变自动换行，不能只监听输入字符。
  useEffect(() => {
    const form = textareaRef.current?.closest('.searchBar');
    if (!form) return;
    let width;
    const refresh = scheduleMeasurement;
    const observer = new ResizeObserver(([entry]) => {
      const nextWidth = entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width;
      if (width === nextWidth) return;
      width = nextWidth;
      refresh();
    });
    observer.observe(form);
    document.fonts?.addEventListener('loadingdone', refresh);
    return () => {
      observer.disconnect();
      document.fonts?.removeEventListener('loadingdone', refresh);
    };
  }, [scheduleMeasurement, textareaRef]);

  // 处理键盘事件
  const handleTextareaKeyDown = useCallback((event) => {
    const action = getSearchEnterAction({
      key: event.key,
      shiftKey: event.shiftKey,
      isComposing: event.nativeEvent?.isComposing,
      keyCode: event.nativeEvent?.keyCode,
    }, multilineEnabled);
    if (action === 'none' || action === 'newline') return;
    event.preventDefault();
    if (action !== 'search') return;
    const value = (textareaRef.current?.value || searchValue).trim();
    if (value) runSearch(value);
  }, [
    searchValue,
    runSearch,
    multilineEnabled,
    textareaRef,
  ]);

  // 创建积木坍塌碎裂效果
  const createCollapseEffect = useCallback((x, y) => {
    const colors = ['#333', '#555', '#666', '#444'];
    const blockCount = 5;

    for (let i = 0; i < blockCount; i++) {
      const block = document.createElement('div');
      const angle = Math.PI / 2 + (Math.random() - 0.5) * 0.8; // 主要向下，稍微左右分散
      const velocity = 15 + Math.random() * 20;
      const color = colors[Math.floor(Math.random() * colors.length)];
      const width = 2 + Math.random() * 3;
      const height = 2 + Math.random() * 3;
      const rotation = Math.random() * 360;

      block.style.cssText = `
        position: fixed;
        left: ${x}px;
        top: ${y}px;
        width: ${width}px;
        height: ${height}px;
        background: ${color};
        border-radius: 1px;
        pointer-events: none;
        z-index: 99999;
      `;

      document.body.appendChild(block);
      collapseBlocksRef.current.push(block);

      const startTime = performance.now();
      const duration = 350 + Math.random() * 150;

      const animate = (currentTime) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // 重力缓动
        const easeIn = progress * progress;

        const currentX = x + Math.cos(angle) * velocity * progress;
        const currentY = y + Math.sin(angle) * velocity * easeIn + progress * 25;
        const currentOpacity = 1 - progress;
        const currentRotation = rotation + progress * 90;

        block.style.left = `${currentX}px`;
        block.style.top = `${currentY}px`;
        block.style.opacity = currentOpacity;
        block.style.transform = `rotate(${currentRotation}deg)`;

        if (progress < 1) {
          registerRaf(animate);
        } else {
          block.remove();
        }
      };

      registerRaf(animate);
    }
  }, [registerRaf]);

  const clearSearchInput = useCallback((event) => {
    // 获取按钮位置并触发碎裂效果
    if (event && event.currentTarget) {
      const rect = event.currentTarget.getBoundingClientRect();
      createCollapseEffect(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }

    const element = textareaRef.current || document.getElementById('searchtext');
    if (element) {
      element.value = '';
      element.focus();
    }
    setSearchValue('');
    resetTextareaExpansion(true);
  }, [createCollapseEffect, resetTextareaExpansion, textareaRef]);

  return {
    searchValue,
    textareaHeight,
    isMultiline,
    expandOffset,
    handleSearchInput,
    handleTextareaKeyDown,
    clearSearchInput,
  };
}
