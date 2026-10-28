// 模式切换保留输入和选区，只重置文本框内部的显示位置。
export const createTextareaViewport = (requestFrame, cancelFrame) => {
  let expanded = false;
  let pendingFrame = null;

  const cancelPending = () => {
    if (pendingFrame === null) return;
    cancelFrame(pendingFrame);
    pendingFrame = null;
  };

  const sync = (textarea, nextExpanded) => {
    const entering = nextExpanded && !expanded;
    expanded = nextExpanded;
    if (!nextExpanded) cancelPending();
    if (!entering || !textarea) return;

    const { value, selectionStart, selectionEnd, selectionDirection } = textarea;
    const restoreStart = () => {
      if (!expanded || !textarea.isConnected || textarea.value !== value
        || textarea.selectionStart !== selectionStart || textarea.selectionEnd !== selectionEnd
        || textarea.selectionDirection !== selectionDirection) return;
      textarea.scrollTop = 0;
      textarea.scrollLeft = 0;
    };

    restoreStart();
    // 浏览器可能在换行重排后再次滚动到光标；下一帧再校正一次。
    pendingFrame = requestFrame(() => {
      pendingFrame = null;
      restoreStart();
    });
  };

  return {
    sync,
    dispose: () => { expanded = false; cancelPending(); },
  };
};
