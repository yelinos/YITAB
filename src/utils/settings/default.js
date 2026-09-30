import { settingsStorage } from './settingsStorage';
import { buildDefaultEntries, findMissingDefaultEntries } from './defaultsModel';

const getBrowserLanguages = () => {
  if (typeof navigator === 'undefined') return [];
  const candidates = Array.isArray(navigator.languages) ? [...navigator.languages] : [];
  if (navigator.language && !candidates.includes(navigator.language)) {
    candidates.push(navigator.language);
  }
  return candidates;
};

const writeEntries = (entries) => {
  for (const [key, value] of entries) {
    if (!settingsStorage.set(key, value)) return false;
  }
  return true;
};

const readAllEntries = () =>
  settingsStorage.keys().map((key) => [key, settingsStorage.get(key)]);

const restoreEntries = (entries) => {
  settingsStorage.clear();
  return writeEntries(entries);
};

/**
 * 显式恢复默认设置。返回是否完整写入，调用方只应在成功时刷新页面。
 */
export function setDefaultSettings() {
  if (!settingsStorage.isAvailable()) return false;

  const previousEntries = readAllEntries();
  const defaultEntries = [
    ...buildDefaultEntries(getBrowserLanguages()),
    ['firstRun', 'true'],
  ];

  if (!settingsStorage.clear()) return false;
  if (writeEntries(defaultEntries)) return true;

  restoreEntries(previousEntries);
  return false;
}

/**
 * 首次启动或 firstRun 标记缺失时补齐默认项，不删除任何已有用户数据。
 */
export function initializeDefaultSettings() {
  if (!settingsStorage.isAvailable()) return false;

  const currentSettings = {};
  buildDefaultEntries(getBrowserLanguages()).forEach(([key]) => {
    currentSettings[key] = settingsStorage.get(key);
  });

  const missingEntries = findMissingDefaultEntries(currentSettings, getBrowserLanguages());

  // 事务:记录写入前的键值,任何一步失败都回滚本轮变更。
  // 与 setDefaultSettings 不同,这里不清理而是"恢复原状",避免误删用户已有键
  const previousEntries = readAllEntries();
  const rollback = () => {
    // 恢复 missingEntries 中任何被写入的键:原本不存在则删掉,原本有值则恢复
    missingEntries.forEach(([key]) => {
      const previous = previousEntries.find(([k]) => k === key);
      if (previous === undefined) {
        settingsStorage.remove(key);
      } else {
        settingsStorage.set(key, previous[1]);
      }
    });
  };

  for (const [key, value] of [...missingEntries, ['firstRun', 'true']]) {
    if (!settingsStorage.set(key, value)) {
      rollback();
      return false;
    }
  }
  return true;
}
