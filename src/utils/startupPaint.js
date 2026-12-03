const pendingRoots = new WeakSet();
const PENDING_ATTRIBUTE = 'data-startup-pending';

// 主应用先绘制同一张预览，再移除覆盖在首屏的轻量壁纸层。
export function finishStartup({
  root = globalThis.document?.documentElement,
  requestFrame = globalThis.requestAnimationFrame?.bind(globalThis),
} = {}) {
  if (!root?.hasAttribute(PENDING_ATTRIBUTE) || pendingRoots.has(root)) return;

  const release = () => {
    root.removeAttribute(PENDING_ATTRIBUTE);
    for (const property of ['--startup-surface', '--startup-color', '--startup-filter', '--startup-layer-display']) {
      root.style?.removeProperty(property);
    }
    pendingRoots.delete(root);
  };

  if (!requestFrame) {
    release();
    return;
  }

  pendingRoots.add(root);
  requestFrame(() => {
    requestFrame(release);
  });
}
