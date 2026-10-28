export const getEngineDropdownLayout = ({
  anchor, viewportWidth, viewportHeight, scale = 1, preferredWidth = 180, contentHeight = 380,
}) => {
  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1;
  const edge = 8;
  const gap = 12 * safeScale;
  const below = Math.max(0, viewportHeight - anchor.bottom - gap - edge);
  const above = Math.max(0, anchor.top - gap - edge);
  const requiredHeight = Math.min(contentHeight, 140) * safeScale;
  const placement = below >= requiredHeight || below >= above ? 'bottom' : 'top';
  const width = Math.min(preferredWidth, Math.max(0, viewportWidth - edge * 2) / safeScale);
  const left = Math.max(edge, Math.min(anchor.left, viewportWidth - edge - width * safeScale));

  return {
    placement,
    maxHeight: (placement === 'top' ? above : below) / safeScale,
    width,
    offsetX: (left - anchor.left) / safeScale,
  };
};
