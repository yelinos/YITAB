import { useCallback, useEffect, useRef, useState } from 'react';

export default function useSearchTextarea({
  multilineEnabled,
  runSearch,
  searchHeight,
  searchScale,
  searchStackRef,
  textareaRef,
}) {
  const [searchValue, setSearchValue] = useState('');
  const [textareaHeight, setTextareaHeight] = useState(null);
  const [isMultiline, setIsMultiline] = useState(false);
  const textareaMirrorRef = useRef(null);

  const pendingRafIds = useRef(new Set());
  const pendingTimeoutIds = useRef(new Set());
  const collapseBlocksRef = useRef([]);

  const registerRaf = useCallback((callback) => {
    const id = requestAnimationFrame((...args) => {
      pendingRafIds.current.delete(id);
      callback(...args);
    });
    pendingRafIds.current.add(id);
    return id;
  }, []);

  const registerTimeout = useCallback((callback, delay) => {
    const id = setTimeout(() => {
      pendingTimeoutIds.current.delete(id);
      callback();
    }, delay);
    pendingTimeoutIds.current.add(id);
    return id;
  }, []);

  const handleSearchInput = useCallback((event) => {
    setSearchValue(event.target.value);
  }, []);

  // 计算 textarea 自动高度
  const [expandOffset, setExpandOffset] = useState(0); // 向上扩展的偏移量
  const expandStateRef = useRef({ offset: 0, height: null }); // 使用 ref 避免依赖循环

  const resetTextareaExpansion = useCallback((clearMultiline = false) => {
    setTextareaHeight(null);
    setExpandOffset(0);
    expandStateRef.current = { offset: 0, height: null };
    if (clearMultiline) {
      setIsMultiline(false);
    }
  }, []);

  const ensureTextareaMirror = useCallback(() => {
    if (textareaMirrorRef.current) {
      return textareaMirrorRef.current;
    }
    const mirror = document.createElement('div');
    mirror.style.position = 'absolute';
    mirror.style.visibility = 'hidden';
    mirror.style.whiteSpace = 'pre-wrap';
    mirror.style.wordWrap = 'break-word';
    mirror.style.top = '0';
    mirror.style.left = '-9999px';
    mirror.style.lineHeight = '1.5';
    mirror.style.padding = '0 8px 0 6px';
    document.body.appendChild(mirror);
    textareaMirrorRef.current = mirror;
    return mirror;
  }, []);

  const calculateTextareaHeight = useCallback(() => {
    const textarea = textareaRef.current;
    const searchStack = searchStackRef.current;
    if (!textarea || !searchStack) return;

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

    // 使用隐藏的 div 来测量内容高度，避免修改 textarea 的样式
    const measureDiv = ensureTextareaMirror();
    const computedStyle = getComputedStyle(textarea);
    const fontSize = Number.parseFloat(computedStyle.fontSize) || 16;
    const lineHeight = fontSize * 1.5;
    const multilineThreshold = lineHeight * 1.25;
    const paddingLeft = computedStyle.paddingLeft;
    const paddingRight = computedStyle.paddingRight;
    measureDiv.style.width = `${textarea.clientWidth}px`;
    measureDiv.style.fontSize = computedStyle.fontSize;
    measureDiv.style.fontFamily = computedStyle.fontFamily;
    measureDiv.style.padding = `0 ${paddingRight} 0 ${paddingLeft}`;
    measureDiv.textContent = textarea.value || ' ';
    const contentHeight = measureDiv.scrollHeight;

    const hasMultipleLines = textarea.value.includes('\n') || contentHeight > multilineThreshold;
    if (!hasMultipleLines) {
      resetTextareaExpansion(true);
      return;
    }

    setIsMultiline(true);

    // 计算需要的额外高度（逻辑像素）
    // padding = searchHeight / 2.5 + 4 ≈ 25px each side
    const paddingPerSide = Math.round(searchHeight / 2.5) + 4;
    const multilinePadding = paddingPerSide * 2;
    const desiredExtraHeight = Math.max(0, contentHeight - baseHeight + multilinePadding);

    if (desiredExtraHeight <= 0) {
      resetTextareaExpansion();
      return;
    }

    // 获取当前缩放比例
    const currentScale = searchScale;

    // 使用 searchStack 的位置作为稳定参考点
    const stackRect = searchStack.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const edgePadding = 20; // 距离屏幕边缘的安全距离（屏幕像素）
    const topReserve = 80; // 顶部预留空间

    // 基础屏幕高度（未扩展时的屏幕高度）
    const baseScreenHeight = baseHeight * currentScale;

    // 计算类型切换按钮的高度（用于确定搜索栏的基础位置）
    const toggleButtons = searchStack.querySelector('.searchTypeToggle');
    const toggleHeight = toggleButtons ? toggleButtons.getBoundingClientRect().height : 0;
    const stackGap = 16 * currentScale; // gap: 16px 在 CSS 中定义

    // 搜索栏的基础顶部位置 = stack 顶部 + 切换按钮高度 + 间距
    // 这个值是稳定的，不受 margin-top 扩展偏移影响
    const baseTop = stackRect.top + toggleHeight + stackGap;
    const baseBottom = baseTop + baseScreenHeight;

    // 向下可扩展空间（屏幕像素）：从基础底部到视口底部
    const maxSpaceBelowScreen = Math.max(0, viewportHeight - baseBottom - edgePadding);
    // 向上可扩展空间（屏幕像素）：从基础顶部到顶部预留区域
    const maxSpaceAboveScreen = Math.max(0, baseTop - edgePadding - topReserve);

    // 需要的额外高度（转换为屏幕像素）
    const desiredExtraHeightScreen = desiredExtraHeight * currentScale;

    // 总可用扩展空间（屏幕像素）
    const totalAvailableSpaceScreen = maxSpaceBelowScreen + maxSpaceAboveScreen;

    // 如果没有可用空间，使用当前状态
    if (totalAvailableSpaceScreen <= 0) {
      return;
    }

    // 实际可使用的扩展高度（屏幕像素，不超过可用空间）
    const actualExtraHeightScreen = Math.min(desiredExtraHeightScreen, totalAvailableSpaceScreen);

    // 计算向上偏移量（屏幕像素）：优先向下扩展，不够时再向上
    let upwardOffsetScreen = 0;
    if (actualExtraHeightScreen > maxSpaceBelowScreen) {
      // 向下空间不足，需要向上扩展
      upwardOffsetScreen = Math.min(actualExtraHeightScreen - maxSpaceBelowScreen, maxSpaceAboveScreen);
    }

    // 转换回逻辑像素
    const upwardOffset = Math.round(upwardOffsetScreen / currentScale);
    const actualExtraHeight = Math.round(actualExtraHeightScreen / currentScale);
    const newHeight = baseHeight + actualExtraHeight;

    // 稳定性检查：如果高度和偏移量没有实质性变化，跳过更新以避免跳动
    const prevState = expandStateRef.current;
    const heightDiff = Math.abs((prevState.height || baseHeight) - newHeight);
    const offsetDiff = Math.abs(prevState.offset - upwardOffset);

    // 只有当变化超过阈值时才更新（1px 以上视为实质性变化）
    if (heightDiff < 1 && offsetDiff < 1) {
      return;
    }

    // 更新 ref 和 state
    expandStateRef.current = { offset: upwardOffset, height: newHeight };
    setExpandOffset(upwardOffset);
    setTextareaHeight(newHeight);
  }, [
    searchHeight,
    multilineEnabled,
    searchScale,
    searchStackRef,
    textareaRef,
    resetTextareaExpansion,
    ensureTextareaMirror,
  ]);

  // 监听搜索值变化，自动调整高度
  useEffect(() => {
    calculateTextareaHeight();
  }, [searchValue, calculateTextareaHeight]);

  useEffect(() => {
    const rafIds = pendingRafIds.current;
    const timeoutIds = pendingTimeoutIds.current;
    const collapseBlocks = collapseBlocksRef.current;

    return () => {
      rafIds.forEach(cancelAnimationFrame);
      rafIds.clear();
      timeoutIds.forEach(clearTimeout);
      timeoutIds.clear();
      collapseBlocks.forEach((block) => block.remove?.());
      collapseBlocksRef.current = [];
      if (textareaMirrorRef.current) {
        textareaMirrorRef.current.remove();
        textareaMirrorRef.current = null;
      }
    };
  }, []);

  // 监听多行模式开关变化，确保在 DOM 更新后重新计算高度
  useEffect(() => {
    if (multilineEnabled && searchValue) {
      const rafIds = pendingRafIds.current;
      // 使用 requestAnimationFrame 确保在 DOM 更新（wrap 属性变化）后再计算
      const rafId = registerRaf(() => {
        calculateTextareaHeight();
      });
      return () => {
        cancelAnimationFrame(rafId);
        rafIds.delete(rafId);
      };
    }
  }, [multilineEnabled, searchValue, calculateTextareaHeight, registerRaf]);

  // 处理键盘事件
  const handleTextareaKeyDown = useCallback((event) => {
    if (event.key === 'Enter') {
      if (event.shiftKey) {
        // Shift+Enter: 多行模式开启时允许换行，关闭时阻止
        if (!multilineEnabled) {
          event.preventDefault();
          return;
        }
        // 换行后需要重新计算高度
        registerTimeout(() => calculateTextareaHeight(), 0);
      } else {
        // Enter: 执行搜索
        event.preventDefault();
        const value = (searchValue || textareaRef.current?.value || '').trim();
        // 空查询不搜索——旧版 fallback 'yitab fast' 是调试残留
        if (!value) return;
        runSearch(value);
      }
    }
  }, [
    searchValue,
    runSearch,
    calculateTextareaHeight,
    multilineEnabled,
    registerTimeout,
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
    setSearchValue,
    textareaHeight,
    isMultiline,
    expandOffset,
    handleSearchInput,
    handleTextareaKeyDown,
    clearSearchInput,
  };
}
