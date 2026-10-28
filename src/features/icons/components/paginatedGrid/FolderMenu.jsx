import { Button } from 'components/Elements/Button';
import { memo, useCallback, useEffect, useId, useRef } from 'react';
import { MdChevronRight, MdClose, MdFolder, MdMenu } from 'react-icons/md';

import variables from 'config/variables';

const FolderMenu = memo(({
  open,
  title,
  path,
  tree,
  activeFolderId,
  activePathIds,
  expandedFolderIds,
  onToggleOpen,
  onClose,
  onOpenFolder,
  onToggleFolderExpanded,
}) => {
  const triggerRef = useRef(null);
  const menuId = useId();
  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (event.target.closest('.folder-menu')) {
        return;
      }
      onClose();
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
        triggerRef.current?.focus({ preventScroll: true });
      }
    };

    window.addEventListener('pointerdown', handlePointerDown, true);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, true);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, open]);

  const renderTree = useCallback(
    (node, depth) => {
      const hasChildren = Array.isArray(node.children) && node.children.length > 0;
      const isExpanded = expandedFolderIds.has(node.id);
      const isActive = node.id === activeFolderId;
      const isOnActivePath = !isActive && activePathIds.has(node.id);
      const childrenId = `${menuId}-${node.id}`;

      return (
        <div
          key={node.id}
          className={`folder-tree-node ${hasChildren ? 'has-children' : ''} ${isExpanded ? 'expanded' : ''}`}
          style={{ '--depth': depth }}
        >
          <div className="folder-tree-row">
            {hasChildren ? <Button variant="contextual"
              type="button"
              className="folder-tree-toggle"
              aria-label={isExpanded ? variables.getMessage('widgets.desktop.folder_collapse') : variables.getMessage('widgets.desktop.folder_expand')}
              aria-expanded={isExpanded}
              aria-controls={childrenId}
              onClick={(e) => {
                e.stopPropagation();
                onToggleFolderExpanded(node.id);
              }}
              tabIndex={open ? 0 : -1}
            >
              <MdChevronRight />
            </Button> : <span className="folder-tree-toggle spacer" aria-hidden="true" />}
            <Button variant="contextual"
              type="button"
              role="menuitem"
              className={`folder-tree-select ${isActive ? 'active' : ''} ${isOnActivePath ? 'path' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenFolder(node.id);
                  triggerRef.current?.focus({ preventScroll: true });
              }}
              title={node.title}
              tabIndex={open ? 0 : -1}
            >
              <MdFolder className="folder-tree-icon" />
              <span className="folder-tree-label">{node.title}</span>
            </Button>
          </div>

          {hasChildren ? (
            <div className={`folder-tree-childrenWrap ${isExpanded ? 'open' : ''}`}
              id={childrenId} inert={!open || !isExpanded} aria-hidden={!isExpanded}>
              <div className="folder-tree-children">
                {node.children.map((child) => renderTree(child, depth + 1))}
              </div>
            </div>
          ) : null}
        </div>
      );
    },
    [activeFolderId, activePathIds, expandedFolderIds, menuId, onOpenFolder, onToggleFolderExpanded, open],
  );

  return (
    <div className={`folder-menu ${open ? 'open' : ''}`}>
      <Button variant="icon"
        ref={triggerRef}
        type="button"
        className="folder-menu-button"
        onClick={onToggleOpen}
        aria-label={open ? variables.getMessage('widgets.desktop.folder_close_menu') : variables.getMessage('widgets.desktop.folder_open_menu')}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {open ? <MdClose /> : <MdMenu />}
      </Button>
      <div
        className="folder-menu-panel"
        role="menu"
        aria-hidden={!open}
        inert={!open}
        onWheel={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="folder-menu-header">
          <div className="folder-menu-title" title={title}>{title}</div>
          <div className="folder-menu-path" title={path}>
            {path}
          </div>
        </div>
        <div className="folder-menu-list" onWheel={(e) => e.stopPropagation()}>
          {tree ? renderTree(tree, 0) : null}
        </div>
      </div>
    </div>
  );
});

FolderMenu.displayName = 'FolderMenu';

export { FolderMenu as default, FolderMenu };
