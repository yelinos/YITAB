import { local } from 'utils/storage';

export const settingsStorage = {
  // 透传 getter,保持与 local.available 同语义(动态检测,非静态快照)
  get available() {
    return local.available;
  },
  isAvailable: local.isAvailable,
  get: (key, fallback = null) => local.get(key, fallback),
  set: (key, value) => local.set(key, value),
  remove: (key) => local.remove(key),
  clear: () => local.clear(),
  keys: () => local.keys(),
  getObject: (key, fallback = null) => local.getObject(key, fallback),
  setObject: (key, value) => local.setObject(key, value),
};
