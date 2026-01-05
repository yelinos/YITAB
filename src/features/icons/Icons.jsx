/* global chrome, browser */
import { memo, startTransition, useEffect, useLayoutEffect, useState, useCallback, useRef } from 'react';
import EventBus from 'utils/eventbus';

import PaginatedGrid from './components/PaginatedGrid';
import IconsDesktopPortal from './components/IconsDesktopPortal';
import {
    DEFAULT_POSITION_RATIO,
    ICON_CONTAINER_MAX_HEIGHT,
    ICON_CONTAINER_MAX_WIDTH,
    ICON_CONTAINER_MIN_HEIGHT,
    ICON_CONTAINER_MIN_WIDTH,
    ICON_CONTAINER_SCREEN_GUTTER_X,
    ICON_CONTAINER_SCREEN_GUTTER_Y,
    ICON_POSITION_EDIT_KEY,
    ICON_POSITION_STORAGE_KEY,
} from './layout/constants';
import { clampValue, normalizeOrDefaultRatio, normalizeRatio, readStoredRatio, resolveContainerHeight, resolveContainerWidth, resolveGridGap, resolveIconItemSize, resolveIconLabelColor, resolveIconLabelOpacity, resolveIconLabelScale, resolveIconLabelVisible } from './layout/storage';

import './icons.scss';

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

