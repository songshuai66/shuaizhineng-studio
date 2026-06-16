import { useState } from 'react';
import { Input, Checkbox, Button, Tooltip } from 'antd';
import { PlusOutlined, DeleteOutlined, DownOutlined, RightOutlined, EditOutlined } from '@ant-design/icons';

export default function ChecklistInput({ value = [], onChange, placeholder = '添加新事项...' }) {
  const items = Array.isArray(value) ? value : [];
  const [expandedNotes, setExpandedNotes] = useState({});
  const [newText, setNewText] = useState('');
  const [editingNote, setEditingNote] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');

  const trigger = (newItems) => { if (onChange) onChange(newItems); };

  const addItem = (text) => {
    if (!text.trim()) return;
    trigger([...items, { text: text.trim(), checked: false, note: '' }]);
    setNewText('');
  };

  const removeItem = (idx) => { trigger(items.filter((_, i) => i !== idx)); };

  const toggleChecked = (idx) => {
    trigger(items.map((item, i) => (i === idx ? { ...item, checked: !item.checked } : item)));
  };

  const updateText = (idx, text) => {
    trigger(items.map((item, i) => (i === idx ? { ...item, text } : item)));
  };

  const toggleNote = (idx) => {
    setExpandedNotes(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const startEditNote = (idx) => {
    setEditingNote(idx);
    setNoteDraft(items[idx]?.note || '');
  };

  const saveNote = (idx) => {
    trigger(items.map((item, i) => (i === idx ? { ...item, note: noteDraft } : item)));
    setEditingNote(null);
    setNoteDraft('');
  };

  return (
    <div style={{ border: '1px solid #d9d9d9', borderRadius: 6, padding: '8px 10px', background: '#fafafa' }}>
      {items.length === 0 ? (
        <div style={{ color: '#999', fontSize: 12, padding: '4px 0', textAlign: 'center' }}>暂无需求事项</div>
      ) : (
        items.map((item, idx) => (
          <div key={idx} style={{ marginBottom: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Checkbox checked={item.checked} onChange={() => toggleChecked(idx)} />
              <Input
                value={item.text}
                onChange={e => updateText(idx, e.target.value)}
                variant="borderless"
                style={{ flex: 1, padding: '2px 0' }}
                placeholder="输入事项..."
              />
              <Tooltip title="备注">
                <Button type="text" size="small" icon={<EditOutlined />} onClick={() => startEditNote(idx)}
                  style={{ color: item.note ? '#1677ff' : '#999' }} />
              </Tooltip>
              <Tooltip title={expandedNotes[idx] ? '收起' : '展开'}>
                <Button type="text" size="small" icon={expandedNotes[idx] ? <DownOutlined /> : <RightOutlined />}
                  onClick={() => toggleNote(idx)}
                  style={{ visibility: item.note ? 'visible' : 'hidden' }} />
              </Tooltip>
              <Tooltip title="删除">
                <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => removeItem(idx)} />
              </Tooltip>
            </div>
            {expandedNotes[idx] && item.note && editingNote !== idx && (
              <div style={{ marginLeft: 28, padding: '4px 8px', color: '#666', fontSize: 12, background: '#fff', borderRadius: 4, border: '1px solid #f0f0f0' }}>
                {item.note}
              </div>
            )}
            {editingNote === idx && (
              <div style={{ marginLeft: 28, padding: '4px 0' }}>
                <Input.TextArea value={noteDraft} onChange={e => setNoteDraft(e.target.value)} rows={2}
                  placeholder="备注内容..." autoFocus onBlur={() => saveNote(idx)}
                  onPressEnter={() => saveNote(idx)} />
              </div>
            )}
          </div>
        ))
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: items.length > 0 ? 6 : 4 }}>
        <PlusOutlined style={{ color: '#999', fontSize: 14 }} />
        <Input variant="borderless" placeholder={placeholder} style={{ flex: 1, padding: '2px 0' }}
          value={newText} onChange={e => setNewText(e.target.value)}
          onPressEnter={e => addItem(e.target.value)} />
      </div>
    </div>
  );
}
