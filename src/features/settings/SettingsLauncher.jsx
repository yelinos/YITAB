import { Button } from 'components/Elements/Button';
import { Suspense, lazy, useEffect, useState, useRef, useCallback } from 'react';
import { MdSettings } from 'react-icons/md';

import { Tooltip } from 'components/Elements/Tooltip';
import variables from 'config/variables';
import EventBus from 'utils/eventbus';
import { EVENT } from 'config/events';

import './settingsLauncher.scss';

const loadMainModal = () => import('components/Elements/MainModal/Main');
const MainModal = lazy(loadMainModal);
const loadSettingsView = () => import('./views/Settings');
const SettingsView = lazy(loadSettingsView);
const loadDialog = () => import('components/Elements/Dialog');
const Dialog = lazy(loadDialog);

export default function SettingsLauncher() {
  const [open, setOpen] = useState(false);
  const [isPeeking, setIsPeeking] = useState(false);
  const [mountModal, setMountModal] = useState(false);
  const preloadedRef = useRef(false);
  const interactionTimerRef = useRef(null);

  useEffect(() => {
    const handlePositionEdit = () => setOpen(false);
    EventBus.on(EVENT.SEARCH_POSITION_EDIT, handlePositionEdit);
    EventBus.on(EVENT.ICON_POSITION_EDIT, handlePositionEdit);
    EventBus.on(EVENT.DESKTOP_WIDGETS_EDIT, handlePositionEdit);
    return () => {
      EventBus.off(EVENT.SEARCH_POSITION_EDIT, handlePositionEdit);
      EventBus.off(EVENT.ICON_POSITION_EDIT, handlePositionEdit);
      EventBus.off(EVENT.DESKTOP_WIDGETS_EDIT, handlePositionEdit);
    };
  }, []);

  useEffect(() => {
    const handleSettingsPeek = (active) => setIsPeeking(Boolean(active));
    EventBus.on(EVENT.SETTINGS_PEEK, handleSettingsPeek);
    return () => EventBus.off(EVENT.SETTINGS_PEEK, handleSettingsPeek);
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
    loadSettingsView();
    loadDialog();
  }, []);

  const openSettings = () => {
    setMountModal(true);
    setOpen(true);
  };

  return (
    <>
      <div className="settingsLauncher">
        <Tooltip title={variables.getMessage('modals.main.navbar.settings')}>
          <Button variant="contextual"
            type="button"
            onMouseEnter={preloadSettingsUI}
            onClick={openSettings}
            aria-label={variables.getMessage('modals.main.navbar.settings')}
          >
            <MdSettings />
          </Button>
        </Tooltip>
      </div>
      {mountModal ? (
        <Suspense fallback={null}>
          <Dialog
            closeTimeoutMS={300}
            id="modal"
            contentLabel={variables.getMessage('modals.main.navbar.settings')}
            onRequestClose={() => setOpen(false)}
            isOpen={open}
            className={`mainModal settingsModal${isPeeking ? ' settings-peeking' : ''}`}
            overlayClassName={`settingsOverlay${isPeeking ? ' settings-peeking' : ''}`}
            ariaHideApp={false}
          >
            <Suspense
              fallback={
                <div className="settingsModalLoading">
                  {variables.getMessage('modals.main.loading') || 'Loading...'}
                </div>
              }
            >
              <MainModal modalClose={() => setOpen(false)}>
                <SettingsView />
              </MainModal>
            </Suspense>
          </Dialog>
        </Suspense>
      ) : null}
    </>
  );
}
