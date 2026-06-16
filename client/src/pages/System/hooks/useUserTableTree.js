import { useMemo } from 'react';

function buildTableTree(flatDepts, users) {
  const usersByDept = {};
  for (const u of users) {
    const key = u.department_id == null ? '__none__' : String(u.department_id);
    if (!usersByDept[key]) usersByDept[key] = [];
    usersByDept[key].push(u);
  }

  function walk(parentId) {
    const nodes = [];
    const children = flatDepts
      .filter(d => d.parent_id === parentId)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    for (const dept of children) {
      const deptUsers = (usersByDept[String(dept.id)] || []).map(u => ({ ...u, _rowType: 'user' }));
      const childDepts = walk(dept.id);
      const allChildren = [...deptUsers, ...childDepts];
      nodes.push({
        id: `dept-${dept.id}`,
        key: `dept-${dept.id}`,
        name: dept.name,
        status: dept.status,
        _rowType: 'dept',
        children: allChildren.length > 0 ? allChildren : undefined,
      });
    }
    return nodes;
  }

  const tree = walk(null);
  const unassigned = usersByDept['__none__'] || [];
  if (unassigned.length > 0) {
    tree.push({
      id: 'dept-unassigned',
      key: 'dept-unassigned',
      name: '未分配部门',
      status: 1,
      _rowType: 'dept',
      children: unassigned.map(u => ({ ...u, _rowType: 'user' })),
    });
  }
  return tree;
}

export default function useUserTableTree(flatDepts, users) {
  return useMemo(() => buildTableTree(flatDepts, users), [flatDepts, users]);
}
