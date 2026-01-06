import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import FolderMenu from './paginatedGrid/FolderMenu';
import { AddButton, AppIcon, BackButton, FavoritesIcon, FolderIcon } from './paginatedGrid/DesktopIcons';
import { DESKTOP_ID, buildBookmarkIndex, isSeparatorNode } from './paginatedGrid/bookmarks';
import { INDICATOR_RESERVE_HEIGHT, normalizeObstacles, resolvePagedLayout } from './paginatedGrid/layout';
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
  const bookmarkIndex = useMemo(() => buildBookmarkIndex(bookmarks), [bookmarks]);
  const [currentFolderId, setCurrentFolderId] = useState(() => DESKTOP_ID);
  const [folderMenuOpen, setFolderMenuOpen] = useState(false);
  const [expandedFolderIds, setExpandedFolderIds] = useState(() => {
    const initial = new Set();
    for (const [id, node] of bookmarkIndex.nodesById) {
      if (Array.isArray(node?.children) && !isSeparatorNode(node)) {
        initial.add(id);
      }
    }
    return initial;
  });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const containerRef = useRef(null);
  const dragStateRef = useRef(null);
  const dragOffsetRef = useRef(0);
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

  const folderTree = useMemo(() => {
    const rootId = bookmarkIndex.rootId;
    if (!rootId) return null;
    const rootNode = bookmarkIndex.nodesById.get(rootId);
    if (!rootNode || !Array.isArray(rootNode.children)) return null;

    const build = (node) => {
      if (!node?.id || !Array.isArray(node.children) || isSeparatorNode(node)) {
        return null;
      }
      const id = node.id;
      const title = id === rootId ? '收藏夹' : node.title || '文件夹';
      const children = node.children
        .filter((child) => child?.id && Array.isArray(child.children) && !isSeparatorNode(child))
        .map((child) => build(child))
        .filter(Boolean);
      return { id, title, children };
    };

    return build(rootNode);
  }, [bookmarkIndex]);

  const allFolderIds = useMemo(() => {
    const ids = [];
    for (const [id, node] of bookmarkIndex.nodesById) {
      if (Array.isArray(node?.children) && !isSeparatorNode(node)) {
        ids.push(id);
      }
    }
    return ids;
  }, [bookmarkIndex.nodesById]);

  const currentFolderTitle = useMemo(() => {
    if (isDesktop) {
      return '桌面';
    }
    if (!effectiveFolderId || !bookmarkIndex.rootId) {
      return '目录';
    }
    if (effectiveFolderId === bookmarkIndex.rootId) {
      return '收藏夹';
    }
    const node = bookmarkIndex.nodesById.get(effectiveFolderId);
    return node?.title || '文件夹';
  }, [bookmarkIndex.nodesById, bookmarkIndex.rootId, effectiveFolderId, isDesktop]);

  const currentFolderPath = useMemo(() => {
    if (isDesktop) {
      return '桌面';
    }
    const rootId = bookmarkIndex.rootId;
    if (!rootId) {
      return '';
    }
    if (!effectiveFolderId || effectiveFolderId === rootId) {
      return '收藏夹';
    }

    const parts = [];
    let currentId = effectiveFolderId;
    while (currentId && currentId !== rootId) {
      const node = bookmarkIndex.nodesById.get(currentId);
      if (!node) break;
      parts.push(node.title || '文件夹');
      currentId = bookmarkIndex.parentById.get(currentId);
    }
    parts.reverse();
    return ['收藏夹', ...parts].join(' / ');
  }, [bookmarkIndex.nodesById, bookmarkIndex.parentById, bookmarkIndex.rootId, effectiveFolderId, isDesktop]);

  const activePathIds = useMemo(() => {
    const rootId = bookmarkIndex.rootId;
    if (!rootId) return new Set();
    const set = new Set([rootId]);
    let currentId = effectiveFolderId;
    while (currentId && currentId !== rootId) {
      set.add(currentId);
      currentId = bookmarkIndex.parentById.get(currentId);
    }
    if (effectiveFolderId) {
      set.add(effectiveFolderId);
    }
    return set;
  }, [bookmarkIndex.parentById, bookmarkIndex.rootId, effectiveFolderId]);

  useEffect(() => {
    if (!folderMenuOpen) return;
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

  const allItems = useMemo(() => {
    if (isDesktop) {
      return [{ id: '__favorites__', isFavorites: true }];
    }
    const items = [];
    items.push({ id: '__back__', isBackButton: true });

    const children = Array.isArray(effectiveFolderNode?.children) ? effectiveFolderNode.children : [];
    for (const child of children) {
      if (!child?.id || isSeparatorNode(child)) continue;
      if (child.url) {
        items.push(child);
      } else if (Array.isArray(child.children)) {
        items.push(child);
      }
    }

    items.push({ id: '__add__', isAddButton: true });
    return items;
  }, [effectiveFolderNode, isDesktop]);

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

  useEffect(() => {
    containerWidthRef.current = containerWidth;
  }, [containerWidth]);

  useEffect(() => {
    totalPagesRef.current = totalPages;
  }, [totalPages]);

  const pages = useMemo(() => {
    const result = [];
    for (let i = 0; i < totalPages; i++) {
      result.push(allItems.slice(i * availableSlotsPerPage, (i + 1) * availableSlotsPerPage));
    }
    return result;
  }, [allItems, availableSlotsPerPage, totalPages]);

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

  const handleDragEnd = useCallback(
    (event) => {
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
    },
    [handleDragMove],
  );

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

  const openFolder = useCallback(
    (folderId) => {
      cancelDrag();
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
    setCurrentFolderId(bookmarkIndex.rootId);
    setCurrentPage(0);
    setFolderMenuOpen(false);
  }, [bookmarkIndex.rootId, cancelDrag]);

  const goBack = useCallback(() => {
    cancelDrag();
    if (isDesktop) {
      return;
    }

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
      if (e.target.closest('.folder-menu-panel')) {
        return;
      }
      e.preventDefault();
      cancelDrag();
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
      if (event.target.closest('.page-dot')) return;
      if (event.target.closest('.folder-menu')) return;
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
        } catch {}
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
            {(() => {
              const nodes = [];
              let itemIndex = 0;

              const renderItem = (item) => {
                if (item.isBackButton) {
                  const label = isAtBookmarkRoot ? '桌面' : '返回';
                  return <BackButton key="__back__" size={iconSize} onBack={goBack} label={label} />;
                }

                if (item.isFavorites) {
                  return (
                    <FavoritesIcon
                      key="__favorites__"
                      size={iconSize}
                      onOpenFavorites={openFavorites}
                      disabled={!bookmarkIndex.rootId}
                    />
                  );
                }

                if (item.isAddButton) {
                  return <AddButton key="add" size={iconSize} />;
                }

                if (Array.isArray(item.children)) {
                  return (
                    <FolderIcon
                      key={item.id}
                      item={item}
                      size={iconSize}
                      onOpenFolder={openFolder}
                    />
                  );
                }

                if (!item.url) {
                  return null;
                }

                return <AppIcon key={item.id} item={item} size={iconSize} onNavigate={onNavigate} />;
              };

              for (let slotIndex = 0; slotIndex < slotsTotal; slotIndex++) {
                if (blockedSlots.has(slotIndex)) {
                  nodes.push(
                    <div
                      key={`spacer-${pageIndex}-${slotIndex}`}
                      className="desktop-slot-spacer is-blocked"
                      style={{ width: itemWidth, height: itemHeight }}
                      aria-hidden="true"
                    />,
                  );
                  continue;
                }

                const item = pageItems[itemIndex];
                if (!item) {
                  nodes.push(
                    <div
                      key={`spacer-${pageIndex}-${slotIndex}`}
                      className="desktop-slot-spacer"
                      style={{ width: itemWidth, height: itemHeight }}
                      aria-hidden="true"
                    />,
                  );
                  continue;
                }

                const node = renderItem(item);
                nodes.push(
                  node || (
                    <div
                      key={`spacer-${pageIndex}-${slotIndex}`}
                      className="desktop-slot-spacer"
                      style={{ width: itemWidth, height: itemHeight }}
                      aria-hidden="true"
                    />
                  ),
                );
                itemIndex += 1;
              }

              return nodes;
            })()}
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
export { PaginatedGrid as default, PaginatedGrid };
