import { useEffect, useState } from 'react';
import Modal from 'react-modal';
import { MdSettings } from 'react-icons/md';

import { Tooltip } from 'components/Elements';
import { MainModal } from 'components/Elements';
import variables from 'config/variables';
import EventBus from 'utils/eventbus';

import './settingsLauncher.scss';

export default function SettingsLauncher() {
  const [open, setOpen] = useState(false);
  const [isPeeking, setIsPeeking] = useState(false);

  useEffect(() => {
    const handlePositionEdit = () => setOpen(false);
    EventBus.on('search-position-edit', handlePositionEdit);
    return () => EventBus.off('search-position-edit', handlePositionEdit);
  }, []);

  useEffect(() => {
    const handleSettingsPeek = (active) => setIsPeeking(Boolean(active));
    EventBus.on('settings-peek', handleSettingsPeek);
    return () => EventBus.off('settings-peek', handleSettingsPeek);
  }, []);

  useEffect(() => {
    if (!open && isPeeking) {
      setIsPeeking(false);
    }
  }, [open, isPeeking]);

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
        className={`Modal mainModal settingsModal${isPeeking ? ' settings-peeking' : ''}`}
        overlayClassName={`Overlay settingsOverlay${isPeeking ? ' settings-peeking' : ''}`}
        ariaHideApp={false}
      >
        <MainModal modalClose={() => setOpen(false)} />
      </Modal>
    </>
  );
}
