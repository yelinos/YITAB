export const DESKTOP_ID = '__desktop__';

export const isSeparatorNode = (node) => node?.type === 'separator';

export const buildBookmarkIndex = (bookmarkTree) => {
  const nodesById = new Map();
  const parentById = new Map();

  if (!Array.isArray(bookmarkTree) || bookmarkTree.length === 0) {
    return { nodesById, parentById, rootId: null };
  }

  const stack = [];
  for (let i = bookmarkTree.length - 1; i >= 0; i--) {
    stack.push({ node: bookmarkTree[i], parentId: null });
  }

  while (stack.length) {
    const { node, parentId } = stack.pop();
    if (!node?.id) continue;

    nodesById.set(node.id, node);
    if (parentId != null) {
      parentById.set(node.id, parentId);
    }

    if (Array.isArray(node.children) && node.children.length) {
      for (let i = node.children.length - 1; i >= 0; i--) {
        stack.push({ node: node.children[i], parentId: node.id });
      }
    }
  }

  return { nodesById, parentById, rootId: bookmarkTree[0]?.id ?? null };
};

