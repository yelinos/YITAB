import { TextField } from 'components/Elements/TextField';
import variables from 'config/variables';
import { useState, memo } from 'react';
import { MdClose, MdOutlineAddLink } from 'react-icons/md';
import { Button, DialogContent } from 'components/Elements';

function CustomURLModal({ modalClose, urlError, modalCloseOnly, onUrlChange }) {
  const [url, setURL] = useState('');

  return (
    <DialogContent
      title={variables.getMessage('modals.main.settings.sections.background.source.add_url')}
      titleId="background-url-title"
      closeLabel={variables.getMessage('modals.main.welcome.buttons.close')}
      onClose={modalCloseOnly}
      footer={<>
        <Button
          type="secondary"
          onClick={modalCloseOnly}
          icon={<MdClose />}
          label={variables.getMessage('modals.main.settings.sections.advanced.reset_modal.cancel')}
        />
        <Button
          variant="primary"
          onClick={() => modalClose(url)}
          icon={<MdOutlineAddLink />}
          label={variables.getMessage('modals.main.settings.sections.background.source.add_url')}
        />
      </>}
    >
      <TextField
        type="text"
        value={url}
        aria-labelledby="background-url-title"
        aria-invalid={Boolean(urlError)}
        aria-describedby={urlError ? 'background-url-error' : undefined}
        onChange={(e) => {
          setURL(e.target.value.replace(/(\r\n|\n|\r)/gm, ''));
          onUrlChange();
        }}
      />
      {urlError ? <span className="dropdown-error" id="background-url-error" role="alert">{urlError}</span> : null}
    </DialogContent>
  );
}

export default memo(CustomURLModal);
