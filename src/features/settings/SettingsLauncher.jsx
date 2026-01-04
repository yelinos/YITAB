import { Suspense, lazy, useEffect, useState, useRef, useCallback } from 'react';
import Modal from 'react-modal';
import { MdSettings } from 'react-icons/md';

import { Tooltip } from 'components/Elements/Tooltip';
import variables from 'config/variables';
import EventBus from 'utils/eventbus';

import './settingsLauncher.scss';

const loadMainModal = () => import('components/Elements/MainModal/Main');
const MainModal = lazy(loadMainModal);
const loadToastHost = () => import('./ToastHost');
const ToastHost = lazy(loadToastHost);

export default function SettingsLauncher() {
  const [open, setOpen] = useState(false);
  const [isPeeking, setIsPeeking] = useState(false);
  const [mountModal, setMountModal] = useState(false);
  const preloadedRef = useRef(false);

  useEffect(() => {
    const handlePositionEdit = () => setOpen(false);
    EventBus.on('search-position-edit', handlePositionEdit);
    EventBus.on('icon-position-edit', handlePositionEdit);
    return () => {
      EventBus.off('search-position-edit', handlePositionEdit);
      EventBus.off('icon-position-edit', handlePositionEdit);
    };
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

  const preloadSettingsUI = useCallback(() => {
    if (preloadedRef.current) {
      return;
    }
    preloadedRef.current = true;
    loadMainModal();
    loadToastHost();
  }, []);

  const openSettings = () => {
    setMountModal(true);
    setOpen(true);
  };

  return (
    <>
      <div className="settingsLauncher">
        <Tooltip title={variables.getMessage('modals.main.navbar.settings')}>
          <button
            type="button"
            onMouseEnter={preloadSettingsUI}
            onClick={openSettings}
            aria-label={variables.getMessage('modals.main.navbar.settings')}
          >
            <MdSettings />
          </button>
        </Tooltip>
      </div>
      {mountModal ? (
        <>
          <Suspense fallback={null}>
            <ToastHost />
          </Suspense>
          <Modal
            closeTimeoutMS={300}
            id="modal"
            onRequestClose={() => setOpen(false)}
            isOpen={open}
            className={`Modal mainModal settingsModal${isPeeking ? ' settings-peeking' : ''}`}
            overlayClassName={`Overlay settingsOverlay${isPeeking ? ' settings-peeking' : ''}`}
            ariaHideApp={false}
          >
            <Suspense
              fallback={
                <div className="settingsModalLoading">
                  {variables.getMessage('modals.main.loading') || 'Loading...'}
                </div>
              }
            >
              <MainModal modalClose={() => setOpen(false)} />
            </Suspense>
          </Modal>
        </>
      ) : null}
    </>
  );
}
