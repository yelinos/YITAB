import { useState } from 'react';
import { createPortal } from 'react-dom';

const HEADER_CENTER_ID = 'modal-header-center';

/**
 * 挂载到设置弹窗顶栏中央容器的分段控件(经 Portal 渲染)。
 * 顶栏容器不存在(弹窗未挂载)时不渲染任何内容。
 * @param {Array<{key: string, icon: ReactNode, label: string, active: boolean, onClick: Function}>} options
 */
const SegmentedControlPortal = ({ options }) => {
  const [portalTarget] = useState(() =>
    typeof document === 'undefined' ? null : document.getElementById(HEADER_CENTER_ID),
  );

  if (!portalTarget) {
    return null;
  }

  return createPortal(
    <div className="segmented-control">
      {options.map((option) => (
        <div
          key={option.key}
          className={`segment-option ${option.active ? 'active' : ''}`}
          onClick={option.onClick}
        >
          {option.icon}
          <span>{option.label}</span>
        </div>
      ))}
    </div>,
    portalTarget,
  );
};

export { SegmentedControlPortal as default, SegmentedControlPortal };
