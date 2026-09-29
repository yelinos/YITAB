import { normalizeRect, rectsIntersect } from 'utils/layout/geometry';

const PAGE_PADDING = 8;
const PAGE_PADDING_TOTAL = PAGE_PADDING * 2;
export const INDICATOR_RESERVE_HEIGHT = 20;
const MIN_ROW_GAP = 4;
const BLOCK_MARGIN = 6;

export const normalizeObstacles = (obstacles) => {
  if (!Array.isArray(obstacles) || obstacles.length === 0) {
    return [];
  }
  const result = [];
  for (const obstacle of obstacles) {
    const rect = normalizeRect(obstacle);
    if (rect) {
      result.push(rect);
    }
  }
  return result;
};

const computeLayout = ({
  reserveBottom,
  containerWidth,
  containerHeight,
  gridGap,
  itemWidth,
  itemHeight,
}) => {
  const availableWidth = Math.max(0, containerWidth - PAGE_PADDING_TOTAL);
  const availableHeight = Math.max(0, containerHeight - PAGE_PADDING_TOTAL - reserveBottom);

  const cols = Math.max(1, Math.floor((availableWidth + gridGap) / (itemWidth + gridGap)));
  const rows = Math.max(
    1,
    Math.floor((availableHeight + MIN_ROW_GAP) / (itemHeight + MIN_ROW_GAP)),
  );

  const rowGapFit = rows > 1 ? (availableHeight - rows * itemHeight) / (rows - 1) : 0;
  const rowGap = Math.min(gridGap, Math.max(MIN_ROW_GAP, rowGapFit));
  const alignContent = 'start';

  return { cols, rows, rowGap, alignContent, itemsPerPage: cols * rows };
};

const computeBlockedSlots = ({
  layout,
  containerWidth,
  gridGap,
  itemWidth,
  itemHeight,
  obstacles,
}) => {
  if (!obstacles.length) {
    return new Set();
  }
  const slotsTotal = layout.cols * layout.rows;
  if (slotsTotal <= 0) {
    return new Set();
  }

  const contentWidth = Math.max(0, containerWidth - PAGE_PADDING_TOTAL);
  const gridWidth = layout.cols * itemWidth + Math.max(0, layout.cols - 1) * gridGap;
  const offsetX = PAGE_PADDING + Math.max(0, (contentWidth - gridWidth) / 2);
  const offsetY = PAGE_PADDING;

  const blocked = new Set();
  for (let slotIndex = 0; slotIndex < slotsTotal; slotIndex++) {
    const col = slotIndex % layout.cols;
    const row = Math.floor(slotIndex / layout.cols);
    const cell = {
      left: offsetX + col * (itemWidth + gridGap),
      top: offsetY + row * (itemHeight + layout.rowGap),
      width: itemWidth,
      height: itemHeight,
    };

    for (const obstacle of obstacles) {
      if (rectsIntersect(cell, obstacle, BLOCK_MARGIN)) {
        blocked.add(slotIndex);
        break;
      }
    }
  }

  if (blocked.size >= slotsTotal) {
    return new Set();
  }

  return blocked;
};

export const resolvePagedLayout = ({
  containerWidth,
  containerHeight,
  gridGap,
  itemWidth,
  itemHeight,
  obstacles,
  itemsCount,
}) => {
  let reserveBottom = 0;
  let layout = computeLayout({
    reserveBottom,
    containerWidth,
    containerHeight,
    gridGap,
    itemWidth,
    itemHeight,
  });
  let blockedSlots = computeBlockedSlots({
    layout,
    containerWidth,
    gridGap,
    itemWidth,
    itemHeight,
    obstacles,
  });
  let availableSlots = Math.max(1, layout.cols * layout.rows - blockedSlots.size);
  let totalPages = Math.max(1, Math.ceil(itemsCount / availableSlots));

  for (let i = 0; i < 2; i++) {
    const nextReserveBottom = totalPages > 1 ? INDICATOR_RESERVE_HEIGHT : 0;
    if (nextReserveBottom === reserveBottom) {
      break;
    }
    reserveBottom = nextReserveBottom;
    layout = computeLayout({
      reserveBottom,
      containerWidth,
      containerHeight,
      gridGap,
      itemWidth,
      itemHeight,
    });
    blockedSlots = computeBlockedSlots({
      layout,
      containerWidth,
      gridGap,
      itemWidth,
      itemHeight,
      obstacles,
    });
    availableSlots = Math.max(1, layout.cols * layout.rows - blockedSlots.size);
    totalPages = Math.max(1, Math.ceil(itemsCount / availableSlots));
  }

  return { layout, blockedSlots, availableSlots, totalPages };
};

