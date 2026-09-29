import { memo, useCallback, useEffect, useRef, useState } from 'react';

import { clampRectToBounds, rectsIntersect } from 'utils/layout/geometry';
import { getCenterMetrics, getViewportBounds, toUnscaledPoint } from 'utils/layout/screenMetrics';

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
  widgetType = 'time',
  widgetShape = 'rectangle',
  widgetSize = 'm',
  widgetVariant = 'card',
  widgetOpacity = 1,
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
    restoreBodyInteractionStyles(bodyCursorRef, bodyUserSelectRef);

    if (commit) {
      const finalRect = interaction.lastValidRect || interaction.lastRect || interaction.startRect;
      onRectChange(finalRect, { commit: true });
    }
  }, [flushPendingUpdate, onRectChange]);

  useEffect(() => {
    if (!isDragging) {
      return;
    }
    const handleBlur = () => endInteraction(true);
    window.addEventListener('blur', handleBlur);
    return () => window.removeEventListener('blur', handleBlur);
  }, [endInteraction, isDragging]);

  const handlePointerDown = useCallback((event) => {
    if (!editing) return;
    if (interactionRef.current) return;
    if (event.button != null && event.button !== 0) return;

    const metrics = getCenterMetrics();
    if (!metrics) return;

    const bounds = getViewportBounds(metrics);
    if (!bounds) return;

    const startPointer = toUnscaledPoint(event.clientX, event.clientY, bounds.metrics);
    const startRect = { ...rect };
    const searchRect = getSearchRect(bounds.metrics);
    const lastValidRect = searchRect && rectsIntersect(startRect, searchRect, 8) ? null : startRect;

    interactionRef.current = {
      kind: 'drag',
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

    setIsDragging(true);
    applyBodyInteractionStyles('grabbing', bodyCursorRef, bodyUserSelectRef);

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
      const nextCursor = 'grab';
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
    let nextRect = interaction.startRect;

    if (interaction.kind === 'drag') {
      nextRect = clampRectToBounds(
        { ...interaction.startRect, left: interaction.startRect.left + deltaX, top: interaction.startRect.top + deltaY },
        viewport,
      );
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
  const isMicro = rect.width < 210 || rect.height < 120;
  const isCompact = !isMicro && (rect.width < 300 || rect.height < 180);

  return (
    <div
      ref={widgetRef}
      className={`desktop-widget desktop-widget-${widgetType} desktop-widget-shape-${widgetShape} desktop-widget-size-${widgetSize} desktop-widget-variant-${widgetVariant} ${editing ? 'editing' : ''} ${isDragging ? 'dragging' : ''} ${isMicro ? 'is-micro' : ''} ${isCompact ? 'is-compact' : ''}`}
      style={{
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        zIndex,
        opacity: widgetOpacity,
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
