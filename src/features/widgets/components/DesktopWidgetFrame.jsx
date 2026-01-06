import { memo, useCallback, useEffect, useRef, useState } from 'react';

import { clampRectToBounds, clampValue, rectsIntersect } from '../layout/geometry';
import { getCenterMetrics, getViewportBounds, toUnscaledPoint } from '../layout/metrics';

const MIN_WIDGET_WIDTH = 180;
const MIN_WIDGET_HEIGHT = 100;

const cursorForResizeEdge = (edge) => {
  if (!edge) return '';
  const hasTop = edge.includes('top');
  const hasBottom = edge.includes('bottom');
  const hasLeft = edge.includes('left');
  const hasRight = edge.includes('right');

  if ((hasTop && hasLeft) || (hasBottom && hasRight)) return 'nwse-resize';
  if ((hasTop && hasRight) || (hasBottom && hasLeft)) return 'nesw-resize';
  if (hasLeft || hasRight) return 'ew-resize';
  if (hasTop || hasBottom) return 'ns-resize';
  return '';
};

const getResizeEdgeFromPointer = (event, targetRect, screenScale) => {
  if (!targetRect) return null;
  const scale = Number.isFinite(screenScale) && screenScale > 0 ? screenScale : 1;
  const hit = Math.max(10, Math.min(18, Math.round(12 * scale)));

  const withinX = event.clientX >= targetRect.left - hit && event.clientX <= targetRect.right + hit;
  const withinY = event.clientY >= targetRect.top - hit && event.clientY <= targetRect.bottom + hit;
  if (!withinX || !withinY) return null;

  const nearLeft = Math.abs(event.clientX - targetRect.left) <= hit;
  const nearRight = Math.abs(event.clientX - targetRect.right) <= hit;
  const nearTop = Math.abs(event.clientY - targetRect.top) <= hit;
  const nearBottom = Math.abs(event.clientY - targetRect.bottom) <= hit;

  if (nearTop && nearLeft) return 'top-left';
  if (nearTop && nearRight) return 'top-right';
  if (nearBottom && nearLeft) return 'bottom-left';
  if (nearBottom && nearRight) return 'bottom-right';
  if (nearTop) return 'top';
  if (nearBottom) return 'bottom';
  if (nearLeft) return 'left';
  if (nearRight) return 'right';
  return null;
};

const applyBodyInteractionStyles = (cursor, cursorRef, userSelectRef) => {
  if (typeof document === 'undefined') {
    return;
  }
  if (cursorRef.current === null) {
    cursorRef.current = document.body.style.cursor;
  }
  if (userSelectRef.current === null) {
    userSelectRef.current = document.body.style.userSelect;
  }
  document.body.style.cursor = cursor || 'grabbing';
  document.body.style.userSelect = 'none';
};

const restoreBodyInteractionStyles = (cursorRef, userSelectRef) => {
  if (typeof document === 'undefined') {
    return;
  }
  if (cursorRef.current !== null) {
    document.body.style.cursor = cursorRef.current;
    cursorRef.current = null;
  }
  if (userSelectRef.current !== null) {
    document.body.style.userSelect = userSelectRef.current;
    userSelectRef.current = null;
  }
};

