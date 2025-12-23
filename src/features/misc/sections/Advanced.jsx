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

import { FileUpload, Radio, Text } from 'components/Form/Settings';
import { ResetModal, Button } from 'components/Elements';

import { Header, Row, Content, Action } from 'components/Layout/Settings';
import languages from '@/i18n/languages.json';

const ADVANCED_SECTION = 'modals.main.settings.sections.advanced';

const DataSection = ({ onOpenResetModal, final = true }) =>
  localStorage.getItem('welcomePreview') !== 'true' ? (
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
          onClick={() => document.getElementById('file-input').click()}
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

function AdvancedOptions({ onOpenStylePresets = () => {} }) {
  const [resetModal, setResetModal] = useState(false);

  return (
    <>
      <Header title={variables.getMessage(`${ADVANCED_SECTION}.title`)} report={false} />
      <Row>
        <Content
          title={variables.getMessage('modals.main.settings.sections.advanced.tab_name')}
          subtitle={variables.getMessage(
            'modals.main.settings.sections.advanced.tab_name_subtitle',
          )}
        />
        <Action>
          <Text name="tabName" default={variables.getMessage('tabname')} category="other" />
        </Action>
      </Row>
      <Row>
        <Content title={variables.getMessage('modals.main.settings.sections.language.title')} />
        <Action>
          <div className="languageSettings">
            <Radio name="language" options={languages} element=".other" />
          </div>
        </Action>
      </Row>
      <Row>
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

export { AdvancedOptions as default, AdvancedOptions };
