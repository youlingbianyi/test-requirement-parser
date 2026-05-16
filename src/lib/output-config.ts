/**
 * 输出物配置
 */

export interface OutputOption {
  id: string;
  name: string;
  description: string;
  icon: string;
  required: boolean; // 是否必选
  category: 'core' | 'advanced' | 'review';
  defaultSelected?: boolean; // 默认是否选中
}

export const OUTPUT_OPTIONS: OutputOption[] = [
  // 核心输出物（必选，固定包含在主报告中）
  {
    id: 'overview',
    name: '需求概述',
    description: '核心业务、功能范围、接口逻辑、页面用途、业务流程',
    icon: '📋',
    required: true,
    category: 'core',
    defaultSelected: true,
  },
  {
    id: 'testPoints',
    name: '测试点清单',
    description: '功能测试点、接口测试点',
    icon: '✓',
    required: true,
    category: 'core',
    defaultSelected: true,
  },
  {
    id: 'testCases',
    name: '测试用例',
    description: '功能测试用例、接口测试用例（带优先级标识）',
    icon: '📝',
    required: true,
    category: 'core',
    defaultSelected: true,
  },
  
  // 高级输出物（可选，默认全选）
  {
    id: 'layeredAnalysis',
    name: '分层测试视角',
    description: '初级/中级/高级测试员视角分析',
    icon: '👥',
    required: false,
    category: 'advanced',
    defaultSelected: true,
  },
  {
    id: 'nonFunctional',
    name: '非功能测试点',
    description: '性能、安全、兼容性、数据验证测试点',
    icon: '⚡',
    required: false,
    category: 'advanced',
    defaultSelected: true,
  },
  {
    id: 'testData',
    name: '测试数据建议',
    description: '边界值、异常数据、特殊场景数据示例',
    icon: '🔢',
    required: false,
    category: 'advanced',
    defaultSelected: true,
  },
  {
    id: 'questions',
    name: '待确认疑问',
    description: '需求模糊/缺失/矛盾点清单',
    icon: '❓',
    required: false,
    category: 'advanced',
    defaultSelected: true,
  },
  {
    id: 'risks',
    name: '风险总结',
    description: '需求风险、UI交互风险、接口稳定性风险',
    icon: '⚠️',
    required: false,
    category: 'advanced',
    defaultSelected: true,
  },
  
  // 评审输出物（可选，默认选中）
  {
    id: 'qualityCheck',
    name: '用例质量自检',
    description: '检查重复用例、步骤模糊、预期不明确、覆盖率评估',
    icon: '🔍',
    required: false,
    category: 'review',
    defaultSelected: true,
  },
  {
    id: 'caseReview',
    name: '用例评审报告',
    description: '模拟真实评审场景，AI评审员审查用例质量',
    icon: '👨‍⚖️',
    required: false,
    category: 'review',
    defaultSelected: true,
  },
];

// 获取各类输出物
export const getCoreOutputs = () => OUTPUT_OPTIONS.filter(o => o.category === 'core');
export const getAdvancedOutputs = () => OUTPUT_OPTIONS.filter(o => o.category === 'advanced');
export const getReviewOutputs = () => OUTPUT_OPTIONS.filter(o => o.category === 'review');

// 获取默认选中的输出物ID列表
export const getDefaultSelectedOutputs = (): string[] => 
  OUTPUT_OPTIONS.filter(o => o.defaultSelected).map(o => o.id);

// 兼容旧函数名
export const getDefaultOutputs = getDefaultSelectedOutputs;

// 获取高级输出物ID列表
export const getAdvancedOutputIds = (): string[] => 
  getAdvancedOutputs().map(o => o.id);

// 获取评审输出物ID列表
export const getReviewOutputIds = (): string[] => 
  getReviewOutputs().map(o => o.id);

// 检查是否全选了高级输出物
export const isAllAdvancedSelected = (selectedIds: string[]): boolean => {
  const advancedIds = getAdvancedOutputIds();
  return advancedIds.every(id => selectedIds.includes(id));
};

// 检查是否全选了评审输出物
export const isAllReviewSelected = (selectedIds: string[]): boolean => {
  const reviewIds = getReviewOutputIds();
  return reviewIds.every(id => selectedIds.includes(id));
};

// 全选高级输出物
export const selectAllAdvanced = (currentSelected: string[]): string[] => {
  const advancedIds = getAdvancedOutputIds();
  const otherSelected = currentSelected.filter(id => !advancedIds.includes(id));
  return [...otherSelected, ...advancedIds];
};

// 取消全选高级输出物
export const deselectAllAdvanced = (currentSelected: string[]): string[] => {
  const advancedIds = getAdvancedOutputIds();
  return currentSelected.filter(id => !advancedIds.includes(id));
};

// 全选评审输出物
export const selectAllReview = (currentSelected: string[]): string[] => {
  const reviewIds = getReviewOutputIds();
  const otherSelected = currentSelected.filter(id => !reviewIds.includes(id));
  return [...otherSelected, ...reviewIds];
};

// 取消全选评审输出物
export const deselectAllReview = (currentSelected: string[]): string[] => {
  const reviewIds = getReviewOutputIds();
  return currentSelected.filter(id => !reviewIds.includes(id));
};

// 按类别获取输出物
export const getOutputsByCategory = (category?: 'core' | 'advanced' | 'review') => {
  if (category) {
    return OUTPUT_OPTIONS.filter(o => o.category === category);
  }
  // 不传参数时返回按类别分组的对象
  return {
    core: OUTPUT_OPTIONS.filter(o => o.category === 'core'),
    advanced: OUTPUT_OPTIONS.filter(o => o.category === 'advanced'),
    review: OUTPUT_OPTIONS.filter(o => o.category === 'review'),
  };
};

/**
 * 生成文件配置
 */
export interface GeneratedFileConfig {
  id: string;
  name: string;           // 文件名模板
  displayName: string;    // 显示名称
  type: 'report' | 'testcase';
  icon: string;
  description: string;
  exportFormats: string[];
}

// 最终生成的文件配置（方案A：2个文件）
export const GENERATED_FILES: GeneratedFileConfig[] = [
  {
    id: 'mainReport',
    name: '测试分析报告_{project}_{date}_{model}',
    displayName: '测试分析报告',
    type: 'report',
    icon: '📄',
    description: '包含需求概述、测试策略、测试数据、风险疑问、评审报告',
    exportFormats: ['MD', 'PDF', 'Word'],
  },
  {
    id: 'testCases',
    name: '测试用例_{project}_{date}_{model}',
    displayName: '测试用例',
    type: 'testcase',
    icon: '📊',
    description: '功能测试用例、接口测试用例（Excel格式）',
    exportFormats: ['Excel', 'XMind'],
  },
];

// 生成文件名
export const generateFileName = (
  type: 'report' | 'testcase',
  projectName: string,
  modelName: string,
  format: string = 'md'
): string => {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const timeStr = date.toTimeString().slice(0, 5).replace(':', '');
  
  const fileConfig = GENERATED_FILES.find(f => f.type === type);
  if (!fileConfig) return `unknown_${dateStr}_${timeStr}.${format}`;
  
  const baseName = fileConfig.name
    .replace('{project}', projectName || '未命名项目')
    .replace('{date}', `${dateStr}_${timeStr}`)
    .replace('{model}', modelName || 'AI');
  
  const extMap: Record<string, string> = {
    'MD': 'md',
    'PDF': 'pdf',
    'Word': 'docx',
    'Excel': 'xlsx',
    'XMind': 'xmind',
  };
  
  return `${baseName}.${extMap[format] || format}`;
};
