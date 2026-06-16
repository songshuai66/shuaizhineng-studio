import { useMemo } from 'react';

export function buildTree(list, parentId = 0) {
  return list
    .filter(c => (c.parent_id || 0) === parentId)
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
    .map(c => ({
      ...c,
      children: buildTree(list, c.id),
    }));
}

export function flattenTree(nodes, depth = 0, expanded) {
  const result = [];
  for (const node of nodes) {
    result.push({ ...node, _depth: depth });
    if (node.children && node.children.length > 0 && expanded.has(node.id)) {
      result.push(...flattenTree(node.children, depth + 1, expanded));
    }
  }
  return result;
}

export function useCategoryTree(data, expandedKeys) {
  const treeData = useMemo(() => buildTree(data), [data]);
  const flatList = useMemo(() => flattenTree(treeData, 0, expandedKeys), [treeData, expandedKeys]);
  return { treeData, flatList };
}
