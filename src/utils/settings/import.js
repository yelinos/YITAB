import { toast } from 'react-toastify';
import variables from 'config/variables';
import EventBus from 'utils/eventbus';
import { settingsStorage } from './settingsStorage';
import { normalizeSettingsBackup } from './schema';

const readFileText = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => resolve(event.target?.result ?? '');
    reader.onerror = () => reject(new Error('read_failed'));
    reader.readAsText(file);
  });

const getImportErrorMessage = (reason, key) => {
  const messageKey = {
    read_failed: 'toasts.import_failed.read_failed',
    invalid_json: 'toasts.import_failed.invalid_json',
    invalid_format: 'toasts.import_failed.invalid_format',
    empty_settings: 'toasts.import_failed.empty_settings',
    unsupported_version: 'toasts.import_failed.unsupported_version',
    unknown_key: 'toasts.import_failed.unknown_key',
    invalid_value: 'toasts.import_failed.invalid_value',
    storage_failed: 'toasts.import_failed.storage_failed',
  }[reason];

  return (
    (messageKey && variables.getMessage(messageKey, key ? { key } : undefined)) ||
    variables.getMessage('toasts.error') ||
    'Import failed'
  );
};

const notifyFailure = (reason, key) => {
  toast.error(getImportErrorMessage(reason, key));
  return { ok: false, reason, key };
};

const writeSettingsTransaction = (settings) => {
  const previousValues = new Map();
  const writtenKeys = [];

  for (const [key, value] of Object.entries(settings)) {
    previousValues.set(key, settingsStorage.get(key));
    if (!settingsStorage.set(key, value)) {
      writtenKeys.reverse().forEach((writtenKey) => {
        const previous = previousValues.get(writtenKey);
        if (previous === null) {
          settingsStorage.remove(writtenKey);
        } else {
          settingsStorage.set(writtenKey, previous);
        }
      });
      return false;
    }
    writtenKeys.push(key);
  }

  return true;
};

const applyImportedSettings = () => {
  EventBus.emit('refresh', 'other');
  if (typeof window !== 'undefined' && window.location?.reload) {
    window.setTimeout(() => window.location.reload(), 500);
  }
};

/**
 * 导入设置文件。校验在写入前一次性完成，任一写入失败时回滚本轮变更。
 * @param {Event|string} input 文件输入事件或 JSON 字符串
 * @returns {Promise<{ok: boolean, reason?: string, key?: string}>}
 */
export async function importSettings(input) {
  let content = input;
  const inputElement = input && typeof input === 'object' && 'target' in input
    ? input.target
    : null;

  if (inputElement) {
    const file = inputElement.files?.[0];
    if (!file) return notifyFailure('invalid_format');
    try {
      content = await readFileText(file);
    } catch {
      return notifyFailure('read_failed');
    } finally {
      inputElement.value = '';
    }
  }

  if (typeof content !== 'string' || !content.trim()) {
    return notifyFailure('invalid_format');
  }

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    return notifyFailure('invalid_json');
  }

  const result = normalizeSettingsBackup(parsed);
  if (!result.ok) {
    return notifyFailure(result.reason, result.key);
  }
  if (!settingsStorage.isAvailable()) {
    return notifyFailure('storage_failed');
  }
  if (!writeSettingsTransaction(result.settings)) {
    return notifyFailure('storage_failed');
  }

  toast.success(variables.getMessage('toasts.imported') || 'Successfully imported');
  applyImportedSettings();
  return { ok: true };
}
