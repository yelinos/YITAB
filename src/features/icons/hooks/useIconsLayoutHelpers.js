/**
 * @module useIconsLayoutHelpers
 * @description useIconsLayout 中可独立抽取的纯工具函数，避免 hook 文件过大。
 */

export const cursorForResizeEdge = (edge) => {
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
