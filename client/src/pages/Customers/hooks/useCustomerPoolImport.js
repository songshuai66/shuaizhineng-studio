import { useState } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';
import * as XLSX from 'xlsx';

export function useCustomerPoolImport(fetchList, setImportVisible) {
  const [importUploading, setImportUploading] = useState(false);

  const handleDownloadTemplate = () => {
    const templateHeaders = ['客户姓名', '电话', '业务类别', '跟进状态', '客户需求', '备注'];
    const ws = XLSX.utils.aoa_to_sheet([templateHeaders]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '模板');
    XLSX.writeFile(wb, '客户导入模板.xlsx');
  };

  const handleImport = async (file) => {
    setImportUploading(true);
    try {
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const wb = XLSX.read(e.target.result, { type: 'array' });
            const sheet = wb.Sheets[wb.SheetNames[0]];
            const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
            resolve(rows);
          } catch (err) { reject(err); }
        };
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
      });

      if (!data || data.length === 0) {
        message.warning('文件中没有数据');
        return false;
      }

      const headerMap = {
        '客户姓名': 'name', '电话': 'phone',
        '跟进状态': 'follow_status',
        '业务类别': 'business_category',
        '客户需求': 'customer_demand', '备注': 'remark',
      };

      let success = 0, fail = 0;
      for (const row of data) {
        const customer = {};
        Object.entries(row).forEach(([header, val]) => {
          const key = headerMap[header];
          if (key && val !== '' && val !== null && val !== undefined) {
            customer[key] = String(val).trim();
          }
        });
        if (!customer.name) { fail++; continue; }
        try {
          await request.post('/customers', customer);
          success++;
        } catch { fail++; }
      }

      message.success(`导入完成：成功 ${success} 条，失败 ${fail} 条`);
      setImportVisible(false);
      fetchList();
    } catch (err) {
      message.error('文件解析失败，请检查格式');
    } finally {
      setImportUploading(false);
    }
    return false;
  };

  return { importUploading, handleDownloadTemplate, handleImport };
}
