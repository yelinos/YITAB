import { Suspense, lazy, useEffect, useState, useRef, useCallback } from 'react';
import { MdSettings } from 'react-icons/md';

import { Tooltip } from 'components/Elements/Tooltip';
import variables from 'config/variables';
import EventBus from 'utils/eventbus';

import './settingsLauncher.scss';

const loadMainModal = () => import('components/Elements/MainModal/Main');
const MainModal = lazy(loadMainModal);
const loadReactModal = () => import('react-modal');
const Modal = lazy(async () => {
  const mod = await loadReactModal();
  return { default: mod.default };
});
const loadToastHost = () => import('./ToastHost');
const ToastHost = lazy(loadToastHost);

export default function SettingsLauncher() {
  const [open, setOpen] = useState(false);
  const [isPeeking, setIsPeeking] = useState(false);
  const [mountModal, setMountModal] = useState(false);
  const preloadedRef = useRef(false);
  const interactionTimerRef = useRef(null);

  useEffect(() => {
    const handlePositionEdit = () => setOpen(false);
    EventBus.on('search-position-edit', handlePositionEdit);
    EventBus.on('icon-position-edit', handlePositionEdit);
    EventBus.on('desktop-widgets-edit', handlePositionEdit);
    return () => {
      EventBus.off('search-position-edit', handlePositionEdit);
      EventBus.off('icon-position-edit', handlePositionEdit);
      EventBus.off('desktop-widgets-edit', handlePositionEdit);
    };
  }, []);

  useEffect(() => {
    const handleSettingsPeek = (active) => setIsPeeking(Boolean(active));
    EventBus.on('settings-peek', handleSettingsPeek);
    return () => EventBus.off('settings-peek', handleSettingsPeek);
  }, []);

  useEffect(() => {
    if (!open) {
      document.documentElement.removeAttribute('data-settings-open');
      document.documentElement.removeAttribute('data-settings-interacting');
      if (interactionTimerRef.current) {
        clearTimeout(interactionTimerRef.current);
        interactionTimerRef.current = null;
      }
      return;
    }

    const root = document.documentElement;
    root.setAttribute('data-settings-open', 'true');

    let lastInteractionAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const scheduleInteractionClear = () => {
      if (interactionTimerRef.current) {
        return;
      }
      interactionTimerRef.current = setTimeout(function checkClear() {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const elapsed = now - lastInteractionAt;
        if (elapsed >= 180) {
          interactionTimerRef.current = null;
          root.removeAttribute('data-settings-interacting');
          return;
        }
        interactionTimerRef.current = setTimeout(checkClear, Math.max(0, 180 - elapsed));
      }, 200);
    };

    const markInteracting = () => {
      lastInteractionAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (root.getAttribute('data-settings-interacting') !== 'true') {
        root.setAttribute('data-settings-interacting', 'true');
      }
      scheduleInteractionClear();
    };

    const passiveCapture = { capture: true, passive: true };
    const captureOnly = { capture: true };
    const listeners = [
      ['pointerdown', passiveCapture],
      ['pointermove', passiveCapture],
      ['wheel', passiveCapture],
      ['touchstart', passiveCapture],
      ['mousedown', passiveCapture],
      ['keydown', captureOnly],
    ];

    listeners.forEach(([event, options]) => {
      window.addEventListener(event, markInteracting, options);
    });

    return () => {
      listeners.forEach(([event, options]) => {
        window.removeEventListener(event, markInteracting, options);
      });
      root.removeAttribute('data-settings-open');
      root.removeAttribute('data-settings-interacting');
      if (interactionTimerRef.current) {
        clearTimeout(interactionTimerRef.current);
        interactionTimerRef.current = null;
      }
    };
  }, [open]);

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
    loadReactModal();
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
          <Suspense fallback={null}>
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
          </Suspense>
        </>
      ) : null}
    </>
  );
}
