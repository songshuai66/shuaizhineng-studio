import React, { useState, useEffect, useRef } from 'react';
import { Input } from 'antd';

export default function EditableText({ value, nodeId, field, onSave }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (editing && inputRef.current) setTimeout(() => inputRef.current.focus(), 0);
  }, [editing]);

  const startEdit = () => {
    setDraft(value ?? '');
    setEditing(true);
  };

  const save = () => {
    setEditing(false);
    if (String(draft) !== String(value ?? '')) {
      onSave(nodeId, field, draft);
    }
  };

  return editing ? (
    <Input
      ref={inputRef}
      size="small"
      value={draft}
      style={{ width: '100%' }}
      onChange={e => setDraft(e.target.value)}
      onBlur={save}
      onPressEnter={save}
      onKeyDown={e => { if (e.key === 'Escape') { setEditing(false); } }}
    />
  ) : (
    <span onClick={startEdit} style={{ cursor: 'pointer', display: 'inline-block', minWidth: 20, padding: '1px 4px', borderRadius: 2 }} title="点击编辑">
      {value || <span style={{ color: '#ccc' }}>-</span>}
    </span>
  );
}
