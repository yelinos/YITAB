import { TextField } from 'components/Elements/TextField';
import { memo, useEffect } from 'react';
import { logger } from 'utils/logger';
import { readFileAsText } from 'lib/fileReader';

const FileUpload = memo(({ id, type, accept, loadFunction, onError }) => {
  useEffect(() => {
    const fileInput = document.getElementById(id);
    if (!fileInput) return;

    const handleChange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      try {
        const payload = type === 'settings' ? await readFileAsText(file, 'UTF-8') : file;
        await loadFunction(payload);
      } catch (error) {
        logger.error('Failed to load selected file', error);
        onError?.(error, file);
      } finally {
        e.target.value = '';
      }
    };

    fileInput.onchange = handleChange;

    return () => {
      if (fileInput) {
        fileInput.onchange = null;
      }
    };
  }, [id, type, loadFunction, onError]);

  return (
    <TextField variant="contextual"
      id={id}
      type="file"
      style={{ display: 'none' }}
      accept={accept}
    />
  );
});

FileUpload.displayName = 'FileUpload';

export { FileUpload as default, FileUpload };
