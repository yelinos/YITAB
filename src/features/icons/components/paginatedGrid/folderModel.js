import variables from 'config/variables';

import { isSeparatorNode } from './bookmarks';

export const buildInitialExpandedFolderIds = (bookmarkIndex) => {
  const initial = new Set();
  for (const [id, node] of bookmarkIndex.nodesById) {
    if (Array.isArray(node?.children) && !isSeparatorNode(node)) {
      initial.add(id);
    }
  }
  return initial;
};

export const buildFolderTree = (bookmarkIndex) => {
  const { rootId } = bookmarkIndex;
  if (!rootId) return null;
  const rootNode = bookmarkIndex.nodesById.get(rootId);
  if (!rootNode || !Array.isArray(rootNode.children)) return null;

  const build = (node) => {
    if (!node?.id || !Array.isArray(node.children) || isSeparatorNode(node)) {
      return null;
    }
    const id = node.id;
    const title = id === rootId
      ? variables.getMessage('widgets.desktop.favorites')
      : node.title || variables.getMessage('widgets.desktop.folder');
    const children = node.children
      .filter((child) => child?.id && Array.isArray(child.children) && !isSeparatorNode(child))
      .map((child) => build(child))
      .filter(Boolean);
    return { id, title, children };
  };

  return build(rootNode);
};

export const collectFolderIds = (bookmarkIndex) => {
  const ids = [];
  for (const [id, node] of bookmarkIndex.nodesById) {
    if (Array.isArray(node?.children) && !isSeparatorNode(node)) {
      ids.push(id);
    }
  }
  return ids;
};

export const resolveFolderTitle = ({ bookmarkIndex, effectiveFolderId, isDesktop }) => {
  if (isDesktop) {
    return variables.getMessage('widgets.desktop.desktop');
  }
  if (!effectiveFolderId || !bookmarkIndex.rootId) {
    return variables.getMessage('widgets.desktop.directory');
  }
  if (effectiveFolderId === bookmarkIndex.rootId) {
    return variables.getMessage('widgets.desktop.favorites');
  }
  const node = bookmarkIndex.nodesById.get(effectiveFolderId);
  return node?.title || variables.getMessage('widgets.desktop.folder');
};

export const resolveFolderPath = ({ bookmarkIndex, effectiveFolderId, isDesktop }) => {
  if (isDesktop) {
    return variables.getMessage('widgets.desktop.desktop');
  }
  const { rootId } = bookmarkIndex;
  if (!rootId) return '';
  if (!effectiveFolderId || effectiveFolderId === rootId) {
    return variables.getMessage('widgets.desktop.favorites');
  }

  const parts = [];
  let currentId = effectiveFolderId;
  while (currentId && currentId !== rootId) {
    const node = bookmarkIndex.nodesById.get(currentId);
    if (!node) break;
    parts.push(node.title || variables.getMessage('widgets.desktop.folder'));
    currentId = bookmarkIndex.parentById.get(currentId);
  }
  parts.reverse();
  return [variables.getMessage('widgets.desktop.favorites'), ...parts].join(' / ');
};

export const buildActivePathIds = (bookmarkIndex, effectiveFolderId) => {
  const { rootId } = bookmarkIndex;
  if (!rootId) return new Set();
  const activeIds = new Set([rootId]);
  let currentId = effectiveFolderId;
  while (currentId && currentId !== rootId) {
    activeIds.add(currentId);
    currentId = bookmarkIndex.parentById.get(currentId);
  }
  if (effectiveFolderId) {
    activeIds.add(effectiveFolderId);
  }
  return activeIds;
};

export const buildFolderItems = ({ effectiveFolderNode, isDesktop }) => {
  if (isDesktop) {
    return [{ id: '__favorites__', isFavorites: true }];
  }

  const items = [{ id: '__back__', isBackButton: true }];
  const children = Array.isArray(effectiveFolderNode?.children)
    ? effectiveFolderNode.children
    : [];
  for (const child of children) {
    if (!child?.id || isSeparatorNode(child)) continue;
    if (child.url || Array.isArray(child.children)) {
      items.push(child);
    }
  }
  items.push({ id: '__add__', isAddButton: true });
  return items;
};
