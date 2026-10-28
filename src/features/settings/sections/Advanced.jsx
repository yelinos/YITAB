import variables from 'config/variables';
import { useState } from 'react';
import Dialog from 'components/Elements/Dialog';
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

import { Row, Content, SectionShell, SettingsEntryRow } from 'components/Layout/Settings';

const ADVANCED_SECTION = 'modals.main.settings.sections.advanced';

const DataSection = ({ onOpenResetModal, final = true }) =>
  // 存储不可用时重置/导出/导入均无意义,按 preview 禁用态展示
  localStorage.isAvailable() && localStorage.get('welcomePreview') !== 'true' ? (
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

function AdvancedOptions({ onOpenStylePresets = () => {}, showHeader = true }) {
  const [resetModal, setResetModal] = useState(false);

  return (
    <SectionShell showHeader={showHeader} title={variables.getMessage(`${ADVANCED_SECTION}.title`)}>
      <SettingsEntryRow
        title={variables.getMessage('modals.main.settings.sections.advanced.style_presets')}
        actionLabel={variables.getMessage(
          'modals.main.settings.sections.advanced.style_presets_action',
        )}
        onOpen={onOpenStylePresets}
      />
      <DataSection onOpenResetModal={() => setResetModal(true)} final={true} />
      <Dialog
        onRequestClose={() => setResetModal(false)}
        isOpen={resetModal}
        aria={{ labelledby: 'reset-settings-title' }}
        className="resetmodal mainModal"
        overlayClassName="resetoverlay"
        ariaHideApp={false}
      >
        <ResetModal modalClose={() => setResetModal(false)} />
      </Dialog>
    </SectionShell>
  );
}

export {
  AdvancedOptions as default,
  AdvancedOptions,
  DataSection,
};
