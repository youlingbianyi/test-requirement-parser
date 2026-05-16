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
}

export const OUTPUT_OPTIONS: OutputOption[] = [
  // 核心输出物（必选）
  {
    id: 'overview',
    name: '需求概述',
    description: '核心业务、功能范围、接口逻辑、页面用途、业务流程',
    icon: '📋',
    required: true,
    category: 'core',
  },
  {
    id: 'testPoints',
    name: '测试点清单',
    description: '功能测试点、接口测试点',
    icon: '✓',
    required: true,
    category: 'core',
  },
  {
    id: 'testCases',
    name: '测试用例',
    description: '功能测试用例、接口测试用例（带优先级标识）',
    icon: '📝',
    required: true,
    category: 'core',
  },
  
  // 高级输出物（可选）
  {
    id: 'layeredAnalysis',
    name: '分层测试视角',
    description: '初级/中级/高级测试员视角分析',
    icon: '👥',
    required: false,
    category: 'advanced',
  },
  {
    id: 'nonFunctional',
    name: '非功能测试点',
    description: '性能、安全、兼容性、数据验证测试点',
    icon: '⚡',
    required: false,
    category: 'advanced',
  },
  {
    id: 'testData',
    name: '测试数据建议',
    description: '边界值、异常数据、特殊场景数据示例',
    icon: '🔢',
    required: false,
    category: 'advanced',
  },
  {
    id: 'questions',
    name: '待确认疑问',
    description: '需求模糊/缺失/矛盾点清单',
    icon: '❓',
    required: false,
    category: 'advanced',
  },
  {
    id: 'risks',
    name: '风险总结',
    description: '需求风险、UI交互风险、接口稳定性风险',
    icon: '⚠️',
    required: false,
    category: 'advanced',
  },
  
  // 评审输出物（可选）
  {
    id: 'qualityCheck',
    name: '用例质量自检',
    description: '检查重复用例、步骤模糊、预期不明确、覆盖率评估',
    icon: '🔍',
    required: false,
    category: 'review',
  },
  {
    id: 'caseReview',
    name: '用例评审报告',
    description: '模拟真实评审场景，AI评审员审查用例质量',
    icon: '👨‍⚖️',
    required: false,
    category: 'review',
  },
];

/**
 * 获取默认选中的输出物
 */
export function getDefaultOutputs(): string[] {
  return OUTPUT_OPTIONS.filter(opt => opt.required || opt.category === 'core').map(opt => opt.id);
}

/**
 * 获取分类后的输出物
 */
export function getOutputsByCategory(): Record<string, OutputOption[]> {
  return {
    core: OUTPUT_OPTIONS.filter(opt => opt.category === 'core'),
    advanced: OUTPUT_OPTIONS.filter(opt => opt.category === 'advanced'),
    review: OUTPUT_OPTIONS.filter(opt => opt.category === 'review'),
  };
}

/**
 * 构建系统提示词，根据选中的输出物动态生成
 */
export function buildPromptByOutputs(selectedOutputs: string[]): {
  includedSections: string[];
  excludedSections: string[];
  promptInstruction: string;
} {
  const includedSections: string[] = [];
  const excludedSections: string[] = [];
  
  const sectionMap: Record<string, { name: string; section: string }> = {
    overview: { name: '需求概述', section: '二' },
    layeredAnalysis: { name: '分层测试视角分析', section: '三' },
    testPoints: { name: '测试点清单', section: '四' },
    nonFunctional: { name: '非功能测试点', section: '五' },
    questions: { name: '待确认疑问', section: '五' },
    testCases: { name: '测试用例', section: '六' },
    testData: { name: '测试数据建议', section: '七' },
    risks: { name: '业务&测试风险总结', section: '八' },
  };
  
  Object.entries(sectionMap).forEach(([id, info]) => {
    if (selectedOutputs.includes(id)) {
      includedSections.push(info.name);
    } else {
      excludedSections.push(info.name);
    }
  });
  
  let promptInstruction = '';
  
  if (excludedSections.length > 0) {
    promptInstruction = `\n\n【重要】本次分析只需输出以下章节，其他章节请跳过不输出：\n需要输出：${includedSections.join('、')}\n跳过输出：${excludedSections.join('、')}`;
  }
  
  return { includedSections, excludedSections, promptInstruction };
}