function Icons() {
    const [bookmarks, setBookmarks] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    const [containerWidth, setContainerWidth] = useState(resolveContainerWidth);
    const [containerHeight, setContainerHeight] = useState(resolveContainerHeight);
    const [iconItemSize, setIconItemSize] = useState(resolveIconItemSize);
    const [gridGap, setGridGap] = useState(resolveGridGap);
    const [showIconLabels, setShowIconLabels] = useState(resolveIconLabelVisible);
    const [iconLabelScale, setIconLabelScale] = useState(() => resolveIconLabelScale() / 100);
    const [iconLabelOpacity, setIconLabelOpacity] = useState(() => resolveIconLabelOpacity() / 100);
    const [iconLabelColor, setIconLabelColor] = useState(resolveIconLabelColor);
    const [isPositionEditing, setIsPositionEditing] = useState(
        localStorage.getItem(ICON_POSITION_EDIT_KEY) === 'true'
    );
    const [isDragging, setIsDragging] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    const [position, setPosition] = useState({ left: 0, top: 0 });
    const [isPositionReady, setIsPositionReady] = useState(false);

    const positionRef = useRef(position);
    const positionRatioRef = useRef(readStoredRatio() || DEFAULT_POSITION_RATIO);
    const iconsContainerRef = useRef(null);
    const initRetryRef = useRef(null);
    const bodyCursorRef = useRef(null);
    const bodyUserSelectRef = useRef(null);
    const interactionRef = useRef(null);
    const pendingUpdateRef = useRef(null);
    const rafIdRef = useRef(null);
    const sizeRef = useRef({ width: containerWidth, height: containerHeight });
    const cursorRef = useRef('');

    const updatePosition = useCallback((next) => {
        positionRef.current = next;
        setPosition(next);
    }, []);

    const getScreenScale = useCallback(() => {
        const raw = getComputedStyle(document.documentElement).getPropertyValue('--screen-scale');
        const scale = Number(raw);
        return Number.isFinite(scale) && scale > 0 ? scale : 1;
    }, []);

    const getResizeEdgeFromPointer = useCallback((event) => {
        const container = iconsContainerRef.current;
        if (!container) return null;
        const rect = container.getBoundingClientRect();
        const scale = getScreenScale();
        const hit = Math.max(10, Math.min(16, Math.round(12 * scale)));
        const withinX = event.clientX >= rect.left - hit && event.clientX <= rect.right + hit;
        const withinY = event.clientY >= rect.top - hit && event.clientY <= rect.bottom + hit;
        if (!withinX || !withinY) return null;

        const nearLeft = Math.abs(event.clientX - rect.left) <= hit;
        const nearRight = Math.abs(event.clientX - rect.right) <= hit;
        const nearTop = Math.abs(event.clientY - rect.top) <= hit;
        const nearBottom = Math.abs(event.clientY - rect.bottom) <= hit;

        if (nearTop && nearLeft) return 'top-left';
        if (nearTop && nearRight) return 'top-right';
        if (nearBottom && nearLeft) return 'bottom-left';
        if (nearBottom && nearRight) return 'bottom-right';
        if (nearTop) return 'top';
        if (nearBottom) return 'bottom';
        if (nearLeft) return 'left';
        if (nearRight) return 'right';
        return null;
    }, [getScreenScale]);

    const getCenterMetrics = useCallback(() => {
        const center = document.getElementById('center');
        if (!center) return null;
        const scale = getScreenScale();
        const rect = center.getBoundingClientRect();
        const unscaledWidth = rect.width / scale;
        const unscaledHeight = rect.height / scale;
        return {
            scale,
            originUnscaled: { x: unscaledWidth / 2, y: unscaledHeight / 2 },
            originScreen: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
            width: unscaledWidth,
            height: unscaledHeight,
        };
    }, [getScreenScale]);

    const toUnscaledPoint = useCallback((screenX, screenY, metrics) => {
        return {
            x: (screenX - metrics.originScreen.x) / metrics.scale + metrics.originUnscaled.x,
            y: (screenY - metrics.originScreen.y) / metrics.scale + metrics.originUnscaled.y,
        };
    }, []);

    const getActualDimensions = useCallback((nextWidth, nextHeight) => {
        const screenWidth = window.innerWidth;
        const screenHeight = window.innerHeight;
        const scale = getScreenScale();
        const baseWidth = Number.isFinite(nextWidth) ? nextWidth : containerWidth;
        const baseHeight = Number.isFinite(nextHeight) ? nextHeight : containerHeight;
        const maxWidth = (screenWidth - ICON_CONTAINER_SCREEN_GUTTER_X) / scale;
        const maxHeight = (screenHeight - ICON_CONTAINER_SCREEN_GUTTER_Y) / scale;
        const actualWidth = Math.min(baseWidth, maxWidth);
        const actualHeight = Math.min(baseHeight, maxHeight);
        return { width: actualWidth, height: actualHeight };
    }, [containerWidth, containerHeight, getScreenScale]);

    const restoreInteractionStyles = useCallback(() => {
        if (typeof document === 'undefined') {
            return;
        }
        if (bodyCursorRef.current !== null) {
            document.body.style.cursor = bodyCursorRef.current;
            bodyCursorRef.current = null;
        }
        if (bodyUserSelectRef.current !== null) {
            document.body.style.userSelect = bodyUserSelectRef.current;
            bodyUserSelectRef.current = null;
        }
    }, []);

    const getViewportBounds = useCallback(() => {
        const metrics = getCenterMetrics();
        if (!metrics) return null;
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;

        const minLeft = (0 - metrics.originScreen.x) / metrics.scale + metrics.originUnscaled.x;
        const minTop = (0 - metrics.originScreen.y) / metrics.scale + metrics.originUnscaled.y;

        const maxRight = (viewportWidth - metrics.originScreen.x) / metrics.scale + metrics.originUnscaled.x;
        const maxBottom = (viewportHeight - metrics.originScreen.y) / metrics.scale + metrics.originUnscaled.y;
        return { metrics, minLeft, minTop, maxRight, maxBottom };
    }, [getCenterMetrics]);

    const getPositionBounds = useCallback((nextWidth, nextHeight) => {
        const viewportBounds = getViewportBounds();
        if (!viewportBounds) return null;
        const { width, height } = getActualDimensions(nextWidth, nextHeight);
        const maxLeftRaw = viewportBounds.maxRight - width;
        const maxTopRaw = viewportBounds.maxBottom - height;
        const maxLeft = Math.max(viewportBounds.minLeft, maxLeftRaw);
        const maxTop = Math.max(viewportBounds.minTop, maxTopRaw);
        return {
            metrics: viewportBounds.metrics,
            width,
            height,
            minLeft: viewportBounds.minLeft,
            minTop: viewportBounds.minTop,
            maxLeft,
            maxTop,
        };
    }, [getActualDimensions, getViewportBounds]);

    const persistRatio = useCallback((ratio) => {
        const normalized = normalizeOrDefaultRatio(ratio);
        positionRatioRef.current = normalized;
        localStorage.setItem(ICON_POSITION_STORAGE_KEY, JSON.stringify(normalized));
    }, []);

    const persistDimensions = useCallback((nextWidth, nextHeight) => {
        const width = Number.isFinite(nextWidth) ? nextWidth : containerWidth;
        const height = Number.isFinite(nextHeight) ? nextHeight : containerHeight;
        localStorage.setItem('iconContainerWidth', String(width));
        localStorage.setItem('iconContainerHeight', String(height));
    }, [containerWidth, containerHeight]);

    const persistPositionRatio = useCallback((nextWidth, nextHeight) => {
        const bounds = getPositionBounds(nextWidth, nextHeight);
        if (!bounds) return;
        const rangeLeft = bounds.maxLeft - bounds.minLeft;
        const rangeTop = bounds.maxTop - bounds.minTop;
        const newRatioX = rangeLeft > 0 ? (positionRef.current.left - bounds.minLeft) / rangeLeft : 0.5;
        const newRatioY = rangeTop > 0 ? (positionRef.current.top - bounds.minTop) / rangeTop : 0.5;
        persistRatio({ x: newRatioX, y: newRatioY });
    }, [getPositionBounds, persistRatio]);

    const persistDimensionsRef = useRef(persistDimensions);
    const persistPositionRatioRef = useRef(persistPositionRatio);

    useEffect(() => {
        persistDimensionsRef.current = persistDimensions;
    }, [persistDimensions]);

    useEffect(() => {
        persistPositionRatioRef.current = persistPositionRatio;
    }, [persistPositionRatio]);

    useEffect(() => {
        sizeRef.current = { width: containerWidth, height: containerHeight };
    }, [containerWidth, containerHeight]);

    const applyPositionFromRatio = useCallback((retryCount = 0) => {
        if (isResizing) {
            return;
        }
        const bounds = getPositionBounds();
        if (!bounds) {
            if (retryCount < 20) {
                initRetryRef.current = requestAnimationFrame(() => {
                    applyPositionFromRatio(retryCount + 1);
                });
            }
            return;
        }
        if (retryCount < 3) {
            initRetryRef.current = requestAnimationFrame(() => {
                applyPositionFromRatio(retryCount + 1);
            });
            return;
        }
        const ratio = normalizeRatio(positionRatioRef.current) || DEFAULT_POSITION_RATIO;
        const rangeLeft = bounds.maxLeft - bounds.minLeft;
        const rangeTop = bounds.maxTop - bounds.minTop;
        let left = Math.round(bounds.minLeft + rangeLeft * ratio.x);
        let top = Math.round(bounds.minTop + rangeTop * ratio.y);
        left = clampValue(left, bounds.minLeft, bounds.maxLeft);
        top = clampValue(top, bounds.minTop, bounds.maxTop);
        updatePosition({ left, top });
        setIsPositionReady(true);
    }, [getPositionBounds, updatePosition, isResizing]);

    useLayoutEffect(() => {
        if (isResizing) {
            return;
        }
        applyPositionFromRatio();
        return () => {
            if (initRetryRef.current) {
                cancelAnimationFrame(initRetryRef.current);
            }
        };
    }, [applyPositionFromRatio, containerWidth, containerHeight, isPositionEditing, isResizing]);

    useEffect(() => {
        const handleResize = () => applyPositionFromRatio();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [applyPositionFromRatio]);

    // 获取书签数据
    useEffect(() => {
        const fetchBookmarks = async () => {
            setIsLoading(true);
            setError(null);

            const runtime = globalThis.chrome?.runtime || globalThis.browser?.runtime;
            if (!runtime?.sendMessage) {
                setError('浏览器 API 不可用');
                setIsLoading(false);
                return;
            }

            try {
                runtime.sendMessage({ type: 'getBookmarks' }, (response) => {
                    if (runtime.lastError) {
                        setError(runtime.lastError.message);
                        setIsLoading(false);
                        return;
                    }
                    startTransition(() => {
                        if (response?.success && response.bookmarks) {
                            setBookmarks(response.bookmarks);
                        } else {
                            setError(response?.error || '获取书签失败');
                        }
                        setIsLoading(false);
                    });
                });
            } catch (err) {
                setError(err.message);
                setIsLoading(false);
            }
        };

        fetchBookmarks();
    }, []);

    // 监听刷新事件
    useEffect(() => {
        const handleRefresh = (category) => {
            if (category === 'icons' || category === 'iconStyle' || category === 'widgets') {
                startTransition(() => {
                    setContainerWidth(resolveContainerWidth());
                    setContainerHeight(resolveContainerHeight());
                    setIconItemSize(resolveIconItemSize());
                    setGridGap(resolveGridGap());
                    setShowIconLabels(resolveIconLabelVisible());
                    setIconLabelScale(resolveIconLabelScale() / 100);
                    setIconLabelOpacity(resolveIconLabelOpacity() / 100);
                    setIconLabelColor(resolveIconLabelColor());
                });
                requestAnimationFrame(() => applyPositionFromRatio());
            }
        };

        EventBus.on('refresh', handleRefresh);
        return () => EventBus.off('refresh', handleRefresh);
    }, [resolveContainerWidth, resolveContainerHeight, resolveIconItemSize, resolveGridGap, applyPositionFromRatio, resolveIconLabelVisible, resolveIconLabelScale, resolveIconLabelOpacity, resolveIconLabelColor]);

    // 监听位置编辑事件
    useEffect(() => {
        const handlePositionEdit = () => {
            setIsPositionEditing(localStorage.getItem(ICON_POSITION_EDIT_KEY) === 'true');
        };

        EventBus.on('icon-position-edit', handlePositionEdit);
        return () => EventBus.off('icon-position-edit', handlePositionEdit);
    }, []);

    const getResizeConstraints = useCallback(() => {
        const bounds = getViewportBounds();
        if (!bounds) return null;

        const maxWidthByScreen =
            (window.innerWidth - ICON_CONTAINER_SCREEN_GUTTER_X) / bounds.metrics.scale;
        const maxHeightByScreen =
            (window.innerHeight - ICON_CONTAINER_SCREEN_GUTTER_Y) / bounds.metrics.scale;
        const maxWidthByBounds = bounds.maxRight - bounds.minLeft;
        const maxHeightByBounds = bounds.maxBottom - bounds.minTop;

        const maxWidth = Math.min(ICON_CONTAINER_MAX_WIDTH, maxWidthByScreen, maxWidthByBounds);
        const maxHeight = Math.min(ICON_CONTAINER_MAX_HEIGHT, maxHeightByScreen, maxHeightByBounds);

        return {
            bounds,
            limits: {
                minWidth: Math.min(ICON_CONTAINER_MIN_WIDTH, maxWidth),
                maxWidth,
                minHeight: Math.min(ICON_CONTAINER_MIN_HEIGHT, maxHeight),
                maxHeight,
            },
        };
    }, [getViewportBounds]);

    const applyInteractionStyles = useCallback((cursor) => {
        if (typeof document === 'undefined') return;
        if (bodyCursorRef.current === null) {
            bodyCursorRef.current = document.body.style.cursor;
        }
        if (bodyUserSelectRef.current === null) {
            bodyUserSelectRef.current = document.body.style.userSelect;
        }
        if (cursor) {
            document.body.style.cursor = cursor;
        }
        document.body.style.userSelect = 'none';
    }, []);

    const applyUpdateImmediate = useCallback((update) => {
        const nextWidth = Number(update?.width);
        const nextHeight = Number(update?.height);
        const nextLeft = Number(update?.left);
        const nextTop = Number(update?.top);

        if (Number.isFinite(nextWidth) && nextWidth !== sizeRef.current.width) {
            sizeRef.current.width = nextWidth;
            setContainerWidth(nextWidth);
        }
        if (Number.isFinite(nextHeight) && nextHeight !== sizeRef.current.height) {
            sizeRef.current.height = nextHeight;
            setContainerHeight(nextHeight);
        }
        if (
            Number.isFinite(nextLeft) &&
            Number.isFinite(nextTop) &&
            (nextLeft !== positionRef.current.left || nextTop !== positionRef.current.top)
        ) {
            updatePosition({ left: nextLeft, top: nextTop });
        }
    }, [updatePosition]);

    const flushPendingUpdate = useCallback(() => {
        if (rafIdRef.current != null) {
            cancelAnimationFrame(rafIdRef.current);
            rafIdRef.current = null;
        }
        const pending = pendingUpdateRef.current;
        pendingUpdateRef.current = null;
        if (pending) {
            applyUpdateImmediate(pending);
        }
    }, [applyUpdateImmediate]);

    const scheduleUpdate = useCallback((update) => {
        pendingUpdateRef.current = update;
        if (rafIdRef.current != null) {
            return;
        }
        rafIdRef.current = requestAnimationFrame(() => {
            rafIdRef.current = null;
            const pending = pendingUpdateRef.current;
            pendingUpdateRef.current = null;
            if (pending) {
                applyUpdateImmediate(pending);
            }
        });
    }, [applyUpdateImmediate]);

    const handleEditPointerDown = useCallback((event) => {
        if (!isPositionEditing) return;
        if (interactionRef.current) return;
        if (event.button != null && event.button !== 0) return;
        if (event.target.closest('.icons-edit-confirm')) return;

        event.preventDefault();
        event.stopPropagation();

        const edge = getResizeEdgeFromPointer(event);
        if (edge) {
            const constraints = getResizeConstraints();
            if (!constraints) return;
            const { width: actualWidth, height: actualHeight } = getActualDimensions();
            const startLeft = positionRef.current.left;
            const startTop = positionRef.current.top;
            const startRect = { left: startLeft, top: startTop, width: actualWidth, height: actualHeight };
            const startPointer = toUnscaledPoint(event.clientX, event.clientY, constraints.bounds.metrics);

            interactionRef.current = {
                kind: 'resize',
                edge,
                pointerId: event.pointerId,
                metrics: constraints.bounds.metrics,
                startPointer,
                startRect,
                lastRect: startRect,
                bounds: constraints.bounds,
                limits: constraints.limits,
            };
            setIsResizing(true);
            applyInteractionStyles(cursorForResizeEdge(edge));
        } else {
            const bounds = getPositionBounds();
            if (!bounds) return;
            const startPointer = toUnscaledPoint(event.clientX, event.clientY, bounds.metrics);
            interactionRef.current = {
                kind: 'drag',
                pointerId: event.pointerId,
                metrics: bounds.metrics,
                bounds,
                startPointer,
                startLeft: positionRef.current.left,
                startTop: positionRef.current.top,
            };
            setIsDragging(true);
            applyInteractionStyles('grabbing');
        }

        if (event.currentTarget && event.pointerId != null && typeof event.currentTarget.setPointerCapture === 'function') {
            try {
                event.currentTarget.setPointerCapture(event.pointerId);
            } catch { }
        }
    }, [
        applyInteractionStyles,
        getActualDimensions,
        getPositionBounds,
        getResizeConstraints,
        getResizeEdgeFromPointer,
        isPositionEditing,
        toUnscaledPoint,
    ]);

    const handleEditPointerMove = useCallback((event) => {
        if (!isPositionEditing) return;
        const interaction = interactionRef.current;
        if (!interaction) {
            const edge = getResizeEdgeFromPointer(event);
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

        if (interaction.kind === 'drag') {
            const bounds = interaction.bounds;
            const left = clampValue(interaction.startLeft + deltaX, bounds.minLeft, bounds.maxLeft);
            const top = clampValue(interaction.startTop + deltaY, bounds.minTop, bounds.maxTop);
            scheduleUpdate({ left, top });
            return;
        }

        const { edge, startRect, bounds, limits } = interaction;

        let left = startRect.left;
        let right = startRect.left + startRect.width;
        let top = startRect.top;
        let bottom = startRect.top + startRect.height;

        if (edge.includes('left')) {
            left = startRect.left + deltaX;
            const minLeftLimit = Math.max(bounds.minLeft, right - limits.maxWidth);
            const maxLeftLimit = right - limits.minWidth;
            left = clampValue(left, minLeftLimit, maxLeftLimit);
        } else if (edge.includes('right')) {
            right = startRect.left + startRect.width + deltaX;
            const minRightLimit = left + limits.minWidth;
            const maxRightLimit = Math.min(bounds.maxRight, left + limits.maxWidth);
            right = clampValue(right, minRightLimit, maxRightLimit);
        }

        if (edge.includes('top')) {
            top = startRect.top + deltaY;
            const minTopLimit = Math.max(bounds.minTop, bottom - limits.maxHeight);
            const maxTopLimit = bottom - limits.minHeight;
            top = clampValue(top, minTopLimit, maxTopLimit);
        } else if (edge.includes('bottom')) {
            bottom = startRect.top + startRect.height + deltaY;
            const minBottomLimit = top + limits.minHeight;
            const maxBottomLimit = Math.min(bounds.maxBottom, top + limits.maxHeight);
            bottom = clampValue(bottom, minBottomLimit, maxBottomLimit);
        }

        const width = right - left;
        const height = bottom - top;
        const rect = { left, top, width, height };
        interaction.lastRect = rect;
        scheduleUpdate(rect);
    }, [getResizeEdgeFromPointer, isPositionEditing, scheduleUpdate, toUnscaledPoint]);

    const handleEditPointerUp = useCallback((event) => {
        const interaction = interactionRef.current;
        if (!interaction) return;
        if (interaction.pointerId != null && event?.pointerId != null && event.pointerId !== interaction.pointerId) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        flushPendingUpdate();
        interactionRef.current = null;

        if (interaction.kind === 'resize') {
            const rect = interaction.lastRect || interaction.startRect;
            applyUpdateImmediate(rect);
            setIsResizing(false);
            persistDimensionsRef.current(rect.width, rect.height);
            persistPositionRatioRef.current(rect.width, rect.height);
            EventBus.emitBuffered('refresh', 'icons');
        } else {
            setIsDragging(false);
            persistPositionRatioRef.current();
        }

        if (event.currentTarget && interaction.pointerId != null && typeof event.currentTarget.releasePointerCapture === 'function') {
            try {
                event.currentTarget.releasePointerCapture(interaction.pointerId);
            } catch { }
        }
        restoreInteractionStyles();
    }, [applyUpdateImmediate, flushPendingUpdate, restoreInteractionStyles]);

    useEffect(() => {
        if (!isDragging && !isResizing) {
            return;
        }
        const handleBlur = () => {
            const interaction = interactionRef.current;
            if (!interaction) return;
            flushPendingUpdate();
            interactionRef.current = null;
            if (interaction.kind === 'resize') {
                const rect = interaction.lastRect || interaction.startRect;
                applyUpdateImmediate(rect);
                setIsResizing(false);
                persistDimensionsRef.current(rect.width, rect.height);
                persistPositionRatioRef.current(rect.width, rect.height);
                EventBus.emitBuffered('refresh', 'icons');
            } else {
                setIsDragging(false);
                persistPositionRatioRef.current();
            }
            restoreInteractionStyles();
        };

        window.addEventListener('blur', handleBlur);
        return () => window.removeEventListener('blur', handleBlur);
    }, [applyUpdateImmediate, flushPendingUpdate, isDragging, isResizing, restoreInteractionStyles]);

    const confirmPosition = useCallback(() => {
        flushPendingUpdate();
        localStorage.setItem(ICON_POSITION_EDIT_KEY, 'false');
        persistDimensions(sizeRef.current.width, sizeRef.current.height);
        persistPositionRatio(sizeRef.current.width, sizeRef.current.height);
        setIsPositionEditing(false);
        setIsDragging(false);
        setIsResizing(false);
        interactionRef.current = null;
        restoreInteractionStyles();
        cursorRef.current = '';
        EventBus.emitBuffered('refresh', 'icons');
    }, [flushPendingUpdate, persistDimensions, persistPositionRatio, restoreInteractionStyles]);

    const handleNavigate = useCallback((url) => {
        window.location.href = url;
    }, []);

    const showIcons = localStorage.getItem('iconBookmarks') !== 'false';
    if (!showIcons) {
        return null;
    }

    const { width: actualWidth, height: actualHeight } = getActualDimensions();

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
