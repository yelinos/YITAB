/* global chrome, browser */
import variables from 'config/variables';
import { memo, useEffect, useLayoutEffect, useState, useCallback, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { MdAdd, MdLink, MdDragIndicator, MdCheck } from 'react-icons/md';
import EventBus from 'utils/eventbus';

import './icons.scss';

// 常量定义
const ICON_POSITION_STORAGE_KEY = 'iconPositionCustom';
const ICON_POSITION_EDIT_KEY = 'iconPositionEditing';
const DEFAULT_POSITION_RATIO = { x: 0.5, y: 0.7 };
const ICON_CONTAINER_MIN_WIDTH = 200;
const ICON_CONTAINER_MAX_WIDTH = 1500;
const ICON_CONTAINER_MIN_HEIGHT = 100;
const ICON_CONTAINER_MAX_HEIGHT = 1000;
const ICON_CONTAINER_SCREEN_GUTTER_X = 0;
const ICON_CONTAINER_SCREEN_GUTTER_Y = 0;

const clampValue = (value, min, max) => Math.min(max, Math.max(min, value));

const normalizeRatio = (ratio) => {
    const x = Number(ratio?.x);
    const y = Number(ratio?.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
        return null;
    }
    return { x: clampValue(x, 0, 1), y: clampValue(y, 0, 1) };
};

const readStoredRatio = () => {
    try {
        const raw = localStorage.getItem(ICON_POSITION_STORAGE_KEY);
        if (!raw) return null;
        return normalizeRatio(JSON.parse(raw));
    } catch {
        return null;
    }
};

// 获取网站 favicon
const getFaviconUrl = (url) => {
    try {
        const urlObj = new URL(url);
        return `https://www.google.com/s2/favicons?domain=${urlObj.hostname}&sz=128`;
    } catch {
        return null;
    }
};

// 生成柔和背景色
const getIconBackgroundColor = (url) => {
    if (!url) return 'rgba(200, 200, 200, 0.8)';
    let hash = 0;
    for (let i = 0; i < url.length; i++) {
        hash = url.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hue = Math.abs(hash) % 360;
    return `hsl(${hue}, 60%, 94%)`;
};

// 单个应用图标
const AppIcon = memo(({ item, size, onNavigate }) => {
    const [imgError, setImgError] = useState(false);
    const [imgLoaded, setImgLoaded] = useState(false);
    const faviconUrl = item.url ? getFaviconUrl(item.url) : null;
    const bgColor = getIconBackgroundColor(item.url);

    const handleClick = useCallback((e) => {
        e.stopPropagation();
        if (item.url) {
            onNavigate(item.url);
        }
    }, [item.url, onNavigate]);

    const fontSize = Math.max(10, size * 0.18);

    const displayName = item.title || (item.url ? (() => {
        try {
            return new URL(item.url).hostname.replace(/^www\./, '').split('.')[0];
        } catch {
            return '链接';
        }
    })() : '未命名');

    return (
        <button
            type="button"
            className="desktop-icon"
            onClick={handleClick}
            title={item.title || item.url}
            style={{ '--font-size': `${fontSize}px` }}
        >
            <div
                className="desktop-icon-box"
                style={{
                    width: size,
                    height: size,
                    backgroundColor: bgColor,
                }}
            >
                {faviconUrl && !imgError ? (
                    <img
                        src={faviconUrl}
                        alt=""
                        className={imgLoaded ? 'loaded' : ''}
                        onLoad={() => setImgLoaded(true)}
                        onError={() => setImgError(true)}
                        loading="lazy"
                    />
                ) : (
                    <div className="desktop-icon-fallback">
                        <MdLink />
                    </div>
                )}
            </div>
            <span className="desktop-icon-name">{displayName}</span>
        </button>
    );
});

AppIcon.displayName = 'AppIcon';

// 添加按钮
const AddButton = memo(({ size }) => {
    const handleClick = useCallback((e) => {
        e.stopPropagation();
        window.open('chrome://bookmarks/', '_blank');
    }, []);

    return (
        <button
            type="button"
            className="desktop-icon add-button"
            onClick={handleClick}
            title="添加书签"
        >
            <div
                className="desktop-icon-box add-box"
                style={{ width: size, height: size }}
            >
                <MdAdd />
            </div>
            <span className="desktop-icon-name">添加图标</span>
        </button>
    );
});

AddButton.displayName = 'AddButton';

// 递归展平书签树
const flattenBookmarks = (items, result = []) => {
    if (!items || !Array.isArray(items)) return result;
    for (const item of items) {
        if (item.url) {
            result.push(item);
        } else if (item.children && item.children.length > 0) {
            flattenBookmarks(item.children, result);
        }
    }
    return result;
};

// 分页图标网格
const PaginatedGrid = memo(({ bookmarks, iconSize, gridGap, containerWidth, containerHeight, onNavigate }) => {
    const [currentPage, setCurrentPage] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [dragOffset, setDragOffset] = useState(0);
    const containerRef = useRef(null);
    const dragStateRef = useRef(null);
    const dragOffsetRef = useRef(0);
    const containerWidthRef = useRef(containerWidth);
    const totalPagesRef = useRef(1);

    const allLinks = useMemo(() => flattenBookmarks(bookmarks), [bookmarks]);

    const itemWidth = iconSize + 16;
    const itemHeight = iconSize + 28;

    const allItems = [...allLinks, { id: '__add__', isAddButton: true }];

    const PAGE_PADDING = 8;
    const PAGE_PADDING_TOTAL = PAGE_PADDING * 2;
    const INDICATOR_RESERVE_HEIGHT = 20;
    const MIN_ROW_GAP = 4;

    const computeLayout = (reserveBottom) => {
        const availableWidth = Math.max(0, containerWidth - PAGE_PADDING_TOTAL);
        const availableHeight = Math.max(
            0,
            containerHeight - PAGE_PADDING_TOTAL - reserveBottom
        );

        const cols = Math.max(
            1,
            Math.floor((availableWidth + gridGap) / (itemWidth + gridGap))
        );
        const rows = Math.max(
            1,
            Math.floor((availableHeight + MIN_ROW_GAP) / (itemHeight + MIN_ROW_GAP))
        );

        const rowGapFit =
            rows > 1 ? (availableHeight - rows * itemHeight) / (rows - 1) : 0;
        const rowGap = Math.min(gridGap, Math.max(MIN_ROW_GAP, rowGapFit));
        const alignContent = rowGapFit > gridGap ? 'space-between' : 'start';

        return {
            cols,
            rows,
            rowGap,
            alignContent,
            itemsPerPage: cols * rows,
        };
    };

    let layout = computeLayout(0);
    let totalPages = Math.max(1, Math.ceil(allItems.length / layout.itemsPerPage));

    const reserveBottom = totalPages > 1 ? INDICATOR_RESERVE_HEIGHT : 0;
    layout = computeLayout(reserveBottom);
    totalPages = Math.max(1, Math.ceil(allItems.length / layout.itemsPerPage));

    const { cols, rowGap, alignContent, itemsPerPage } = layout;
    const showIndicators = totalPages > 1;

    useEffect(() => {
        containerWidthRef.current = containerWidth;
    }, [containerWidth]);

    useEffect(() => {
        totalPagesRef.current = totalPages;
    }, [totalPages]);

    const pages = useMemo(() => {
        const result = [];
        for (let i = 0; i < totalPages; i++) {
            result.push(allItems.slice(i * itemsPerPage, (i + 1) * itemsPerPage));
        }
        return result;
    }, [allItems, itemsPerPage, totalPages]);

    useEffect(() => {
        if (currentPage >= totalPages) {
            setCurrentPage(Math.max(0, totalPages - 1));
        }
    }, [currentPage, totalPages]);

    const handleDragMove = useCallback((event) => {
        const state = dragStateRef.current;
        if (!state) return;
        if (state.pointerId != null && event.pointerId != null && event.pointerId !== state.pointerId) {
            return;
        }

        const offset = event.clientX - state.startX;
        dragOffsetRef.current = offset;
        setDragOffset(offset);
    }, []);

    const handleDragEnd = useCallback((event) => {
        const state = dragStateRef.current;
        if (!state) return;
        if (state.pointerId != null && event?.pointerId != null && event.pointerId !== state.pointerId) {
            return;
        }

        dragStateRef.current = null;
        setIsDragging(false);

        const offset = dragOffsetRef.current;
        dragOffsetRef.current = 0;
        setDragOffset(0);

        const threshold = containerWidthRef.current * 0.2;
        if (offset > threshold) {
            setCurrentPage((prev) => Math.max(0, prev - 1));
        } else if (offset < -threshold) {
            const maxPage = Math.max(0, totalPagesRef.current - 1);
            setCurrentPage((prev) => Math.min(maxPage, prev + 1));
        }

        window.removeEventListener('pointermove', handleDragMove);
        window.removeEventListener('pointerup', handleDragEnd);
        window.removeEventListener('pointercancel', handleDragEnd);
        window.removeEventListener('mousemove', handleDragMove);
        window.removeEventListener('mouseup', handleDragEnd);
        window.removeEventListener('blur', handleDragEnd);
    }, [handleDragMove]);

    const cancelDrag = useCallback(() => {
        if (!dragStateRef.current && !isDragging) {
            return;
        }
        dragStateRef.current = null;
        dragOffsetRef.current = 0;
        setIsDragging(false);
        setDragOffset(0);

        window.removeEventListener('pointermove', handleDragMove);
        window.removeEventListener('pointerup', handleDragEnd);
        window.removeEventListener('pointercancel', handleDragEnd);
        window.removeEventListener('mousemove', handleDragMove);
        window.removeEventListener('mouseup', handleDragEnd);
        window.removeEventListener('blur', handleDragEnd);
    }, [handleDragEnd, handleDragMove, isDragging]);

    const handleWheel = useCallback((e) => {
        e.preventDefault();
        cancelDrag();
        if (e.deltaX > 30 || e.deltaY > 30) {
            setCurrentPage((prev) => Math.min(totalPages - 1, prev + 1));
        } else if (e.deltaX < -30 || e.deltaY < -30) {
            setCurrentPage((prev) => Math.max(0, prev - 1));
        }
    }, [cancelDrag, totalPages]);

    const handleDragStart = useCallback((event) => {
        if (event.target.closest('.desktop-icon')) return;
        if (dragStateRef.current) return;
        if (event.button && event.button !== 0) return;

        event.preventDefault();
        dragStateRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
        };
        dragOffsetRef.current = 0;
        setIsDragging(true);
        setDragOffset(0);

        const element = containerRef.current;
        if (element && event.pointerId != null && typeof element.setPointerCapture === 'function') {
            try {
                element.setPointerCapture(event.pointerId);
            } catch { }
        }

        window.addEventListener('pointermove', handleDragMove);
        window.addEventListener('pointerup', handleDragEnd);
        window.addEventListener('pointercancel', handleDragEnd);
        window.addEventListener('mousemove', handleDragMove);
        window.addEventListener('mouseup', handleDragEnd);
        window.addEventListener('blur', handleDragEnd);
    }, [handleDragEnd, handleDragMove]);

    useEffect(() => {
        return () => {
            window.removeEventListener('pointermove', handleDragMove);
            window.removeEventListener('pointerup', handleDragEnd);
            window.removeEventListener('pointercancel', handleDragEnd);
            window.removeEventListener('mousemove', handleDragMove);
            window.removeEventListener('mouseup', handleDragEnd);
            window.removeEventListener('blur', handleDragEnd);
        };
    }, [handleDragEnd, handleDragMove]);

    const translateX = -currentPage * containerWidth + (isDragging ? dragOffset : 0);

    return (
        <div
            className="paginated-container"
            ref={containerRef}
            onWheel={handleWheel}
            onPointerDown={handleDragStart}
            onMouseDown={handleDragStart}
        >
            <div
                className="pages-wrapper"
                style={{
                    height: showIndicators
                        ? `calc(100% - ${INDICATOR_RESERVE_HEIGHT}px)`
                        : '100%',
                    transform: `translateX(${translateX}px)`,
                    transition: isDragging ? 'none' : 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
                    width: `${totalPages * containerWidth}px`,
                }}
            >
                {pages.map((pageItems, pageIndex) => (
                    <div
                        key={pageIndex}
                        className="desktop-page"
                        style={{
                            width: containerWidth,
                            columnGap: `${gridGap}px`,
                            rowGap: `${rowGap}px`,
                            alignContent,
                            gridTemplateColumns: `repeat(${cols}, ${itemWidth}px)`,
                        }}
                    >
                        {pageItems.map((item) =>
                            item.isAddButton ? (
                                <AddButton key="add" size={iconSize} />
                            ) : (
                                <AppIcon
                                    key={item.id}
                                    item={item}
                                    size={iconSize}
                                    onNavigate={onNavigate}
                                />
                            )
                        )}
                    </div>
                ))}
            </div>

            {showIndicators && (
                <div className="page-indicators">
                    {Array.from({ length: totalPages }).map((_, index) => (
                        <button
                            key={index}
                            type="button"
                            className={`page-dot ${index === currentPage ? 'active' : ''}`}
                            onClick={() => {
                                cancelDrag();
                                setCurrentPage(index);
                            }}
                            aria-label={`第 ${index + 1} 页`}
                        />
                    ))}
                </div>
            )}
        </div>
    );
});

PaginatedGrid.displayName = 'PaginatedGrid';

function Icons() {
    const [bookmarks, setBookmarks] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    const resolveContainerWidth = useCallback(() => {
        const stored = Number(localStorage.getItem('iconContainerWidth'));
        if (!Number.isFinite(stored) || stored <= 0) return 700;
        return Math.max(ICON_CONTAINER_MIN_WIDTH, Math.min(ICON_CONTAINER_MAX_WIDTH, stored));
    }, []);

    const resolveContainerHeight = useCallback(() => {
        const stored = Number(localStorage.getItem('iconContainerHeight'));
        if (!Number.isFinite(stored) || stored <= 0) return 200;
        return Math.max(ICON_CONTAINER_MIN_HEIGHT, Math.min(ICON_CONTAINER_MAX_HEIGHT, stored));
    }, []);

    const resolveIconItemSize = useCallback(() => {
        const stored = Number(localStorage.getItem('iconItemSize'));
        if (!Number.isFinite(stored) || stored <= 0) return 56;
        return Math.max(40, Math.min(80, stored));
    }, []);

    const resolveGridGap = useCallback(() => {
        const stored = Number(localStorage.getItem('iconGridGap'));
        if (!Number.isFinite(stored) || stored <= 0) return 16;
        return Math.max(8, Math.min(32, stored));
    }, []);

    const [containerWidth, setContainerWidth] = useState(() => resolveContainerWidth());
    const [containerHeight, setContainerHeight] = useState(() => resolveContainerHeight());
    const [iconItemSize, setIconItemSize] = useState(() => resolveIconItemSize());
    const [gridGap, setGridGap] = useState(() => resolveGridGap());
    const [isPositionEditing, setIsPositionEditing] = useState(
        localStorage.getItem(ICON_POSITION_EDIT_KEY) === 'true'
    );
    const [isDragging, setIsDragging] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    const [position, setPosition] = useState({ left: 0, top: 0 });
    const [isPositionReady, setIsPositionReady] = useState(false);

    const positionRef = useRef(position);
    const positionRatioRef = useRef(readStoredRatio() || DEFAULT_POSITION_RATIO);
    const dragStateRef = useRef(null);
    const resizeStateRef = useRef(null);
    const iconsContainerRef = useRef(null);
    const iconsMainRef = useRef(null);
    const initRetryRef = useRef(null);

    const updatePosition = useCallback((next) => {
        positionRef.current = next;
        setPosition(next);
    }, []);

    const getResizeEdgeFromPointer = useCallback((event) => {
        const container = iconsContainerRef.current;
        if (!container) return null;
        const rect = container.getBoundingClientRect();
        const hit = 10;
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
    }, []);

    const getScreenScale = useCallback(() => {
        const raw = getComputedStyle(document.documentElement).getPropertyValue('--screen-scale');
        const scale = Number(raw);
        return Number.isFinite(scale) && scale > 0 ? scale : 1;
    }, []);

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
        const normalized = normalizeRatio(ratio) || DEFAULT_POSITION_RATIO;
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
                    if (response?.success && response.bookmarks) {
                        setBookmarks(response.bookmarks);
                    } else {
                        setError(response?.error || '获取书签失败');
                    }
                    setIsLoading(false);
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
                setContainerWidth(resolveContainerWidth());
                setContainerHeight(resolveContainerHeight());
                setIconItemSize(resolveIconItemSize());
                setGridGap(resolveGridGap());
                requestAnimationFrame(() => applyPositionFromRatio());
            }
        };

        EventBus.on('refresh', handleRefresh);
        return () => EventBus.off('refresh', handleRefresh);
    }, [resolveContainerWidth, resolveContainerHeight, resolveIconItemSize, resolveGridGap, applyPositionFromRatio]);

    // 监听位置编辑事件
    useEffect(() => {
        const handlePositionEdit = () => {
            setIsPositionEditing(localStorage.getItem(ICON_POSITION_EDIT_KEY) === 'true');
        };

        EventBus.on('icon-position-edit', handlePositionEdit);
        return () => EventBus.off('icon-position-edit', handlePositionEdit);
    }, []);

    // 调整大小处理（Windows 窗口式）
    const getResizeConstraints = useCallback(() => {
        const bounds = getViewportBounds();
        if (!bounds) return null;

        const maxWidthByScreen = (window.innerWidth - ICON_CONTAINER_SCREEN_GUTTER_X) / bounds.metrics.scale;
        const maxHeightByScreen = (window.innerHeight - ICON_CONTAINER_SCREEN_GUTTER_Y) / bounds.metrics.scale;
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

    const handleResizeMove = useCallback((event) => {
        const state = resizeStateRef.current;
        if (!state) return;
        if (state.pointerId != null && event.pointerId != null && event.pointerId !== state.pointerId) {
            return;
        }

        const { bounds, limits, edge } = state;
        const deltaX = (event.clientX - state.startX) / bounds.metrics.scale;
        const deltaY = (event.clientY - state.startY) / bounds.metrics.scale;

        let left = state.startLeft;
        let right = state.startLeft + state.startWidth;
        let top = state.startTop;
        let bottom = state.startTop + state.startHeight;

        if (edge.includes('left')) {
            left = state.startLeft + deltaX;
            const minLeftLimit = Math.max(bounds.minLeft, right - limits.maxWidth);
            const maxLeftLimit = right - limits.minWidth;
            left = clampValue(left, minLeftLimit, maxLeftLimit);
        } else if (edge.includes('right')) {
            right = state.startLeft + state.startWidth + deltaX;
            const minRightLimit = left + limits.minWidth;
            const maxRightLimit = Math.min(bounds.maxRight, left + limits.maxWidth);
            right = clampValue(right, minRightLimit, maxRightLimit);
        }

        if (edge.includes('top')) {
            top = state.startTop + deltaY;
            const minTopLimit = Math.max(bounds.minTop, bottom - limits.maxHeight);
            const maxTopLimit = bottom - limits.minHeight;
            top = clampValue(top, minTopLimit, maxTopLimit);
        } else if (edge.includes('bottom')) {
            bottom = state.startTop + state.startHeight + deltaY;
            const minBottomLimit = top + limits.minHeight;
            const maxBottomLimit = Math.min(bounds.maxBottom, top + limits.maxHeight);
            bottom = clampValue(bottom, minBottomLimit, maxBottomLimit);
        }

        const width = right - left;
        const height = bottom - top;

        state.lastRect = { left, top, width, height };
        setContainerWidth(width);
        setContainerHeight(height);
        if (left !== positionRef.current.left || top !== positionRef.current.top) {
            updatePosition({ left, top });
        }
    }, [updatePosition]);

    const handleResizeEnd = useCallback((event) => {
        const state = resizeStateRef.current;
        if (!state) return;
        if (state.pointerId != null && event?.pointerId != null && event.pointerId !== state.pointerId) {
            return;
        }

        resizeStateRef.current = null;
        setIsResizing(false);

        const rect = state.lastRect || {
            left: state.startLeft,
            top: state.startTop,
            width: state.startWidth,
            height: state.startHeight,
        };
        persistDimensionsRef.current(rect.width, rect.height);
        persistPositionRatioRef.current(rect.width, rect.height);
        EventBus.emitBuffered('refresh', 'icons');

        window.removeEventListener('pointermove', handleResizeMove);
        window.removeEventListener('pointerup', handleResizeEnd);
        window.removeEventListener('pointercancel', handleResizeEnd);
        window.removeEventListener('mousemove', handleResizeMove);
        window.removeEventListener('mouseup', handleResizeEnd);
    }, [handleResizeMove]);

    const startResize = useCallback((edge, event) => {
        if (!isPositionEditing) return;
        if (resizeStateRef.current) return;
        if (event.button && event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();

        const constraints = getResizeConstraints();
        if (!constraints) return;

        const { width: actualWidth, height: actualHeight } = getActualDimensions();
        const startLeft = positionRef.current.left;
        const startTop = positionRef.current.top;
        const startWidth = actualWidth;
        const startHeight = actualHeight;

        resizeStateRef.current = {
            edge,
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            startLeft,
            startTop,
            startWidth,
            startHeight,
            bounds: constraints.bounds,
            limits: constraints.limits,
            lastRect: { left: startLeft, top: startTop, width: startWidth, height: startHeight },
        };

        setIsResizing(true);
        window.addEventListener('pointermove', handleResizeMove);
        window.addEventListener('pointerup', handleResizeEnd);
        window.addEventListener('pointercancel', handleResizeEnd);
        window.addEventListener('mousemove', handleResizeMove);
        window.addEventListener('mouseup', handleResizeEnd);
        return true;
    }, [isPositionEditing, getActualDimensions, getResizeConstraints, handleResizeMove, handleResizeEnd]);

    const handleResizeStart = useCallback((edge) => (event) => {
        startResize(edge, event);
    }, [startResize]);

    useEffect(() => {
        return () => {
            window.removeEventListener('pointermove', handleResizeMove);
            window.removeEventListener('pointerup', handleResizeEnd);
            window.removeEventListener('pointercancel', handleResizeEnd);
            window.removeEventListener('mousemove', handleResizeMove);
            window.removeEventListener('mouseup', handleResizeEnd);
        };
    }, [handleResizeMove, handleResizeEnd]);

    // 拖拽处理（移动位置）
    const handleDragMove = useCallback((event) => {
        const state = dragStateRef.current;
        if (!state) return;
        if (state.pointerId != null && event.pointerId != null && event.pointerId !== state.pointerId) {
            return;
        }

        const currentUnscaled = toUnscaledPoint(event.clientX, event.clientY, state.metrics);
        const deltaX = currentUnscaled.x - state.startX;
        const deltaY = currentUnscaled.y - state.startY;
        const bounds = getPositionBounds();
        if (!bounds) return;

        const newLeft = clampValue(state.initialLeft + deltaX, bounds.minLeft, bounds.maxLeft);
        const newTop = clampValue(state.initialTop + deltaY, bounds.minTop, bounds.maxTop);
        updatePosition({ left: newLeft, top: newTop });
    }, [toUnscaledPoint, getPositionBounds, updatePosition]);

    const handleDragEnd = useCallback((event) => {
        const state = dragStateRef.current;
        if (!state) return;
        if (state.pointerId != null && event?.pointerId != null && event.pointerId !== state.pointerId) {
            return;
        }

        dragStateRef.current = null;
        setIsDragging(false);
        persistPositionRatioRef.current();

        window.removeEventListener('pointermove', handleDragMove);
        window.removeEventListener('pointerup', handleDragEnd);
        window.removeEventListener('pointercancel', handleDragEnd);
        window.removeEventListener('mousemove', handleDragMove);
        window.removeEventListener('mouseup', handleDragEnd);
    }, [handleDragMove]);

    const handlePointerDown = useCallback((event) => {
        if (!isPositionEditing) return;
        if (resizeStateRef.current || dragStateRef.current) return;
        if (event.button && event.button !== 0) return;
        if (event.target.closest('.icons-edit-confirm')) return;

        const resizeEdge = getResizeEdgeFromPointer(event);
        if (resizeEdge) {
            startResize(resizeEdge, event);
            return;
        }
        if (event.target.closest('.resize-handle')) return;

        event.preventDefault();
        const metrics = getCenterMetrics();
        if (!metrics) return;

        const startUnscaled = toUnscaledPoint(event.clientX, event.clientY, metrics);
        dragStateRef.current = {
            pointerId: event.pointerId,
            startX: startUnscaled.x,
            startY: startUnscaled.y,
            initialLeft: positionRef.current.left,
            initialTop: positionRef.current.top,
            metrics,
        };
        setIsDragging(true);

        window.addEventListener('pointermove', handleDragMove);
        window.addEventListener('pointerup', handleDragEnd);
        window.addEventListener('pointercancel', handleDragEnd);
        window.addEventListener('mousemove', handleDragMove);
        window.addEventListener('mouseup', handleDragEnd);
    }, [getCenterMetrics, getResizeEdgeFromPointer, handleDragEnd, handleDragMove, isPositionEditing, startResize, toUnscaledPoint]);

    useEffect(() => {
        return () => {
            window.removeEventListener('pointermove', handleDragMove);
            window.removeEventListener('pointerup', handleDragEnd);
            window.removeEventListener('pointercancel', handleDragEnd);
            window.removeEventListener('mousemove', handleDragMove);
            window.removeEventListener('mouseup', handleDragEnd);
        };
    }, [handleDragMove, handleDragEnd]);

    const confirmPosition = useCallback(() => {
        localStorage.setItem(ICON_POSITION_EDIT_KEY, 'false');
        persistDimensions();
        persistPositionRatio();
        setIsPositionEditing(false);
        setIsDragging(false);
        setIsResizing(false);
        dragStateRef.current = null;
        resizeStateRef.current = null;

        window.removeEventListener('pointermove', handleDragMove);
        window.removeEventListener('pointerup', handleDragEnd);
        window.removeEventListener('pointercancel', handleDragEnd);
        window.removeEventListener('mousemove', handleDragMove);
        window.removeEventListener('mouseup', handleDragEnd);
        window.removeEventListener('pointermove', handleResizeMove);
        window.removeEventListener('pointerup', handleResizeEnd);
        window.removeEventListener('pointercancel', handleResizeEnd);
        window.removeEventListener('mousemove', handleResizeMove);
        window.removeEventListener('mouseup', handleResizeEnd);
        EventBus.emitBuffered('refresh', 'icons');
    }, [handleDragEnd, handleDragMove, handleResizeEnd, handleResizeMove, persistDimensions, persistPositionRatio]);

    const handleNavigate = useCallback((url) => {
        window.location.href = url;
    }, []);

    const showIcons = localStorage.getItem('iconBookmarks') !== 'false';
    if (!showIcons) {
        return null;
    }

    const { width: actualWidth, height: actualHeight } = getActualDimensions();

    return createPortal(
        <div
            ref={iconsContainerRef}
            className={`icons-desktop ${isPositionEditing ? 'editing' : ''} ${isDragging ? 'dragging' : ''} ${isResizing ? 'resizing' : ''}`}
            style={{
                left: `${position.left}px`,
                top: `${position.top}px`,
                width: `${actualWidth}px`,
                height: `${actualHeight}px`,
                opacity: isPositionReady ? 1 : 0,
            }}
        >
            <div
                ref={iconsMainRef}
                className="icons-desktop-main"
                onPointerDown={handlePointerDown}
                onMouseDown={handlePointerDown}
            >
                {isPositionEditing && (
                    <>
                        {/* 编辑模式覆盖层 */}
                        <div className="icons-edit-overlay">
                            <div className="icons-edit-info">
                                <MdDragIndicator />
                                <span>拖拽移动 · 边缘调整大小</span>
                            </div>
                            <button
                                type="button"
                                className="icons-edit-confirm"
                                onClick={confirmPosition}
                            >
                                <MdCheck />
                                <span>确认</span>
                            </button>
                        </div>

                        {/* 调整大小手柄 - 四边 */}
                        <div className="resize-handle resize-top" onPointerDown={handleResizeStart('top')} onMouseDown={handleResizeStart('top')} />
                        <div className="resize-handle resize-right" onPointerDown={handleResizeStart('right')} onMouseDown={handleResizeStart('right')} />
                        <div className="resize-handle resize-bottom" onPointerDown={handleResizeStart('bottom')} onMouseDown={handleResizeStart('bottom')} />
                        <div className="resize-handle resize-left" onPointerDown={handleResizeStart('left')} onMouseDown={handleResizeStart('left')} />
                        {/* 调整大小手柄 - 四角 */}
                        <div className="resize-handle resize-corner resize-tr" onPointerDown={handleResizeStart('top-right')} onMouseDown={handleResizeStart('top-right')} />
                        <div className="resize-handle resize-corner resize-br" onPointerDown={handleResizeStart('bottom-right')} onMouseDown={handleResizeStart('bottom-right')} />
                        <div className="resize-handle resize-corner resize-bl" onPointerDown={handleResizeStart('bottom-left')} onMouseDown={handleResizeStart('bottom-left')} />
                        <div className="resize-handle resize-corner resize-tl" onPointerDown={handleResizeStart('top-left')} onMouseDown={handleResizeStart('top-left')} />
                    </>
                )}

                <div className="icons-desktop-content">
                    {isLoading ? (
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
                            onNavigate={handleNavigate}
                        />
                    )}
                </div>
            </div>
        </div>,
        document.getElementById('center') || document.body
    );
}

const MemoizedIcons = memo(Icons);
export { MemoizedIcons as default, MemoizedIcons as Icons };
