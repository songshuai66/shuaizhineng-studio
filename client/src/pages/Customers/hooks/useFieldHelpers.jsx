import React from 'react';
import { Form, Input, Select, DatePicker, Upload, Button } from 'antd';
import { UploadOutlined, PhoneOutlined } from '@ant-design/icons';
import ChecklistInput from '../../../components/ChecklistInput';
import dayjs from 'dayjs';
import { parseFieldOptions } from '../../../config/customerFields';

export function buildSelectOptions(field, optionsMap) {
  const dynamicKey = field.field_key;
  if (optionsMap[dynamicKey] && optionsMap[dynamicKey].length > 0) {
    return optionsMap[dynamicKey];
  }
  const filterOpts = field.is_filterable ? parseFieldOptions(field.filter_options) : [];
  if (filterOpts.length > 0) {
    return filterOpts.map((o) => {
      if (typeof o === 'object') return o;
      return { label: o, value: o };
    });
  }
  const opts = parseFieldOptions(field.options);
  if (opts.length > 0) {
    return opts.map((o) => {
      if (typeof o === 'object') return o;
      return { label: o, value: o };
    });
  }
  return [];
}

export function hasSelectableOptions(field, optionsMap) {
  const dynamicKey = field.field_key;
  if (optionsMap[dynamicKey] && optionsMap[dynamicKey].length > 0) return true;
  if (field.is_filterable && parseFieldOptions(field.filter_options).length > 0) return true;
  if (parseFieldOptions(field.options).length > 0) return true;
  return false;
}

export function renderFormField(field, optionsMap, dataDevPrefix = '表单') {
  const rules = [];
  if (field.required) {
    rules.push({ required: true, message: `请输入${field.name}` });
  }

  const selectOpts = hasSelectableOptions(field, optionsMap) ? buildSelectOptions(field, optionsMap) : [];
  let input;
  switch (field.type) {
    case 'phone':
      input = <Input placeholder="请输入电话" prefix={<PhoneOutlined style={{ color: '#52c41a' }} />} />;
      break;
    case 'text':
    case 'email':
      if (selectOpts.length > 0) {
        input = <Select placeholder={`请选择${field.name}`} options={selectOpts} allowClear />;
      } else {
        input = <Input placeholder={`请输入${field.name}`} />;
      }
      break;
    case 'number':
      input = <Input type="number" placeholder={`请输入${field.name}`} />;
      break;
    case 'select':
      input = (
        <Select placeholder={`请选择${field.name}`} options={selectOpts} allowClear />
      );
      break;
    case 'textarea':
      input = <Input.TextArea rows={3} placeholder={`请输入${field.name}`} />;
      break;
    case 'checklist':
      input = <ChecklistInput placeholder={`添加${field.name}（回车确认）...`} />;
      break;
    case 'date':
      input = <DatePicker style={{ width: '100%' }} placeholder={`请选择${field.name}`} />;
      break;
    case 'file':
      input = (
        <Upload beforeUpload={() => false} multiple>
          <Button icon={<UploadOutlined />}>选择文件</Button>
        </Upload>
      );
      break;
    default:
      input = <Input placeholder={`请输入${field.name}`} />;
  }
  return (
    <Form.Item key={field.field_key} name={field.field_key} label={<span data-dev={`${dataDevPrefix} > ${field.section || '拓展信息'} > ${field.name} | ${field.field_key}`}>{field.name}</span>} rules={rules}>
      {input}
    </Form.Item>
  );
}

export function formatDetailValue(field, value, optionsMap) {
  if (value === null || value === undefined || value === '') return '-';
  switch (field.type) {
    case 'date':
      return dayjs(value).format('YYYY-MM-DD');
    case 'number':
      if (field.field_key === 'house_area') return `${value}㎡`;
      if (field.field_key === 'budget') return `${value}万`;
      return String(value);
    case 'select': {
      const opts = optionsMap[field.field_key] || [];
      const found = opts.find((o) => o.value === value);
      return found ? found.label : String(value);
    }
    case 'file':
      if (Array.isArray(value)) return value.map((f) => f.name || f).join(', ');
      return String(value);
    default:
      return String(value);
  }
}
