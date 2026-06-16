import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider, App as AntdApp } from 'antd';
import App from './App.jsx';
import './index.css';

const zhCN = {
  locale: 'zh-cn',
  Modal: { okText: '确定', cancelText: '取消', justOkText: '知道了' },
  Popconfirm: { okText: '确定', cancelText: '取消' },
  Form: { optional: '（可选）', defaultValidateMessages: { default: '字段验证错误${label}', required: '请输入${label}', enum: '${label}必须是其中一个[${enum}]', whitespace: '${label}不能为空字符' } },
  Table: { filterTitle: '筛选', filterConfirm: '确定', filterReset: '重置', filterEmptyText: '无筛选项', selectAll: '全选当页', selectInvert: '反选当页', selectNone: '清空所有', selectionAll: '全选所有', sortTitle: '排序', expand: '展开行', collapse: '关闭行', triggerDesc: '点击降序', triggerAsc: '点击升序', cancelSort: '取消排序', emptyText: '暂无数据' },
  global: { placeholder: '请选择', close: '关闭', sortable: '可排序' },
  Tour: { Next: '下一步', Previous: '上一步', Finish: '结束导览' },
  Transfer: { titles: ['', ''], searchPlaceholder: '请输入搜索内容', itemUnit: '项', itemsUnit: '项', remove: '删除', selectCurrent: '全选当页', removeCurrent: '删除当页', selectAll: '全选所有', deselectAll: '取消全选', removeAll: '删除全部', selectInvert: '反选当页' },
  Upload: { uploading: '文件上传中', removeFile: '删除文件', uploadError: '上传错误', previewFile: '预览文件', downloadFile: '下载文件' },
  Empty: { description: '暂无数据' },
  Icon: { icon: '图标' },
  Text: { edit: '编辑', copy: '复制', copied: '复制成功', expand: '展开', collapse: '收起' },
  QRCode: { expired: '二维码过期', refresh: '点击刷新', scanned: '已扫描' },
  ColorPicker: { presetEmpty: '暂无', transparent: '无色', singleColor: '单色', gradientColor: '渐变色' },
  Pagination: { items_per_page: '条/页', jump_to: '跳至', jump_to_confirm: '确定', page: '页', prev_page: '上一页', next_page: '下一页', prev_5: '向前 5 页', next_5: '向后 5 页', prev_3: '向前 3 页', next_3: '向后 3 页', page_size: '页码' },
};

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ConfigProvider
        locale={zhCN}
        theme={{
          token: {
            colorPrimary: '#007AFF',
            colorPrimaryBg: '#e8f4fd',
            colorPrimaryBgHover: '#d0e8fc',
            colorPrimaryBorder: '#91caff',
            colorPrimaryHover: '#4096ff',
            colorPrimaryActive: '#0958d9',
            colorSuccess: '#34c759',
            colorWarning: '#ff9500',
            colorError: '#ff3b30',
            colorInfo: '#007AFF',
            colorBgBase: '#ffffff',
            colorBgContainer: '#ffffff',
            colorBgLayout: '#f5f5f7',
            colorBgElevated: '#ffffff',
            colorText: '#1d1d1f',
            colorTextSecondary: '#86868b',
            colorTextTertiary: '#aeaeb2',
            colorTextQuaternary: '#c7c7cc',
            colorBorder: '#e5e5ea',
            colorBorderSecondary: '#f2f2f7',
            borderRadius: 10,
            borderRadiusLG: 14,
            borderRadiusSM: 8,
            borderRadiusXS: 6,
            paddingContentHorizontal: 24,
            paddingContentVertical: 24,
            paddingLG: 24,
            fontSize: 14,
            fontSizeLG: 16,
            fontSizeXL: 20,
            fontSizeHeading1: 32,
            fontSizeHeading2: 26,
            fontSizeHeading3: 22,
            fontSizeHeading4: 18,
            fontSizeHeading5: 16,
            boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.06)',
            boxShadowSecondary: '0 4px 14px rgba(0,0,0,0.06)',
            controlHeight: 36,
            controlHeightLG: 44,
            controlHeightSM: 28,
            lineHeight: 1.5715,
          },
          components: {
            Card: {
              borderRadius: 14,
              padding: 24,
              colorBgContainer: '#ffffff',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.06)',
            },
            Button: {
              borderRadius: 10,
              controlHeight: 36,
              controlHeightLG: 44,
              paddingContentHorizontal: 20,
              fontWeight: 500,
            },
            Menu: {
              itemBorderRadius: 8,
              itemMarginInline: 8,
              itemHeight: 40,
            },
            Table: {
              borderRadius: 12,
              cellPaddingBlock: 12,
              cellPaddingInline: 16,
              headerBg: '#fafafa',
              headerColor: '#86868b',
              headerSplitColor: 'transparent',
              rowHoverBg: '#f5f5f7',
            },
            Modal: {
              borderRadius: 16,
              paddingContentHorizontal: 24,
              paddingContentVertical: 24,
              titleFontSize: 18,
            },
            Input: {
              borderRadius: 10,
              controlHeight: 40,
              paddingInline: 14,
              activeBorderColor: '#007AFF',
              hoverBorderColor: '#aeaeb2',
            },
            Select: {
              borderRadius: 10,
              controlHeight: 40,
            },
            Tag: {
              borderRadius: 6,
              fontSize: 12,
            },
            Layout: {
              bodyBg: '#f5f5f7',
              headerBg: 'rgba(255,255,255,0.72)',
            },
            Statistic: {
              titleFontSize: 13,
              contentFontSize: 26,
            },
            Breadcrumb: {
              fontSize: 13,
              colorText: '#86868b',
              linkColor: '#007AFF',
            },
            Badge: {
              colorBorderBg: '#ffffff',
            },
            Popconfirm: {
              getPopupContainer: (trigger) => trigger.parentElement || document.body,
            },
          },
        }}
      >
        <AntdApp>
          <App />
        </AntdApp>
      </ConfigProvider>
    </BrowserRouter>
  </StrictMode>
);
