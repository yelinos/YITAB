import { memo } from 'react';
import variables from 'config/variables';
import { MdClose, MdRestartAlt } from 'react-icons/md';
import { setDefaultSettings } from 'utils/settings';
import { Button, DialogContent } from 'components/Elements';

function ResetModal({ modalClose }) {
  const reset = () => {
    if (setDefaultSettings()) {
      window.location.reload();
    }
  };

  return (
    <DialogContent
      title={variables.getMessage('modals.main.settings.sections.advanced.reset_modal.title')}
      titleId="reset-settings-title"
      closeLabel={variables.getMessage('modals.main.welcome.buttons.close')}
      onClose={modalClose}
      footer={<>
        <Button
          type="secondary"
          onClick={modalClose}
          icon={<MdClose />}
          label={variables.getMessage('modals.main.settings.sections.advanced.reset_modal.cancel')}
        />
        <Button
          variant="danger"
          onClick={() => reset()}
          icon={<MdRestartAlt />}
          label={variables.getMessage('modals.main.settings.buttons.reset')}
        />
      </>}
    >
      <span className="title">
        {variables.getMessage('modals.main.settings.sections.advanced.reset_modal.question')}
      </span>
      <span className="subtitle">
        {variables.getMessage('modals.main.settings.sections.advanced.reset_modal.information')}
      </span>
    </DialogContent>
  );
}

const MemoizedResetModal = memo(ResetModal);

export { MemoizedResetModal as default, MemoizedResetModal as ResetModal };
