import variables from 'config/variables';
import { memo, useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from 'react-toastify';
import {
  MdCancel,
  MdAddLink,
  MdAddPhotoAlternate,
  MdPersonalVideo,
  MdOutlineFileUpload,
  MdFolder,
} from 'react-icons/md';
import { compressAccurately, filetoDataURL } from 'image-conversion';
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
  const stored = localStorage.getItem('customBackground');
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
  const customDnd = useRef(null);
  const offlineImageIds = useMemo(() => getOfflineImageIds(), []);

  const offlineBackgrounds = useMemo(() => {
    const hiddenSet = new Set(hiddenOffline);
    return offlineImageIds
      .filter((id) => !hiddenSet.has(id))
      .map((id) => ({
        kind: 'offline',
        id,
        url: `src/assets/offline-images/${id}.png`,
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
      localStorage.setItem('customBackground', JSON.stringify(updated));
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
      localStorage.setItem('customBackground', JSON.stringify(updated));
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
      localStorage.setItem(OFFLINE_IMAGE_HIDDEN_KEY, JSON.stringify(updated));
      showReminder();
      return updated;
    });
  }, []);

  const uploadCustomBackground = useCallback(() => {
    const newIndex = customBackground.length;
    document.getElementById('bg-input').setAttribute('index', newIndex);
    document.getElementById('bg-input').click();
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

  useEffect(() => {
    const dnd = customDnd.current;
    if (!dnd) return;

    const handleDragOver = (e) => {
      e.preventDefault();
    };

    const handleDrop = (e) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      const settings = {};

      Object.keys(localStorage).forEach((key) => {
        settings[key] = localStorage.getItem(key);
      });

      const settingsSize = new TextEncoder().encode(JSON.stringify(settings)).length;
      
      if (videoCheck(file.type) === true) {
        if (settingsSize + file.size > 4850000) {
          return toast(variables.getMessage('toasts.no_storage'));
        }

        const reader = new FileReader();
        reader.onloadend = () => {
          handleCustomBackground({ target: { result: reader.result } }, currentBackgroundIndex);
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

  return (
    <>
      <div className="dropzone" ref={customDnd}>
        <div className="imagesTopBar">
          <div>
            <MdAddPhotoAlternate />
            <div>
              <span className="title">
                {variables.getMessage(
                  'modals.main.settings.sections.background.source.custom_title',
                )}
              </span>
              <span className="subtitle">
                {variables.getMessage(
                  'modals.main.settings.sections.background.source.custom_description',
                )}
              </span>
            </div>
          </div>
          <div className="topbarbuttons">
            <Button
              type="settings"
              onClick={uploadCustomBackground}
              icon={<MdOutlineFileUpload />}
              label={variables.getMessage(
                'modals.main.settings.sections.background.source.upload',
              )}
            />
            <Button
              type="settings"
              onClick={() => setCustomURLModal(true)}
              icon={<MdAddLink />}
              label={variables.getMessage(
                'modals.main.settings.sections.background.source.add_url',
              )}
            />
          </div>
        </div>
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
            <div className="photosEmpty">
              <div className="emptyNewMessage">
                <MdAddPhotoAlternate />
                <span className="title">
                  {variables.getMessage(
                    'modals.main.settings.sections.background.source.drop_to_upload',
                  )}
                </span>
                <span className="subtitle">
                  {variables.getMessage(
                    'modals.main.settings.sections.background.source.formats',
                    {
                      list: 'jpeg, png, webp, webm, gif, mp4, webm, ogg',
                    },
                  )}
                </span>
                <Button
                  type="settings"
                  onClick={uploadCustomBackground}
                  icon={<MdFolder />}
                  label={variables.getMessage(
                    'modals.main.settings.sections.background.source.select',
                  )}
                />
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
