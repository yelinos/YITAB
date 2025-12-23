import { useState } from 'react';
import Modal from 'react-modal';
import { MdSettings } from 'react-icons/md';

import { Tooltip } from 'components/Elements';
import { MainModal } from 'components/Elements';
import variables from 'config/variables';

import './settingsLauncher.scss';

export default function SettingsLauncher() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="settingsLauncher">
        <Tooltip title={variables.getMessage('modals.main.navbar.settings')}>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={variables.getMessage('modals.main.navbar.settings')}
          >
            <MdSettings />
          </button>
        </Tooltip>
      </div>
      <Modal
        closeTimeoutMS={300}
        id="modal"
        onRequestClose={() => setOpen(false)}
        isOpen={open}
        className="Modal mainModal"
        overlayClassName="Overlay settingsOverlay"
        ariaHideApp={false}
      >
        <MainModal modalClose={() => setOpen(false)} />
      </Modal>
    </>
  );
}
