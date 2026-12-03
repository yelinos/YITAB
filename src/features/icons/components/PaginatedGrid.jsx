import { Button } from 'components/Elements/Button';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import variables from 'config/variables';
import FolderMenu from './paginatedGrid/FolderMenu';
import PaginatedGridPage from './paginatedGrid/PaginatedGridPage';
import { DESKTOP_ID, buildBookmarkIndex } from './paginatedGrid/bookmarks';
import {
  buildActivePathIds,
  buildFolderItems,
  buildFolderTree,
  buildInitialExpandedFolderIds,
  collectFolderIds,
  resolveFolderPath,
  resolveFolderTitle,
} from './paginatedGrid/folderModel';
import { INDICATOR_RESERVE_HEIGHT, normalizeObstacles, resolvePagedLayout } from './paginatedGrid/layout';
import { getPageWindow } from './paginatedGrid/pageWindow';
const PaginatedGrid = memo(({
  bookmarks,
  iconSize,
  gridGap,
  containerWidth,
  containerHeight,
  onNavigate,
  obstacles = [],
  showIconLabels = true,
  iconLabelScale = 1,
}) => {
  const [currentPage, setCurrentPage] = useState(0);
  const [animatePageChange, setAnimatePageChange] = useState(true);
  const bookmarkIndex = useMemo(() => buildBookmarkIndex(bookmarks), [bookmarks]);
  const [currentFolderId, setCurrentFolderId] = useState(() => DESKTOP_ID);
  const [folderMenuOpen, setFolderMenuOpen] = useState(false);
  const [expandedFolderIds, setExpandedFolderIds] = useState(
    () => buildInitialExpandedFolderIds(bookmarkIndex),
  );
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const containerRef = useRef(null);
  const indicatorsRef = useRef(null);
  const dragStateRef = useRef(null);
  const dragOffsetRef = useRef(0);
  const dragRafRef = useRef(null);
  const containerWidthRef = useRef(containerWidth);
  const totalPagesRef = useRef(1);

  const resolvedLabelScale = Number.isFinite(iconLabelScale) && iconLabelScale > 0 ? iconLabelScale : 1;
  const labelBaseFontSize = Math.max(10, iconSize * 0.18);
  const labelLineHeight = labelBaseFontSize * resolvedLabelScale * 1.2;
  const labelExtraHeight = showIconLabels ? 6 + labelLineHeight : 0;

  const itemWidth = iconSize + 16;
  const itemHeight = Math.round(iconSize + 8 + labelExtraHeight);

  const normalizedObstacles = useMemo(() => normalizeObstacles(obstacles), [obstacles]);

  useEffect(() => {
    if (!bookmarkIndex.rootId) {
      setCurrentFolderId(DESKTOP_ID);
      return;
    }

    setCurrentFolderId((previous) => {
      if (previous === DESKTOP_ID) {
        return previous;
      }
      if (previous && bookmarkIndex.nodesById.has(previous)) {
        return previous;
      }
      return bookmarkIndex.rootId;
    });
    setAnimatePageChange(false);
    setCurrentPage(0);
  }, [bookmarkIndex]);

  const isDesktop = currentFolderId === DESKTOP_ID;
  const effectiveFolderId = isDesktop
    ? null
    : currentFolderId && bookmarkIndex.nodesById.has(currentFolderId)
      ? currentFolderId
      : bookmarkIndex.rootId;
  const effectiveFolderNode = effectiveFolderId ? bookmarkIndex.nodesById.get(effectiveFolderId) : null;
  const isAtBookmarkRoot = Boolean(
    !isDesktop &&
      effectiveFolderId &&
      bookmarkIndex.rootId &&
      effectiveFolderId === bookmarkIndex.rootId,
  );

  const folderTree = useMemo(() => buildFolderTree(bookmarkIndex), [bookmarkIndex]);
  const allFolderIds = useMemo(() => collectFolderIds(bookmarkIndex), [bookmarkIndex]);
  const syncedFolderIdsRef = useRef(allFolderIds);
  const currentFolderTitle = useMemo(
    () => resolveFolderTitle({ bookmarkIndex, effectiveFolderId, isDesktop }),
    [bookmarkIndex, effectiveFolderId, isDesktop],
  );
  const currentFolderPath = useMemo(
    () => resolveFolderPath({ bookmarkIndex, effectiveFolderId, isDesktop }),
    [bookmarkIndex, effectiveFolderId, isDesktop],
  );
  const activePathIds = useMemo(
    () => buildActivePathIds(bookmarkIndex, effectiveFolderId),
    [bookmarkIndex, effectiveFolderId],
  );

  useEffect(() => {
    if (!folderMenuOpen || syncedFolderIdsRef.current === allFolderIds) return;
    syncedFolderIdsRef.current = allFolderIds;
    setExpandedFolderIds((previous) => {
      if (previous.size === allFolderIds.length) {
        let same = true;
        for (const id of allFolderIds) {
          if (!previous.has(id)) {
            same = false;
            break;
          }
        }
        if (same) {
          return previous;
        }
      }
      return new Set(allFolderIds);
    });
  }, [allFolderIds, folderMenuOpen]);

  const allItems = useMemo(
    () => buildFolderItems({ effectiveFolderNode, isDesktop }),
    [effectiveFolderNode, isDesktop],
  );

  const { layout, blockedSlots, availableSlots: availableSlotsPerPage, totalPages } = useMemo(
    () =>
      resolvePagedLayout({
        containerWidth,
        containerHeight,
        gridGap,
        itemWidth,
        itemHeight,
        obstacles: normalizedObstacles,
        itemsCount: allItems.length,
      }),
    [
      allItems.length,
      containerHeight,
      containerWidth,
      gridGap,
      itemHeight,
      itemWidth,
      normalizedObstacles,
    ],
  );
  const { cols, rows, rowGap, alignContent } = layout;
  const slotsTotal = cols * rows;
  const showIndicators = totalPages > 1;
  const activePage = Math.min(currentPage, totalPages - 1);

  useEffect(() => {
    containerWidthRef.current = containerWidth;
  }, [containerWidth]);

  useEffect(() => {
    totalPagesRef.current = totalPages;
  }, [totalPages]);

  const visiblePages = useMemo(() => getPageWindow(currentPage, totalPages).map((index) => ({
    index,
    items: allItems.slice(index * availableSlotsPerPage, (index + 1) * availableSlotsPerPage),
  })), [allItems, availableSlotsPerPage, currentPage, totalPages]);
  const firstVisiblePage = visiblePages[0].index;
  const lastVisiblePage = visiblePages[visiblePages.length - 1].index;

  useEffect(() => {
    if (currentPage >= totalPages) {
      setAnimatePageChange(false);
      setCurrentPage(Math.max(0, totalPages - 1));
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    const indicators = indicatorsRef.current;
    const active = indicators?.querySelector('.page-dot.active');
    if (!active || indicators.scrollWidth <= indicators.clientWidth) return;
    indicators.scrollLeft = active.offsetLeft + active.offsetWidth / 2 - indicators.clientWidth / 2;
  }, [currentPage, totalPages, containerWidth]);

  const handleDragMove = useCallback((event) => {
    const state = dragStateRef.current;
    if (!state) return;
    if (state.pointerId != null && event.pointerId != null && event.pointerId !== state.pointerId) {
      return;
    }

    const offset = event.clientX - state.startX;
    dragOffsetRef.current = offset;
    if (dragRafRef.current !== null) return;
    dragRafRef.current = requestAnimationFrame(() => {
      dragRafRef.current = null;
      setDragOffset(dragOffsetRef.current);
    });
  }, []);

  const handleDragEnd = useCallback(
    (event) => {
      const state = dragStateRef.current;
      if (!state) return;
      if (state.pointerId != null && event?.pointerId != null && event.pointerId !== state.pointerId) {
        return;
      }

      dragStateRef.current = null;
      cancelAnimationFrame(dragRafRef.current);
      dragRafRef.current = null;
      setIsDragging(false);

      const offset = dragOffsetRef.current;
      dragOffsetRef.current = 0;
      setDragOffset(0);

      const threshold = containerWidthRef.current * 0.2;
      if (offset > threshold) {
        setAnimatePageChange(true);
        setCurrentPage((prev) => Math.max(0, prev - 1));
      } else if (offset < -threshold) {
        setAnimatePageChange(true);
        const maxPage = Math.max(0, totalPagesRef.current - 1);
        setCurrentPage((prev) => Math.min(maxPage, prev + 1));
      }

      window.removeEventListener('pointermove', handleDragMove);
      window.removeEventListener('pointerup', handleDragEnd);
      window.removeEventListener('pointercancel', handleDragEnd);
      window.removeEventListener('mousemove', handleDragMove);
      window.removeEventListener('mouseup', handleDragEnd);
      window.removeEventListener('blur', handleDragEnd);
    },
    [handleDragMove],
  );

  const cancelDrag = useCallback(() => {
    if (!dragStateRef.current && !isDragging) {
      return;
    }
    dragStateRef.current = null;
    cancelAnimationFrame(dragRafRef.current);
    dragRafRef.current = null;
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

  const openFolder = useCallback(
    (folderId) => {
      cancelDrag();
      setAnimatePageChange(false);
      setCurrentFolderId(folderId);
      setCurrentPage(0);
      setFolderMenuOpen(false);
    },
    [cancelDrag],
  );

  const openFavorites = useCallback(() => {
    cancelDrag();
    if (!bookmarkIndex.rootId) {
      return;
    }
    setAnimatePageChange(false);
    setCurrentFolderId(bookmarkIndex.rootId);
    setCurrentPage(0);
    setFolderMenuOpen(false);
  }, [bookmarkIndex.rootId, cancelDrag]);

  const goBack = useCallback(() => {
    cancelDrag();
    if (isDesktop) {
      return;
    }
    setAnimatePageChange(false);

    if (isAtBookmarkRoot) {
      setCurrentFolderId(DESKTOP_ID);
      setCurrentPage(0);
      setFolderMenuOpen(false);
      return;
    }

    const parentId = effectiveFolderId ? bookmarkIndex.parentById.get(effectiveFolderId) : null;
    setCurrentFolderId(parentId || bookmarkIndex.rootId || DESKTOP_ID);
    setCurrentPage(0);
    setFolderMenuOpen(false);
  }, [
    bookmarkIndex.parentById,
    bookmarkIndex.rootId,
    cancelDrag,
    effectiveFolderId,
    isAtBookmarkRoot,
    isDesktop,
  ]);

  const toggleFolderExpanded = useCallback((folderId) => {
    setExpandedFolderIds((previous) => {
      const next = new Set(previous);
      if (next.has(folderId)) {
        next.delete(folderId);
      } else {
        next.add(folderId);
      }
      return next;
    });
  }, []);

  const handleToggleFolderMenu = useCallback(
    (event) => {
      event.stopPropagation();
      cancelDrag();
      setFolderMenuOpen((prev) => !prev);
    },
    [cancelDrag],
  );

  const handleWheel = useCallback(
    (e) => {
      if (e.target.closest('.folder-menu-panel, .page-indicators')) {
        return;
      }
      e.preventDefault();
      cancelDrag();
      setAnimatePageChange(true);
      if (e.deltaX > 30 || e.deltaY > 30) {
        setCurrentPage((prev) => Math.min(totalPages - 1, prev + 1));
      } else if (e.deltaX < -30 || e.deltaY < -30) {
        setCurrentPage((prev) => Math.max(0, prev - 1));
      }
    },
    [cancelDrag, totalPages],
  );

  const handleDragStart = useCallback(
    (event) => {
      if (event.target.closest('.desktop-icon')) return;
      if (event.target.closest('.page-indicators')) return;
      if (event.target.closest('.folder-menu')) return;
      if (dragStateRef.current) return;
      if (event.button && event.button !== 0) return;

      event.preventDefault();
      dragStateRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
      };
      dragOffsetRef.current = 0;
      setAnimatePageChange(true);
      setIsDragging(true);
      setDragOffset(0);

      const element = containerRef.current;
      if (element && event.pointerId != null && typeof element.setPointerCapture === 'function') {
        try {
          element.setPointerCapture(event.pointerId);
        } catch { /* Document listeners still handle dragging without pointer capture. */ }
      }

      window.addEventListener('pointermove', handleDragMove);
      window.addEventListener('pointerup', handleDragEnd);
      window.addEventListener('pointercancel', handleDragEnd);
      window.addEventListener('mousemove', handleDragMove);
      window.addEventListener('mouseup', handleDragEnd);
      window.addEventListener('blur', handleDragEnd);
    },
    [handleDragEnd, handleDragMove],
  );

  useEffect(() => {
    return () => {
      cancelAnimationFrame(dragRafRef.current);
      window.removeEventListener('pointermove', handleDragMove);
      window.removeEventListener('pointerup', handleDragEnd);
      window.removeEventListener('pointercancel', handleDragEnd);
      window.removeEventListener('mousemove', handleDragMove);
      window.removeEventListener('mouseup', handleDragEnd);
      window.removeEventListener('blur', handleDragEnd);
    };
  }, [handleDragEnd, handleDragMove]);

  const translateX = -activePage * containerWidth + (isDragging ? dragOffset : 0);

  return (
    <div
      className="paginated-container"
      ref={containerRef}
      onWheel={handleWheel}
      onPointerDown={handleDragStart}
      onMouseDown={handleDragStart}
    >
      {!isDesktop ? (
        <FolderMenu
          open={folderMenuOpen}
          title={currentFolderTitle}
          path={currentFolderPath}
          tree={folderTree}
          activeFolderId={effectiveFolderId}
          activePathIds={activePathIds}
          expandedFolderIds={expandedFolderIds}
          onToggleOpen={handleToggleFolderMenu}
          onClose={() => setFolderMenuOpen(false)}
          onOpenFolder={openFolder}
          onToggleFolderExpanded={toggleFolderExpanded}
        />
      ) : null}

      <div
        className="pages-wrapper"
        style={{
          height: showIndicators ? `calc(100% - ${INDICATOR_RESERVE_HEIGHT}px)` : '100%',
          transform: `translateX(${translateX}px)`,
          transition: isDragging || !animatePageChange || currentPage >= totalPages ? 'none' : 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
          width: `${totalPages * containerWidth}px`,
        }}
      >
        {firstVisiblePage > 0 ? (
          <div style={{ flex: `0 0 ${firstVisiblePage * containerWidth}px` }} aria-hidden="true" />
        ) : null}
        {visiblePages.map(({ items: pageItems, index: pageIndex }) => (
          <PaginatedGridPage
            key={pageIndex}
            alignContent={alignContent}
            blockedSlots={blockedSlots}
            cols={cols}
            containerWidth={containerWidth}
            goBack={goBack}
            gridGap={gridGap}
            hasBookmarkRoot={Boolean(bookmarkIndex.rootId)}
            iconSize={iconSize}
            isAtBookmarkRoot={isAtBookmarkRoot}
            isActivePage={pageIndex === activePage}
            itemHeight={itemHeight}
            itemWidth={itemWidth}
            onNavigate={onNavigate}
            openFavorites={openFavorites}
            openFolder={openFolder}
            pageIndex={pageIndex}
            pageItems={pageItems}
            rowGap={rowGap}
            slotsTotal={slotsTotal}
          />
        ))}
        {lastVisiblePage < totalPages - 1 ? (
          <div style={{ flex: `0 0 ${(totalPages - lastVisiblePage - 1) * containerWidth}px` }} aria-hidden="true" />
        ) : null}
      </div>

      {showIndicators && (
        <div className="page-indicators" ref={indicatorsRef}>
          {Array.from({ length: totalPages }).map((_, index) => (
            <Button variant="contextual"
              key={index}
              type="button"
              className={`page-dot ${index === activePage ? 'active' : ''}`}
              onClick={() => {
                cancelDrag();
                setAnimatePageChange(Math.abs(index - currentPage) <= 1);
                setCurrentPage(index);
              }}
              aria-label={variables.getMessage('widgets.desktop.page_label', { page: index + 1 })}
            />
          ))}
        </div>
      )}
    </div>
  );
});
PaginatedGrid.displayName = 'PaginatedGrid';
export { PaginatedGrid as default, PaginatedGrid };
