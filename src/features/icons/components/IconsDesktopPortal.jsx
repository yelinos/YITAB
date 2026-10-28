import { Button } from 'components/Elements/Button';
import { createPortal } from 'react-dom';
import { MdCheck, MdDragIndicator } from 'react-icons/md';

import variables from 'config/variables';

export default function IconsDesktopPortal({
  containerRef,
  isPositionEditing,
  isDragging,
  isResizing,
  position,
  actualWidth,
  actualHeight,
  isPositionReady,
  showIconLabels = true,
  iconLabelScale = 1,
  iconLabelOpacity = 1,
  iconLabelColor = null,
  onConfirmPosition,
  onEditPointerDown,
  onEditPointerMove,
  onEditPointerUp,
  children,
}) {
  const style = {
    left: `${position.left}px`,
    top: `${position.top}px`,
    width: `${actualWidth}px`,
    height: `${actualHeight}px`,
    opacity: isPositionReady ? 1 : 0,
    '--icon-label-scale': String(iconLabelScale),
    '--icon-label-opacity': String(iconLabelOpacity),
  };

  if (iconLabelColor) {
    style['--icon-label-color'] = iconLabelColor;
  }

  return createPortal(
    <div
      ref={containerRef}
      className={`icons-desktop ${!showIconLabels ? 'labels-hidden' : ''} ${isPositionEditing ? 'editing' : ''} ${isDragging ? 'dragging' : ''} ${isResizing ? 'resizing' : ''}`}
      style={style}
    >
      <div
        className="icons-desktop-main"
      >
        {isPositionEditing ? (
          <>
            <div className="icons-edit-overlay">
              <div className="icons-edit-info">
                <MdDragIndicator />
                <span>{variables.getMessage('widgets.desktop.edit_hint')}</span>
              </div>
              <Button variant="primary"
                type="button"
                className="icons-edit-confirm"
                onClick={onConfirmPosition}
              >
                <MdCheck />
                <span>{variables.getMessage('widgets.desktop.edit_confirm')}</span>
              </Button>
            </div>

            <div
              className="icons-edit-hitarea"
              onPointerDown={onEditPointerDown}
              onPointerMove={onEditPointerMove}
              onPointerUp={onEditPointerUp}
              onPointerCancel={onEditPointerUp}
            />
          </>
        ) : null}

        <div className="icons-desktop-content">{children}</div>
      </div>
    </div>,
    document.getElementById('center') || document.body,
  );
}
