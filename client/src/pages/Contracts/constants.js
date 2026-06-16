export const CONTRACT_TYPES = ['安装合同','施工合同','采购合同','服务合同','其他'];

export const CONTRACT_STATUS = ['草稿','待签署','客户已签','已签署','已作废','已到期'];
export const STATUS_COLORS = { '草稿': 'default', '待签署': 'warning', '客户已签': 'processing', '已签署': 'success', '已作废': 'red', '已到期': 'orange' };

export const TEMPLATE_VARIABLES = [
  { key: '{客户名称}', label: '客户名称' },
  { key: '{合同金额}', label: '合同金额' },
  { key: '{项目名称}', label: '项目名称' },
  { key: '{产品清单}', label: '产品清单' },
  { key: '{签署日期}', label: '签署日期' },
  { key: '{公司名称}', label: '公司名称' },
];

export const CONTRACT_TYPE_PROJECT_MAP = {
  '智能整装': '安装合同',
  '全屋智能': '安装合同',
  '智能单品': '采购合同',
  '装修': '施工合同',
  '土建': '施工合同',
};
