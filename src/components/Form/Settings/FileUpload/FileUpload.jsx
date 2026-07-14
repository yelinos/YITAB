import { memo, useEffect } from 'react';
import { logger } from 'utils/logger';

const readAsText = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error || new Error('Failed to read file'));
  reader.onabort = () => reject(new Error('File reading was cancelled'));
  reader.readAsText(file, 'UTF-8');
});

const FileUpload = memo(({ id, type, accept, loadFunction, onError }) => {
  useEffect(() => {
    const fileInput = document.getElementById(id);
    if (!fileInput) return;

    const handleChange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      try {
        const payload = type === 'settings' ? await readAsText(file) : file;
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
    <input
      id={id}
      type="file"
      style={{ display: 'none' }}
      accept={accept}
    />
  );
});

FileUpload.displayName = 'FileUpload';

export { FileUpload as default, FileUpload };
