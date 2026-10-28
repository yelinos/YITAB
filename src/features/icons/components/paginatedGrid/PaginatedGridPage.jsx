import { memo } from 'react';
import variables from 'config/variables';

import { AddButton, AppIcon, BackButton, FavoritesIcon, FolderIcon } from './DesktopIcons';

const PaginatedGridPage = memo(({
  alignContent,
  blockedSlots,
  cols,
  containerWidth,
  goBack,
  gridGap,
  hasBookmarkRoot,
  iconSize,
  isAtBookmarkRoot,
  isActivePage,
  itemHeight,
  itemWidth,
  onNavigate,
  openFavorites,
  openFolder,
  pageIndex,
  pageItems,
  rowGap,
  slotsTotal,
}) => {
  const nodes = [];
  let itemIndex = 0;

  const renderItem = (item) => {
    if (item.isBackButton) {
      const label = isAtBookmarkRoot
        ? variables.getMessage('widgets.desktop.desktop')
        : variables.getMessage('widgets.desktop.back');
      return <BackButton key="__back__" size={iconSize} onBack={goBack} label={label} />;
    }

    if (item.isFavorites) {
      return (
        <FavoritesIcon
          key="__favorites__"
          size={iconSize}
          onOpenFavorites={openFavorites}
          disabled={!hasBookmarkRoot}
        />
      );
    }

    if (item.isAddButton) {
      return <AddButton key="add" size={iconSize} />;
    }

    if (Array.isArray(item.children)) {
      return (
        <FolderIcon key={item.id} item={item} size={iconSize} onOpenFolder={openFolder} />
      );
    }

    if (!item.url) return null;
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

  return (
    <div
      className="desktop-page"
      aria-hidden={!isActivePage}
      inert={!isActivePage}
      style={{
        width: containerWidth,
        columnGap: `${gridGap}px`,
        rowGap: `${rowGap}px`,
        alignContent,
        gridTemplateColumns: `repeat(${cols}, ${itemWidth}px)`,
      }}
    >
      {nodes}
    </div>
  );
});

PaginatedGridPage.displayName = 'PaginatedGridPage';

export { PaginatedGridPage as default, PaginatedGridPage };
