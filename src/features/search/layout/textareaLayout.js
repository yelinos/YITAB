// 输入和返回值使用逻辑像素；视口边界与 baseTop 使用屏幕像素。
export const getTextareaExpansion = ({
  baseHeight,
  desiredExtraHeight,
  scale,
  baseTop,
  viewportHeight,
  topReserve = 100,
  bottomReserve = 20,
}) => {
  const spaceBelow = Math.max(0, viewportHeight - bottomReserve - baseTop - baseHeight * scale);
  const spaceAbove = Math.max(0, baseTop - topReserve);
  const extraHeight = Math.max(0, Math.floor(Math.min(
    desiredExtraHeight,
    (spaceBelow + spaceAbove) / scale,
  )));
  return {
    height: baseHeight + extraHeight,
    offset: Math.max(0, extraHeight * scale - spaceBelow) / scale,
  };
};
