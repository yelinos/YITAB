import variables from 'config/variables';
import { MdClose } from 'react-icons/md';
import { Tooltip } from 'components/Elements';
import mueAboutIcon from 'assets/icons/mue_about.png';
function ModalTopBar({ onClose }) {
  const title = variables.getMessage('modals.main.navbar.settings');

  return (
    <div className="modalTopBar">
      <div className="topBarLeft">
        <img src={mueAboutIcon} alt="Mue" className="topBarLogo" draggable={false} />
        <div className="breadcrumbs">
          <span className="breadcrumb-segment">
            <span className="breadcrumb-item breadcrumb-current">{title}</span>
          </span>
        </div>
      </div>
      <div className="topBarRight">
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
