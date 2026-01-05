import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MdAdd, MdArrowBack, MdChevronRight, MdClose, MdFolder, MdLink, MdMenu } from 'react-icons/md';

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

    const fontSize = Math.max(10, size * 0.18);

    return (
        <button
            type="button"
            className="desktop-icon add-button"
            onClick={handleClick}
            title="添加书签"
            style={{ '--font-size': `${fontSize}px` }}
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

const buildBookmarkIndex = (bookmarkTree) => {
    const nodesById = new Map();
    const parentById = new Map();

    if (!Array.isArray(bookmarkTree) || bookmarkTree.length === 0) {
        return { nodesById, parentById, rootId: null };
    }

    const stack = [];
    for (let i = bookmarkTree.length - 1; i >= 0; i--) {
        stack.push({ node: bookmarkTree[i], parentId: null });
    }

    while (stack.length) {
        const { node, parentId } = stack.pop();
        if (!node?.id) continue;

        nodesById.set(node.id, node);
        if (parentId != null) {
            parentById.set(node.id, parentId);
        }

        if (Array.isArray(node.children) && node.children.length) {
            for (let i = node.children.length - 1; i >= 0; i--) {
                stack.push({ node: node.children[i], parentId: node.id });
            }
        }
    }

    return { nodesById, parentById, rootId: bookmarkTree[0]?.id ?? null };
};

const isSeparatorNode = (node) => node?.type === 'separator';

const FolderIcon = memo(({ item, size, onOpenFolder }) => {
    const handleClick = useCallback((e) => {
        e.stopPropagation();
        onOpenFolder(item.id);
    }, [item.id, onOpenFolder]);

    const fontSize = Math.max(10, size * 0.18);
    const displayName = item.title || '文件夹';

    return (
        <button
            type="button"
            className="desktop-icon folder-button"
            onClick={handleClick}
            title={displayName}
            style={{ '--font-size': `${fontSize}px` }}
        >
            <div
                className="desktop-icon-box folder-box"
                style={{ width: size, height: size }}
            >
                <MdFolder />
            </div>
            <span className="desktop-icon-name">{displayName}</span>
        </button>
    );
});

FolderIcon.displayName = 'FolderIcon';

const BackButton = memo(({ size, onBack }) => {
    const handleClick = useCallback((e) => {
        e.stopPropagation();
        onBack();
    }, [onBack]);

    const fontSize = Math.max(10, size * 0.18);

    return (
        <button
            type="button"
            className="desktop-icon folder-button back-button"
            onClick={handleClick}
            title="返回"
            style={{ '--font-size': `${fontSize}px` }}
        >
            <div
                className="desktop-icon-box folder-box back-box"
                style={{ width: size, height: size }}
            >
                <MdArrowBack />
            </div>
            <span className="desktop-icon-name">返回</span>
        </button>
    );
});

BackButton.displayName = 'BackButton';

// 分页图标网格
const PaginatedGrid = memo(({
    bookmarks,
    iconSize,
    gridGap,
    containerWidth,
    containerHeight,
    onNavigate,
    showIconLabels = true,
    iconLabelScale = 1,
}) => {
    const [currentPage, setCurrentPage] = useState(0);
    const bookmarkIndex = useMemo(() => buildBookmarkIndex(bookmarks), [bookmarks]);
    const [currentFolderId, setCurrentFolderId] = useState(() => bookmarkIndex.rootId);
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

    const resolvedLabelScale =
        Number.isFinite(iconLabelScale) && iconLabelScale > 0 ? iconLabelScale : 1;
    const labelBaseFontSize = Math.max(10, iconSize * 0.18);
    const labelLineHeight = labelBaseFontSize * resolvedLabelScale * 1.2;
    const labelExtraHeight = showIconLabels ? 6 + labelLineHeight : 0;

    const itemWidth = iconSize + 16;
    const itemHeight = Math.round(iconSize + 8 + labelExtraHeight);

    useEffect(() => {
        if (!bookmarkIndex.rootId) {
            setCurrentFolderId(null);
            return;
        }

        setCurrentFolderId((previous) => {
            if (previous && bookmarkIndex.nodesById.has(previous)) {
                return previous;
            }
            return bookmarkIndex.rootId;
        });
        setCurrentPage(0);
    }, [bookmarkIndex]);

    const effectiveFolderId =
        currentFolderId && bookmarkIndex.nodesById.has(currentFolderId)
            ? currentFolderId
            : bookmarkIndex.rootId;
    const effectiveFolderNode = effectiveFolderId
        ? bookmarkIndex.nodesById.get(effectiveFolderId)
        : null;
    const isAtRoot = Boolean(effectiveFolderId && bookmarkIndex.rootId && effectiveFolderId === bookmarkIndex.rootId);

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
            const title = id === rootId ? '全部书签' : node.title || '文件夹';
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
        if (!effectiveFolderId || !bookmarkIndex.rootId) {
            return '目录';
        }
        if (effectiveFolderId === bookmarkIndex.rootId) {
            return '全部书签';
        }
        const node = bookmarkIndex.nodesById.get(effectiveFolderId);
        return node?.title || '文件夹';
    }, [bookmarkIndex.nodesById, bookmarkIndex.rootId, effectiveFolderId]);

    const currentFolderPath = useMemo(() => {
        const rootId = bookmarkIndex.rootId;
        if (!rootId) {
            return '';
        }
        if (!effectiveFolderId || effectiveFolderId === rootId) {
            return '全部书签';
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
        return ['全部书签', ...parts].join(' / ');
    }, [bookmarkIndex.nodesById, bookmarkIndex.parentById, bookmarkIndex.rootId, effectiveFolderId]);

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

        const handlePointerDown = (event) => {
            if (event.target.closest('.folder-menu')) {
                return;
            }
            setFolderMenuOpen(false);
        };

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setFolderMenuOpen(false);
            }
        };

        window.addEventListener('pointerdown', handlePointerDown, true);
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('pointerdown', handlePointerDown, true);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [folderMenuOpen]);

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

    useEffect(() => {
        if (folderMenuOpen) return;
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
        const items = [];
        if (!isAtRoot && effectiveFolderId) {
            items.push({ id: '__back__', isBackButton: true });
        }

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
    }, [effectiveFolderId, effectiveFolderNode, isAtRoot]);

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
        const alignContent = 'start';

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

    const openFolder = useCallback((folderId) => {
        cancelDrag();
        setCurrentFolderId(folderId);
        setCurrentPage(0);
        setFolderMenuOpen(false);
    }, [cancelDrag]);

    const goBack = useCallback(() => {
        cancelDrag();
        const parentId = effectiveFolderId
            ? bookmarkIndex.parentById.get(effectiveFolderId)
            : null;
        setCurrentFolderId(parentId || bookmarkIndex.rootId);
        setCurrentPage(0);
        setFolderMenuOpen(false);
    }, [bookmarkIndex.parentById, bookmarkIndex.rootId, cancelDrag, effectiveFolderId]);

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

    const handleWheel = useCallback((e) => {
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
    }, [cancelDrag, totalPages]);

    const handleDragStart = useCallback((event) => {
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

    const renderFolderTree = useCallback((node, depth) => {
        const hasChildren = Array.isArray(node.children) && node.children.length > 0;
        const isExpanded = expandedFolderIds.has(node.id);
        const isActive = node.id === effectiveFolderId;
        const isOnActivePath = !isActive && activePathIds.has(node.id);

        return (
            <div
                key={node.id}
                className={`folder-tree-node ${hasChildren ? 'has-children' : ''} ${isExpanded ? 'expanded' : ''}`}
                style={{ '--depth': depth }}
            >
                <div className="folder-tree-row">
                    <button
                        type="button"
                        className={`folder-tree-toggle ${hasChildren ? '' : 'spacer'}`}
                        aria-label={isExpanded ? '收起' : '展开'}
                        onClick={(e) => {
                            e.stopPropagation();
                            if (!hasChildren) return;
                            toggleFolderExpanded(node.id);
                        }}
                        tabIndex={folderMenuOpen ? 0 : -1}
                    >
                        <MdChevronRight />
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        className={`folder-tree-select ${isActive ? 'active' : ''} ${isOnActivePath ? 'path' : ''}`}
                        onClick={(e) => {
                            e.stopPropagation();
                            openFolder(node.id);
                        }}
                        title={node.title}
                        tabIndex={folderMenuOpen ? 0 : -1}
                    >
                        <MdFolder className="folder-tree-icon" />
                        <span className="folder-tree-label">{node.title}</span>
                    </button>
                </div>

                {hasChildren ? (
                    <div className={`folder-tree-childrenWrap ${isExpanded ? 'open' : ''}`}>
                        <div className="folder-tree-children">
                            {node.children.map((child) => renderFolderTree(child, depth + 1))}
                        </div>
                    </div>
                ) : null}
            </div>
        );
    }, [activePathIds, effectiveFolderId, expandedFolderIds, folderMenuOpen, openFolder, toggleFolderExpanded]);

    return (
        <div
            className="paginated-container"
            ref={containerRef}
            onWheel={handleWheel}
            onPointerDown={handleDragStart}
            onMouseDown={handleDragStart}
        >
            <div className={`folder-menu ${folderMenuOpen ? 'open' : ''}`}>
                <button
                    type="button"
                    className="folder-menu-button"
                    onClick={(e) => {
                        e.stopPropagation();
                        cancelDrag();
                        setFolderMenuOpen((prev) => !prev);
                    }}
                    aria-label={folderMenuOpen ? '关闭目录菜单' : '打开目录菜单'}
                    aria-haspopup="menu"
                    aria-expanded={folderMenuOpen}
                >
                    {folderMenuOpen ? <MdClose /> : <MdMenu />}
                </button>
                <div
                    className="folder-menu-panel"
                    role="menu"
                    aria-hidden={!folderMenuOpen}
                    onWheel={(e) => e.stopPropagation()}
                    onPointerDown={(e) => e.stopPropagation()}
                >
                    <div className="folder-menu-header">
                        <div className="folder-menu-title">{currentFolderTitle}</div>
                        <div className="folder-menu-path" title={currentFolderPath}>
                            {currentFolderPath}
                        </div>
                    </div>
                    <div className="folder-menu-list" onWheel={(e) => e.stopPropagation()}>
                        {folderTree ? renderFolderTree(folderTree, 0) : null}
                    </div>
                </div>
            </div>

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
                        {pageItems.map((item) => {
                            if (item.isBackButton) {
                                return <BackButton key="__back__" size={iconSize} onBack={goBack} />;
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

                            return (
                                <AppIcon
                                    key={item.id}
                                    item={item}
                                    size={iconSize}
                                    onNavigate={onNavigate}
                                />
                            );
                        })}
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
