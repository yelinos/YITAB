import { toast } from 'react-toastify';
import variables from 'config/variables';
import { settingsStorage } from './settingsStorage';

const isValidImportValue = (value) => {
  if (value === undefined || typeof value === 'function' || typeof value === 'symbol') {
    return false;
  }
  if (value instanceof Date) return true;
  if (typeof value === 'object' && value !== null) return true;
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean';
};

const readFileText = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => resolve(event.target?.result ?? '');
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });

/**
 * It takes a JSON file of YITAB settings, parses it, and then sets the localStorage values to the values in the file.
 * @param e - The file input change event or JSON settings string to import
 */
export async function importSettings(e) {
  let content = e;

  if (e && typeof e === 'object' && 'target' in e) {
    const file = e.target?.files?.[0];
    if (!file) {
      toast(variables.getMessage('toasts.imported') || 'Import failed');
      return;
    }
    try {
      content = await readFileText(file);
    } catch {
      toast(variables.getMessage('toasts.imported') || 'Import failed');
      return;
    }
  }

  if (typeof content !== 'string' || !content.trim()) {
    toast(variables.getMessage('toasts.imported') || 'Import failed');
    return;
  }

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    toast(variables.getMessage('toasts.imported') || 'Import failed');
    return;
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    toast(variables.getMessage('toasts.imported') || 'Import failed');
    return;
  }

  let hasError = false;
  Object.keys(parsed).forEach((key) => {
    const value = parsed[key];
    if (!isValidImportValue(value)) {
      return;
    }
    const ok = settingsStorage.set(key, String(value));
    if (!ok) {
      hasError = true;
    }
  });

  if (hasError) {
    toast(variables.getMessage('toasts.imported') || 'Import partially failed');
  } else {
    toast(variables.getMessage('toasts.imported'));
  }
}
