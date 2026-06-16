import React, { useState, useEffect } from 'react';
import { Select, message } from 'antd';
import request from '../utils/request';

export default function UserSelect({ value, onChange, placeholder = '选择用户', allowClear = true, style, ...rest }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    request.get('/users')
      .then(res => {
        const data = res.data?.list || res.data || [];
        setUsers(data.map(u => ({ label: u.display_name || u.username, value: u.id })));
      })
      .catch(() => { message.error('加载用户列表失败'); })
      .finally(() => setLoading(false));
  }, []);

  return (
    <Select
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      allowClear={allowClear}
      loading={loading}
      options={users}
      showSearch
      optionFilterProp="label"
      style={style}
      {...rest}
    />
  );
}