const DesktopWidgetFrame = memo(function DesktopWidgetFrame({
  rect,
  editing,
  zIndex = 20,
  getSearchRect = () => null,
  onRectChange = () => { },
  children,
}) {
  const widgetRef = useRef(null);
  const interactionRef = useRef(null);
  const cursorRef = useRef('');
  const bodyCursorRef = useRef(null);
  const bodyUserSelectRef = useRef(null);
  const pendingUpdateRef = useRef(null);
  const rafRef = useRef(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);

  const flushPendingUpdate = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const pending = pendingUpdateRef.current;
    pendingUpdateRef.current = null;
    if (pending) {
      onRectChange(pending, { commit: false });
    }
  }, [onRectChange]);

  const scheduleUpdate = useCallback((nextRect) => {
    pendingUpdateRef.current = nextRect;
    if (rafRef.current != null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const pending = pendingUpdateRef.current;
      pendingUpdateRef.current = null;
      if (pending) {
        onRectChange(pending, { commit: false });
      }
    });
  }, [onRectChange]);

  const endInteraction = useCallback((commit = true) => {
    const interaction = interactionRef.current;
    if (!interaction) return;

    flushPendingUpdate();
    interactionRef.current = null;
    setIsDragging(false);
    setIsResizing(false);
    restoreBodyInteractionStyles(bodyCursorRef, bodyUserSelectRef);

    if (commit) {
      const finalRect = interaction.lastValidRect || interaction.lastRect || interaction.startRect;
      onRectChange(finalRect, { commit: true });
    }
  }, [flushPendingUpdate, onRectChange]);

  useEffect(() => {
    if (!isDragging && !isResizing) {
      return;
    }
    const handleBlur = () => endInteraction(true);
    window.addEventListener('blur', handleBlur);
    return () => window.removeEventListener('blur', handleBlur);
  }, [endInteraction, isDragging, isResizing]);

  const handlePointerDown = useCallback((event) => {
    if (!editing) return;
    if (interactionRef.current) return;
    if (event.button != null && event.button !== 0) return;

    const metrics = getCenterMetrics();
    if (!metrics) return;

    const bounds = getViewportBounds(metrics);
    if (!bounds) return;

    const widgetEl = widgetRef.current;
    const widgetScreenRect = widgetEl?.getBoundingClientRect();
    if (!widgetScreenRect) return;

    const edge = getResizeEdgeFromPointer(event, widgetScreenRect, metrics.scale);
    const startPointer = toUnscaledPoint(event.clientX, event.clientY, bounds.metrics);
    const startRect = { ...rect };
    const searchRect = getSearchRect(bounds.metrics);
    const lastValidRect = searchRect && rectsIntersect(startRect, searchRect, 8) ? null : startRect;

    interactionRef.current = {
      kind: edge ? 'resize' : 'drag',
      edge,
      pointerId: event.pointerId,
      metrics: bounds.metrics,
      bounds,
      searchRect,
      startPointer,
      startRect,
      lastRect: startRect,
      lastValidRect,
    };

    event.preventDefault();
    event.stopPropagation();

    if (edge) {
      setIsResizing(true);
      applyBodyInteractionStyles(cursorForResizeEdge(edge), bodyCursorRef, bodyUserSelectRef);
    } else {
      setIsDragging(true);
      applyBodyInteractionStyles('grabbing', bodyCursorRef, bodyUserSelectRef);
    }

    if (event.currentTarget && event.pointerId != null && typeof event.currentTarget.setPointerCapture === 'function') {
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch { }
    }
  }, [editing, getSearchRect, rect]);

  const handlePointerMove = useCallback((event) => {
    if (!editing) return;

    const interaction = interactionRef.current;
    if (!interaction) {
      const metrics = getCenterMetrics();
      const widgetScreenRect = widgetRef.current?.getBoundingClientRect();
      if (!metrics || !widgetScreenRect) return;

      const edge = getResizeEdgeFromPointer(event, widgetScreenRect, metrics.scale);
      const nextCursor = edge ? cursorForResizeEdge(edge) : 'grab';
      if (cursorRef.current !== nextCursor) {
        cursorRef.current = nextCursor;
        event.currentTarget.style.cursor = nextCursor;
      }
      return;
    }

    if (interaction.pointerId != null && event.pointerId != null && event.pointerId !== interaction.pointerId) {
      return;
    }

    const currentPointer = toUnscaledPoint(event.clientX, event.clientY, interaction.metrics);
    const deltaX = currentPointer.x - interaction.startPointer.x;
    const deltaY = currentPointer.y - interaction.startPointer.y;

    const viewport = interaction.bounds;
    const viewportWidth = viewport.maxRight - viewport.minLeft;
    const viewportHeight = viewport.maxBottom - viewport.minTop;
    const maxWidth = Math.max(1, viewportWidth);
    const maxHeight = Math.max(1, viewportHeight);
    const minWidth = Math.min(MIN_WIDGET_WIDTH, maxWidth);
    const minHeight = Math.min(MIN_WIDGET_HEIGHT, maxHeight);
    const limits = {
      minWidth,
      minHeight,
      maxWidth,
      maxHeight,
    };

    let nextRect = interaction.startRect;

    if (interaction.kind === 'drag') {
      nextRect = clampRectToBounds(
        { ...interaction.startRect, left: interaction.startRect.left + deltaX, top: interaction.startRect.top + deltaY },
        viewport,
      );
    } else {
      const { edge, startRect } = interaction;
      let left = startRect.left;
      let right = startRect.left + startRect.width;
      let top = startRect.top;
      let bottom = startRect.top + startRect.height;

      if (edge.includes('left')) {
        left = startRect.left + deltaX;
        const minLeftLimit = Math.max(viewport.minLeft, right - limits.maxWidth);
        const maxLeftLimit = right - limits.minWidth;
        left = clampValue(left, minLeftLimit, maxLeftLimit);
      } else if (edge.includes('right')) {
        right = startRect.left + startRect.width + deltaX;
        const minRightLimit = left + limits.minWidth;
        const maxRightLimit = Math.min(viewport.maxRight, left + limits.maxWidth);
        right = clampValue(right, minRightLimit, maxRightLimit);
      }

      if (edge.includes('top')) {
        top = startRect.top + deltaY;
        const minTopLimit = Math.max(viewport.minTop, bottom - limits.maxHeight);
        const maxTopLimit = bottom - limits.minHeight;
        top = clampValue(top, minTopLimit, maxTopLimit);
      } else if (edge.includes('bottom')) {
        bottom = startRect.top + startRect.height + deltaY;
        const minBottomLimit = top + limits.minHeight;
        const maxBottomLimit = Math.min(viewport.maxBottom, top + limits.maxHeight);
        bottom = clampValue(bottom, minBottomLimit, maxBottomLimit);
      }

      nextRect = { left, top, width: right - left, height: bottom - top };
    }

    if (interaction.searchRect && rectsIntersect(nextRect, interaction.searchRect, 8)) {
      return;
    }

    interaction.lastRect = nextRect;
    interaction.lastValidRect = nextRect;
    scheduleUpdate(nextRect);
  }, [editing, scheduleUpdate]);

  const handlePointerUp = useCallback((event) => {
    const interaction = interactionRef.current;
    if (!interaction) return;
    if (interaction.pointerId != null && event?.pointerId != null && event.pointerId !== interaction.pointerId) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (event.currentTarget && interaction.pointerId != null && typeof event.currentTarget.releasePointerCapture === 'function') {
      try {
        event.currentTarget.releasePointerCapture(interaction.pointerId);
      } catch { }
    }

    endInteraction(true);
  }, [endInteraction]);

  const widgetMin = Math.max(1, Math.min(rect.width, rect.height));

  return (
    <div
      ref={widgetRef}
      className={`desktop-widget ${editing ? 'editing' : ''} ${isDragging ? 'dragging' : ''} ${isResizing ? 'resizing' : ''}`}
      style={{
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        zIndex,
        '--widget-min': `${widgetMin}px`,
      }}
    >
      <div className="desktop-widget-inner">{children}</div>

      {editing ? (
        <div
          className="desktop-widget-hitarea"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
      ) : null}
    </div>
  );
});

DesktopWidgetFrame.displayName = 'DesktopWidgetFrame';

export { DesktopWidgetFrame as default, DesktopWidgetFrame };
