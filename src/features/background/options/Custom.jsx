import variables from 'config/variables';
import { memo, useRef, useState, useEffect, useLayoutEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'react-toastify';
import {
  MdCancel,
  MdAddLink,
  MdPersonalVideo,
  MdOutlineFileUpload,
  MdCloudUpload,
} from 'react-icons/md';
import { logger } from 'utils/logger';
import { local as localStorage } from 'utils/storage';
import videoCheck from '../api/videoCheck';
import {
  hasStorageCapacity,
  processBackgroundFile,
  upsertBackground,
} from '../api/backgroundUpload';
import { getOfflineImageIds, getHiddenOfflineImageIds, OFFLINE_IMAGE_HIDDEN_KEY } from '../api/offlineImage';

import { Checkbox, FileUpload } from 'components/Form/Settings';
import { Tooltip, Button } from 'components/Elements';
import Dialog from 'components/Elements/Dialog';
import { showReminder } from 'utils/reminder';

import CustomURLModal from './CustomURLModal';

const normalizeStoredList = (value) => {
  if (Array.isArray(value)) {
    return value;
  }
  if (!value) {
    return [];
  }
  return [value];
};

const getCustom = () => {
  const stored = localStorage.get('customBackground');
  if (!stored) {
    return [];
  }
  try {
    return normalizeStoredList(JSON.parse(stored));
  } catch {
    return normalizeStoredList(stored);
  }
};

const CustomSettings = memo(() => {
  const [customBackground, setCustomBackground] = useState(getCustom());
  const [hiddenOffline, setHiddenOffline] = useState(getHiddenOfflineImageIds);
  const [customURLModal, setCustomURLModal] = useState(false);
  const [urlError, setUrlError] = useState('');
  const [headerActionsTarget, setHeaderActionsTarget] = useState(null);
  const customDnd = useRef(null);
  const uploadTargetIndex = useRef(0);
  const offlineImageIds = useMemo(() => getOfflineImageIds(), []);

  const offlineBackgrounds = useMemo(() => {
    const hiddenSet = new Set(hiddenOffline);
    return offlineImageIds
      .filter((id) => !hiddenSet.has(id))
      .map((id) => ({
        kind: 'offline',
        id,
        url: `/offline-images/${id}.png`,
      }));
  }, [hiddenOffline, offlineImageIds]);

  const backgroundItems = useMemo(
    () => [
      ...offlineBackgrounds,
      ...customBackground.map((url, index) => ({
        kind: 'custom',
        id: `custom-${index}`,
        index,
        url,
      })),
    ],
    [customBackground, offlineBackgrounds],
  );

  const showStorageError = useCallback(() => {
    toast(variables.getMessage('toasts.no_storage') || 'Not enough storage');
  }, []);

  const saveCustomBackground = useCallback((dataUrl, index = customBackground.length) => {
    const updated = upsertBackground(customBackground, dataUrl, index);
    const serialized = JSON.stringify(updated);
    if (!hasStorageCapacity(localStorage, 'customBackground', serialized)) {
      showStorageError();
      return false;
    }
    if (!localStorage.set('customBackground', serialized)) {
      showStorageError();
      return false;
    }

    setCustomBackground(updated);
    showReminder();
    return true;
  }, [customBackground, showStorageError]);

  const handleBackgroundFile = useCallback(async (file, index) => {
    try {
      const { dataUrl } = await processBackgroundFile(file);
      saveCustomBackground(dataUrl, index);
    } catch (error) {
      logger.error('Failed to process background file', error);
      toast(variables.getMessage('toasts.error') || 'Failed to process background file');
    }
  }, [saveCustomBackground]);

  const modifyCustomBackground = useCallback((type, index) => {
    setCustomBackground((prev) => {
      const updated = [...prev];
      if (type === 'add') {
        updated.push('');
      } else {
        updated.splice(index, 1);
      }
      localStorage.setObject('customBackground', updated);
      showReminder();
      return updated;
    });
  }, []);

  const hideOfflineBackground = useCallback((id) => {
    setHiddenOffline((prev) => {
      if (prev.includes(id)) {
        return prev;
      }
      const updated = [...prev, id];
      localStorage.setObject(OFFLINE_IMAGE_HIDDEN_KEY, updated);
      showReminder();
      return updated;
    });
  }, []);

  const uploadCustomBackground = useCallback(() => {
    const input = document.getElementById('bg-input');
    if (!input) return;
    uploadTargetIndex.current = customBackground.length;
    input.click();
  }, [customBackground.length]);

  const addCustomURL = useCallback((e) => {
    // regex: https://ihateregex.io/expr/url/
    const urlRegex =
      /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._~#=]{1,256}\.[a-zA-Z0-9()]{1,63}\b([-a-zA-Z0-9()!@:%_.~#?&=]*)/;
    if (urlRegex.test(e) === false) {
      return setUrlError(variables.getMessage('modals.main.settings.sections.background.source.url_error'));
    }

    const newIndex = customBackground.length;
    setCustomURLModal(false);
    saveCustomBackground(e, newIndex);
  }, [customBackground.length, saveCustomBackground]);

  useLayoutEffect(() => {
    if (typeof document === 'undefined') return;
    setHeaderActionsTarget(document.getElementById('submenu-header-actions'));
  }, []);

  useEffect(() => {
    const dnd = customDnd.current;
    if (!dnd) return;

    const handleDragOver = (e) => {
      e.preventDefault();
    };

    const handleDrop = (e) => {
      e.preventDefault();
      const file = e.dataTransfer.files?.[0];
      if (!file) return;
      handleBackgroundFile(file, customBackground.length);
    };

    dnd.ondragover = handleDragOver;
    dnd.ondragenter = handleDragOver;
    dnd.ondrop = handleDrop;

    return () => {
      if (dnd) {
        dnd.ondragover = null;
        dnd.ondragenter = null;
        dnd.ondrop = null;
      }
    };
  }, [customBackground.length, handleBackgroundFile]);

  const hasVideo = customBackground.filter((bg) => videoCheck(bg)).length > 0;
  const actionButtons = (
    <div className="topbarbuttons">
      <Button
        type="settings"
        onClick={uploadCustomBackground}
        icon={<MdOutlineFileUpload />}
        label={variables.getMessage('modals.main.settings.sections.background.source.upload')}
      />
      <Button
        type="settings"
        onClick={() => {
          setUrlError('');
          setCustomURLModal(true);
        }}
        icon={<MdAddLink />}
        label={variables.getMessage('modals.main.settings.sections.background.source.add_url')}
      />
    </div>
  );

  return (
    <>
      <div className="dropzone" ref={customDnd}>
        {headerActionsTarget && createPortal(actionButtons, headerActionsTarget)}
        <div className="dropzone-content">
          {backgroundItems.length > 0 ? (
            <div className="images-row">
              {backgroundItems.map((item) => {
                const isVideo = item.kind === 'custom' && videoCheck(item.url);
                return (
                  <div key={item.id} className="customPreview">
                    <img
                      alt={variables.getMessage('modals.main.settings.sections.background.title')}
                      src={isVideo ? '' : item.url}
                      className="customPreviewImage"
                      width="84"
                      height="84"
                    />
                    {isVideo && <MdPersonalVideo className="customvideoicon" />}
                    <div className="customPreviewAction">
                      <Tooltip
                        title={variables.getMessage(
                          'modals.main.settings.sections.background.source.remove',
                        )}
                      >
                        <Button
                          type="icon"
                          aria-label={variables.getMessage('modals.main.settings.sections.background.source.remove')}
                          onClick={() =>
                            item.kind === 'custom'
                              ? modifyCustomBackground('remove', item.index)
                              : hideOfflineBackground(item.id)
                          }
                          icon={<MdCancel />}
                        />
                      </Tooltip>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <Button variant="optionCard" className="upload-zone" onClick={uploadCustomBackground}>
              <MdCloudUpload className="upload-icon" />
              <div className="upload-text">
                <h3>
                  {variables.getMessage(
                    'modals.main.settings.sections.background.source.drop_to_upload',
                  )}
                </h3>
                <p>
                  {variables.getMessage(
                    'modals.main.settings.sections.background.source.formats',
                    {
                      list: 'jpeg, png, webp, webm, gif, mp4, webm, ogg',
                    },
                  )}
                </p>
              </div>
            </Button>
          )}
        </div>
      </div>
      <FileUpload
        id="bg-input"
        accept="image/jpeg, image/png, image/webp, image/gif, video/mp4, video/webm, video/ogg"
        loadFunction={(file) => handleBackgroundFile(file, uploadTargetIndex.current)}
        onError={(error) => {
          logger.error('Failed to load selected background file', error);
          toast(variables.getMessage('toasts.error') || 'Failed to load background file');
        }}
      />
      {hasVideo && (
        <>
          <Checkbox
            name="backgroundVideoLoop"
            category="backgroundvideo"
            defaultValue={true}
            text={variables.getMessage(
              'modals.main.settings.sections.background.source.loop_video',
            )}
          />
          <Checkbox
            name="backgroundVideoMute"
            category="backgroundvideo"
            defaultValue={true}
            text={variables.getMessage(
              'modals.main.settings.sections.background.source.mute_video',
            )}
          />
        </>
      )}
      <Dialog
        onRequestClose={() => setCustomURLModal(false)}
        isOpen={customURLModal}
        aria={{ labelledby: 'background-url-title' }}
        className="resetmodal mainModal"
        overlayClassName="resetoverlay"
        ariaHideApp={false}
      >
        <CustomURLModal
          modalClose={addCustomURL}
          urlError={urlError}
          onUrlChange={() => setUrlError('')}
          modalCloseOnly={() => setCustomURLModal(false)}
        />
      </Dialog>
    </>
  );
});

CustomSettings.displayName = 'CustomSettings';

export default CustomSettings;
