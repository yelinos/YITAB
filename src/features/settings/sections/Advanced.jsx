import variables from 'config/variables';
import { useState } from 'react';
import Modal from 'react-modal';
import {
  MdUpload as ImportIcon,
  MdDownload as ExportIcon,
  MdRestartAlt as ResetIcon,
  MdError,
} from 'react-icons/md';

import { exportSettings, importSettings } from 'utils/settings';
import { local as localStorage } from 'utils/storage';

import { FileUpload } from 'components/Form/Settings';
import { ResetModal, Button } from 'components/Elements';

import { Header, Row, Content, Action } from 'components/Layout/Settings';

const ADVANCED_SECTION = 'modals.main.settings.sections.advanced';

const DataSection = ({ onOpenResetModal, final = true }) =>
  localStorage.get('welcomePreview') !== 'true' ? (
    <Row final={final}>
      <Content
        title={variables.getMessage('modals.main.settings.sections.advanced.data')}
        subtitle={variables.getMessage('modals.main.settings.sections.advanced.data_description')}
      />
      <div className="resetDataButtonsLayout">
        <Button
          onClick={onOpenResetModal}
          icon={<ResetIcon />}
          label={variables.getMessage('modals.main.settings.buttons.reset')}
        />
        <Button
          onClick={() => exportSettings()}
          icon={<ExportIcon />}
          label={variables.getMessage('modals.main.settings.buttons.export')}
        />
        <Button
          onClick={() => {
            const input = document.getElementById('file-input');
            input?.click();
          }}
          icon={<ImportIcon />}
          label={variables.getMessage('modals.main.settings.buttons.import')}
        />
      </div>
      <FileUpload
        id="file-input"
        accept="application/json"
        type="settings"
        loadFunction={(e) => importSettings(e)}
      />
    </Row>
  ) : (
    <div className="emptyItems">
      <div className="emptyMessage">
        <div className="loaderHolder">
          <MdError />

          <span className="title">
            {variables.getMessage(
              'modals.main.settings.sections.advanced.preview_data_disabled.title',
            )}
          </span>
          <span className="subtitle">
            {variables.getMessage(
              'modals.main.settings.sections.advanced.preview_data_disabled.description',
            )}
          </span>
        </div>
      </div>
    </div>
  );

const StylePresetsEntry = ({ onOpenStylePresets = () => {}, final = false }) => (
  <Row final={final}>
    <Content title={variables.getMessage('modals.main.settings.sections.advanced.style_presets')} />
    <Action>
      <Button
        type="settings"
        label={variables.getMessage(
          'modals.main.settings.sections.advanced.style_presets_action',
        )}
        onClick={onOpenStylePresets}
      />
    </Action>
  </Row>
);

const AnimationsEntry = ({ onOpenAnimations = () => {}, final = false }) => (
  <Row final={final}>
    <Content
      title={variables.getMessage('modals.main.settings.sections.advanced.animations')}
      subtitle={variables.getMessage(
        'modals.main.settings.sections.advanced.animations_description',
      )}
    />
    <Action>
      <Button
        type="settings"
        label={variables.getMessage(
          'modals.main.settings.sections.advanced.animations_action',
        )}
        onClick={onOpenAnimations}
      />
    </Action>
  </Row>
);

function AdvancedDataOptions({ showHeader = true }) {
  const [resetModal, setResetModal] = useState(false);

  return (
    <>
      {showHeader ? (
        <Header title={variables.getMessage(`${ADVANCED_SECTION}.title`)} report={false} />
      ) : null}
      <DataSection onOpenResetModal={() => setResetModal(true)} final={true} />
      <Modal
        closeTimeoutMS={100}
        onRequestClose={() => setResetModal(false)}
        isOpen={resetModal}
        className="Modal resetmodal mainModal"
        overlayClassName="Overlay resetoverlay"
        ariaHideApp={false}
      >
        <ResetModal modalClose={() => setResetModal(false)} />
      </Modal>
    </>
  );
}

function AdvancedOptions({ onOpenStylePresets = () => {}, onOpenAnimations = () => {}, showHeader = true }) {
  const [resetModal, setResetModal] = useState(false);

  return (
    <>
      {showHeader ? (
        <Header title={variables.getMessage(`${ADVANCED_SECTION}.title`)} report={false} />
      ) : null}
      <StylePresetsEntry onOpenStylePresets={onOpenStylePresets} />
      <AnimationsEntry onOpenAnimations={onOpenAnimations} />
      <DataSection onOpenResetModal={() => setResetModal(true)} final={true} />
      <Modal
        closeTimeoutMS={100}
        onRequestClose={() => setResetModal(false)}
        isOpen={resetModal}
        className="Modal resetmodal mainModal"
        overlayClassName="Overlay resetoverlay"
        ariaHideApp={false}
      >
        <ResetModal modalClose={() => setResetModal(false)} />
      </Modal>
    </>
  );
}

export {
  AdvancedOptions as default,
  AdvancedOptions,
  AdvancedDataOptions,
  DataSection,
  StylePresetsEntry,
};
