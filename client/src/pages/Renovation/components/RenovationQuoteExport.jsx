import { Button, Tooltip } from 'antd';
import { FilePdfOutlined } from '@ant-design/icons';

export default function RenovationQuoteExport({ quoteId, disabled }) {
  const handleExport = () => {
    window.open(`/api/renovation-quotes/${quoteId}/export`, '_blank');
  };

  return (
    <Tooltip title="导出PDF">
      <Button type="text" icon={<FilePdfOutlined />} onClick={handleExport} disabled={disabled} data-dev="装修 > 报价 > 导出 | export" />
    </Tooltip>
  );
}
