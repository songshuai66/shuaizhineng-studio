import React, { useMemo } from 'react';
import { Tree, Button, Space, Card } from 'antd';
import { PERMISSION_TREE, getAllKeys } from '../constants/permissionTree';

const allTreeKeys = getAllKeys(PERMISSION_TREE);

const PermissionTree = ({ checkedKeys, onCheck, disabled }) => {
  const validKeys = useMemo(
    () => (checkedKeys || []).filter(k => allTreeKeys.includes(k)),
    [checkedKeys],
  );

  return (
    <Card size="small" style={{ maxHeight: 350, overflow: 'auto' }}>
      <Tree
        checkable
        checkedKeys={validKeys}
        onCheck={(keys) => onCheck(Array.isArray(keys) ? keys : keys.checked)}
        treeData={PERMISSION_TREE}
        defaultExpandAll
        selectable={false}
        disabled={disabled}
      />
      {!disabled && (
        <Space style={{ marginTop: 8 }}>
          <Button size="small" type="link" onClick={() => onCheck(getAllKeys(PERMISSION_TREE))}>全选</Button>
          <Button size="small" type="link" onClick={() => onCheck([])}>清空</Button>
        </Space>
      )}
    </Card>
  );
};

export default PermissionTree;
