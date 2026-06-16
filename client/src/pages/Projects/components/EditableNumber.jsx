import React, { useState, useEffect, useRef } from 'react';
import { InputNumber } from 'antd';

export default function EditableNumber({ value, nodeId, field, onSave, min = 0 }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (editing && inputRef.current) setTimeout(() => inputRef.current.focus(), 0);
  }, [editing]);

  const startEdit = () => {
    setDraft(value ?? 0);
    setEditing(true);
  };

  const save = () => {
    setEditing(false);
    if (Number(draft) !== Number(value ?? 0)) {
      onSave(nodeId, field, Number(draft));
    }
  };

  return editing ? (
    <InputNumber
      ref={inputRef}
      size="small"
      min={min}
      value={draft}
      style={{ width: '100%' }}
      onChange={v => setDraft(v)}
      onBlur={save}
      onPressEnter={save}
      onKeyDown={e => { if (e.key === 'Escape') { setEditing(false); } }}
    />
  ) : (
    <span onClick={startEdit} style={{ cursor: 'pointer', display: 'inline-block', minWidth: 20, padding: '1px 4px', borderRadius: 2 }} title="点击编辑">
      {value != null ? value : <span style={{ color: '#ccc' }}>0</span>}
    </span>
  );
}
