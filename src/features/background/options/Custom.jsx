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
import { compressAccurately, filetoDataURL } from 'image-conversion';
import { logger } from 'utils/logger';
import { local as localStorage } from 'utils/storage';
import videoCheck from '../api/videoCheck';
import { getOfflineImageIds, getHiddenOfflineImageIds, OFFLINE_IMAGE_HIDDEN_KEY } from '../api/offlineImage';

import { Checkbox, FileUpload } from 'components/Form/Settings';
import { Tooltip, Button } from 'components/Elements';
import Modal from 'react-modal';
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
  const [currentBackgroundIndex, setCurrentBackgroundIndex] = useState(0);
  const [headerActionsTarget, setHeaderActionsTarget] = useState(null);
  const customDnd = useRef(null);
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

  const handleCustomBackground = useCallback((e, index) => {
    const result = e.target.result;

    setCustomBackground((prev) => {
      const updated = [...prev];
      updated[index || updated.length] = result;
      localStorage.setObject('customBackground', updated);
      showReminder();
      return updated;
    });
  }, []);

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
    const newIndex = customBackground.length;
    const input = document.getElementById('bg-input');
    if (!input) return;
    input.setAttribute('index', newIndex);
    input.click();
    setCurrentBackgroundIndex(newIndex);
  }, [customBackground.length]);

  const addCustomURL = useCallback((e) => {
    // regex: https://ihateregex.io/expr/url/
    const urlRegex =
      /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._~#=]{1,256}\.[a-zA-Z0-9()]{1,63}\b([-a-zA-Z0-9()!@:%_.~#?&=]*)/;
    if (urlRegex.test(e) === false) {
      return setUrlError(variables.getMessage('widgets.quicklinks.url_error'));
    }

    const newIndex = customBackground.length;
    setCustomURLModal(false);
    setCurrentBackgroundIndex(newIndex);
    handleCustomBackground({ target: { result: e } }, newIndex);
  }, [customBackground.length, handleCustomBackground]);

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

      const settingsSize = new TextEncoder().encode(
        JSON.stringify(localStorage.keys().reduce((acc, key) => {
          acc[key] = localStorage.get(key);
          return acc;
        }, {}))
      ).length;

      if (videoCheck(file.type) === true) {
        if (settingsSize + file.size > 4850000) {
          return toast(variables.getMessage('toasts.no_storage'));
        }

        const reader = new FileReader();
        reader.onloadend = () => {
          handleCustomBackground({ target: { result: reader.result } }, currentBackgroundIndex);
        };
        reader.onerror = () => {
          logger.error('Failed to read video background');
          toast(variables.getMessage('toasts.no_storage') || 'Failed to read file');
        };
        reader.readAsDataURL(file);
        return;
      }

      compressAccurately(file, {
        size: 450,
        accuracy: 0.9,
      }).then(async (res) => {
        if (settingsSize + res.size > 4850000) {
          return toast(variables.getMessage('toasts.no_storage'));
        }

        handleCustomBackground(
          {
            target: {
              result: await filetoDataURL(res),
            },
          },
          currentBackgroundIndex,
        );
      }).catch((error) => {
        logger.error('Failed to compress dropped background image', error);
        toast(variables.getMessage('toasts.no_storage') || 'Image processing failed');
      });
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
  }, [currentBackgroundIndex, handleCustomBackground]);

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
        onClick={() => setCustomURLModal(true)}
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
                          type="settings"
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
            <div className="upload-zone" onClick={uploadCustomBackground}>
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
            </div>
          )}
        </div>
      </div>
      <FileUpload
        id="bg-input"
        accept="image/jpeg, image/png, image/webp, image/webm, image/gif, video/mp4, video/webm, video/ogg"
        loadFunction={(e) => handleCustomBackground(e, currentBackgroundIndex)}
      />
      {hasVideo && (
        <>
          <Checkbox
            name="backgroundVideoLoop"
            text={variables.getMessage(
              'modals.main.settings.sections.background.source.loop_video',
            )}
          />
          <Checkbox
            name="backgroundVideoMute"
            text={variables.getMessage(
              'modals.main.settings.sections.background.source.mute_video',
            )}
          />
        </>
      )}
      <Modal
        closeTimeoutMS={100}
        onRequestClose={() => setCustomURLModal(false)}
        isOpen={customURLModal}
        className="Modal resetmodal mainModal"
        overlayClassName="Overlay resetoverlay"
        ariaHideApp={false}
      >
        <CustomURLModal
          modalClose={addCustomURL}
          urlError={urlError}
          modalCloseOnly={() => setCustomURLModal(false)}
        />
      </Modal>
    </>
  );
});

CustomSettings.displayName = 'CustomSettings';

export default CustomSettings;
