import { memo, useCallback, useMemo, useRef } from 'react';

import PaginatedGrid from './components/PaginatedGrid';
import IconsDesktopPortal from './components/IconsDesktopPortal';
import useDesktopWidgetsLayout from './hooks/useDesktopWidgetsLayout';
import useIconsBookmarks from './hooks/useIconsBookmarks';
import useIconsLayout from './hooks/useIconsLayout';
import useSearchObstacleRect from './hooks/useSearchObstacleRect';

import './icons.scss';
import { local as localStorage } from 'utils/storage';

const normalizeRect = (rect) => {
  const left = Number(rect?.left);
  const top = Number(rect?.top);
  const width = Number(rect?.width);
  const height = Number(rect?.height);
  if (![left, top, width, height].every(Number.isFinite)) {
    return null;
  }
  if (width <= 0 || height <= 0) {
    return null;
  }
  return { left, top, width, height };
};

const rectsIntersect = (a, b) =>
  a.left < b.left + b.width &&
  a.left + a.width > b.left &&
  a.top < b.top + b.height &&
  a.top + a.height > b.top;

function Icons() {
  const { bookmarks, isLoading, error } = useIconsBookmarks();
  const desktopWidgetsLayout = useDesktopWidgetsLayout();
  const searchObstacleRect = useSearchObstacleRect();
  const {
    actualHeight,
    actualWidth,
    confirmPosition,
    gridGap,
    handleEditPointerDown,
    handleEditPointerMove,
    handleEditPointerUp,
    iconItemSize,
    iconLabelColor,
    iconLabelOpacity,
    iconLabelScale,
    iconsContainerRef,
    isDragging,
    isPositionEditing,
    isPositionReady,
    isResizing,
    openIconsInNewTab,
    position,
    showIconLabels,
  } = useIconsLayout();

  const handleNavigate = useCallback(
    (url) => {
      if (openIconsInNewTab) {
        const opened = window.open(url, '_blank', 'noopener,noreferrer');
        if (!opened) {
          window.location.href = url;
        }
        return;
      }
      window.location.href = url;
    },
    [openIconsInNewTab],
  );

  const layoutObstaclesCacheRef = useRef([]);
  const layoutObstacles = useMemo(() => {
    // 编辑拖拽/缩放期间 position 每帧变化，但无需每帧重算网格避让；
    // 保持上一份 obstacles 引用稳定，避免级联触发 PaginatedGrid 全量重排。
    if (isDragging || isResizing) {
      return layoutObstaclesCacheRef.current;
    }

    const iconRect = { left: position.left, top: position.top, width: actualWidth, height: actualHeight };
    const result = [];

    const enabledTime = localStorage.get('desktopWidgetTime') === 'true';
    const enabledWeather = localStorage.get('desktopWidgetWeather') === 'true';
    const timeRect = enabledTime ? normalizeRect(desktopWidgetsLayout?.time) : null;
    const weatherRect = enabledWeather ? normalizeRect(desktopWidgetsLayout?.weather) : null;

    for (const widgetRect of [timeRect, weatherRect].filter(Boolean)) {
      if (!rectsIntersect(widgetRect, iconRect)) {
        continue;
      }
      result.push({
        left: widgetRect.left - iconRect.left,
        top: widgetRect.top - iconRect.top,
        width: widgetRect.width,
        height: widgetRect.height,
      });
    }

    if (searchObstacleRect && rectsIntersect(searchObstacleRect, iconRect)) {
      result.push({
        left: searchObstacleRect.left - iconRect.left,
        top: searchObstacleRect.top - iconRect.top,
        width: searchObstacleRect.width,
        height: searchObstacleRect.height,
      });
    }

    layoutObstaclesCacheRef.current = result;
    return result;
  }, [
    position,
    actualWidth,
    actualHeight,
    desktopWidgetsLayout,
    searchObstacleRect,
    isDragging,
    isResizing,
  ]);

  const showIcons = localStorage.get('iconBookmarks') !== 'false';
  if (!showIcons) {
    return null;
  }

  const content = isLoading ? (
    <div className="desktop-loading">
      <div className="loading-spinner" />
    </div>
  ) : error ? (
    <div className="desktop-error">
      <span>{error}</span>
    </div>
  ) : (
    <PaginatedGrid
      bookmarks={bookmarks}
      iconSize={iconItemSize}
      gridGap={gridGap}
      containerWidth={actualWidth}
      containerHeight={actualHeight}
      showIconLabels={showIconLabels}
      iconLabelScale={iconLabelScale}
      obstacles={layoutObstacles}
      onNavigate={handleNavigate}
    />
  );

  return (
    <IconsDesktopPortal
      containerRef={iconsContainerRef}
      isPositionEditing={isPositionEditing}
      isDragging={isDragging}
      isResizing={isResizing}
      position={position}
      actualWidth={actualWidth}
      actualHeight={actualHeight}
      isPositionReady={isPositionReady}
      showIconLabels={showIconLabels}
      iconLabelScale={iconLabelScale}
      iconLabelOpacity={iconLabelOpacity}
      iconLabelColor={iconLabelColor}
      onConfirmPosition={confirmPosition}
      onEditPointerDown={handleEditPointerDown}
      onEditPointerMove={handleEditPointerMove}
      onEditPointerUp={handleEditPointerUp}
    >
      {content}
    </IconsDesktopPortal>
  );
}

const MemoizedIcons = memo(Icons);
export { MemoizedIcons as default, MemoizedIcons as Icons };

