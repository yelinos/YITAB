import variables from 'config/variables';
import { useEffect, useState } from 'react';
import { MdClose, MdRefresh } from 'react-icons/md';
import { Tooltip } from 'components/Elements';
import EventBus from 'utils/eventbus';
import { hideReminder, reminderEventName } from 'utils/reminder';
function ModalTopBar({ onClose }) {
  const title = variables.getMessage('modals.main.navbar.settings');
  const [showReminder, setShowReminder] = useState(localStorage.getItem('showReminder') === 'true');

  useEffect(() => {
    const handleReminder = (value) => {
      if (typeof value === 'boolean') {
        setShowReminder(value);
        return;
      }
      setShowReminder(localStorage.getItem('showReminder') === 'true');
    };

    EventBus.on(reminderEventName, handleReminder);
    return () => EventBus.off(reminderEventName, handleReminder);
  }, []);

  return (
    <div className="modalTopBar">
      <div className="topBarLeft">
        <div className="breadcrumbs">
          <span className="breadcrumb-segment">
            <span className="breadcrumb-item breadcrumb-current">{title}</span>
          </span>
        </div>
      </div>
      <div className="topBarRight">
        {showReminder && (
          <div className="settingsRefresh">
            <button
              type="button"
              className="settingsRefreshButton"
              onClick={() => window.location.reload()}
            >
              <MdRefresh />
              {variables.getMessage('modals.main.error_boundary.refresh')}
            </button>
            <button
              type="button"
              className="settingsRefreshDismiss"
              aria-label={variables.getMessage('modals.welcome.buttons.close')}
              onClick={() => hideReminder()}
            >
              <MdClose />
            </button>
          </div>
        )}
        <Tooltip title={variables.getMessage('modals.welcome.buttons.close')} key="closeTooltip">
          <span className="closeModal" onClick={onClose}>
            <MdClose />
          </span>
        </Tooltip>
      </div>
    </div>
  );
}

export default ModalTopBar;
