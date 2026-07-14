import { compressAccurately, filetoDataURL } from 'image-conversion';

export const BACKGROUND_STORAGE_LIMIT_BYTES = 4_850_000;

const IMAGE_EXTENSIONS = /\.(?:avif|gif|jpe?g|png|webp)$/i;
const VIDEO_EXTENSIONS = /\.(?:mp4|ogg|webm)$/i;

export const getBackgroundMediaKind = (file) => {
  const type = typeof file?.type === 'string' ? file.type.toLowerCase() : '';
  const name = typeof file?.name === 'string' ? file.name : '';

  if (type.startsWith('video/') || VIDEO_EXTENSIONS.test(name)) {
    return 'video';
  }
  if (type.startsWith('image/') || IMAGE_EXTENSIONS.test(name)) {
    return 'image';
  }
  return null;
};

export const upsertBackground = (backgrounds, dataUrl, index = backgrounds.length) => {
  const updated = [...backgrounds];
  const targetIndex = Number.isInteger(index) && index >= 0 ? index : updated.length;
  updated[targetIndex] = dataUrl;
  return updated;
};

const encodedByteLength = (value) => new TextEncoder().encode(value).length;

export const estimateStorageUsage = (values) => encodedByteLength(JSON.stringify(values));

export const estimateStorageUsageWithOverride = (storage, key, value) => {
  const values = storage.keys().reduce((snapshot, storageKey) => {
    snapshot[storageKey] = storage.get(storageKey);
    return snapshot;
  }, {});
  values[key] = value;
  return estimateStorageUsage(values);
};

export const hasStorageCapacity = (
  storage,
  key,
  value,
  limit = BACKGROUND_STORAGE_LIMIT_BYTES,
) => estimateStorageUsageWithOverride(storage, key, value) <= limit;

const readAsDataURL = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error || new Error('Failed to read background file'));
  reader.onabort = () => reject(new Error('Background file reading was cancelled'));
  reader.readAsDataURL(file);
});

export const processBackgroundFile = async (file) => {
  const mediaKind = getBackgroundMediaKind(file);
  if (!mediaKind) {
    throw new TypeError('Unsupported background file type');
  }

  if (mediaKind === 'video') {
    return {
      dataUrl: await readAsDataURL(file),
      mediaKind,
    };
  }

  const compressedFile = await compressAccurately(file, {
    size: 450,
    accuracy: 0.9,
  });
  return {
    dataUrl: await filetoDataURL(compressedFile),
    mediaKind,
  };
};
