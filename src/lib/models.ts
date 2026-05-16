// 可用模型配置
export interface ModelConfig {
  id: string;
  name: string;
  provider: string;
  contextWindow: string;
  contextLength: string; // 别名，兼容前端显示
  description: string; // 简短描述
  features: string[];
  strengths: string[];
  bestFor: string[];
  costLevel: 'low' | 'medium' | 'high';
  speedLevel: 'fast' | 'medium' | 'slow';
  recommended: boolean;
}

export const AVAILABLE_MODELS: ModelConfig[] = [
  {
    id: 'doubao-seed-2-0-pro-260215',
    name: 'Doubao Seed 2.0 Pro',
    provider: '字节跳动',
    contextWindow: '256K',
    contextLength: '256K',
    description: '旗舰全能模型，支持多模态，适合大型文档+UI分析',
    features: ['多模态', '长上下文', '结构化输出', '复杂推理'],
    strengths: [
      '旗舰级全能模型，综合能力最强',
      '支持图片理解，适合UI原型分析',
      '256K上下文，可处理大量文档',
      '结构化输出能力强，测试用例格式规范'
    ],
    bestFor: ['大型需求文档', 'UI原型图分析', '复杂业务逻辑', '完整测试报告'],
    costLevel: 'high',
    speedLevel: 'medium',
    recommended: true
  },
  {
    id: 'doubao-seed-2-0-lite-260215',
    name: 'Doubao Seed 2.0 Lite',
    provider: '字节跳动',
    contextWindow: '256K',
    contextLength: '256K',
    description: '性能与成本均衡，适合日常测试分析',
    features: ['多模态', '长上下文', '均衡性能'],
    strengths: [
      '性能与成本均衡',
      '支持图片理解',
      '响应速度较快',
      '适合日常测试分析'
    ],
    bestFor: ['中等规模文档', '日常测试分析', '快速迭代场景'],
    costLevel: 'medium',
    speedLevel: 'fast',
    recommended: false
  },
  {
    id: 'doubao-seed-2-0-mini-260215',
    name: 'Doubao Seed 2.0 Mini',
    provider: '字节跳动',
    contextWindow: '256K',
    contextLength: '256K',
    description: '响应最快，成本最低，适合简单文档',
    features: ['多模态', '快速响应'],
    strengths: [
      '响应速度最快',
      '成本最低',
      '适合简单文档分析'
    ],
    bestFor: ['小型文档', '快速预览', '成本敏感场景'],
    costLevel: 'low',
    speedLevel: 'fast',
    recommended: false
  },
  {
    id: 'deepseek-v3-2-251201',
    name: 'DeepSeek V3',
    provider: 'DeepSeek',
    contextWindow: '64K',
    contextLength: '64K',
    description: '推理能力强，适合技术/API文档分析',
    features: ['推理能力强', '代码生成'],
    strengths: [
      '推理能力强',
      '适合技术文档分析',
      '代码相关测试用例生成'
    ],
    bestFor: ['技术文档', 'API文档', '代码测试'],
    costLevel: 'low',
    speedLevel: 'fast',
    recommended: false
  },
  {
    id: 'kimi-k2-5-260127',
    name: 'Kimi K2.5',
    provider: '月之暗面',
    contextWindow: '256K',
    contextLength: '256K',
    description: 'Agent能力出色，适合复杂逻辑推理',
    features: ['Agent能力强', '代码能力强', '多模态'],
    strengths: [
      'Agent能力出色',
      '编程能力强',
      '支持多模态'
    ],
    bestFor: ['技术需求文档', '自动化测试分析', '复杂逻辑推理'],
    costLevel: 'high',
    speedLevel: 'medium',
    recommended: false
  },
  {
    id: 'glm-5-0-260211',
    name: 'GLM-5',
    provider: '智谱AI',
    contextWindow: '128K',
    contextLength: '128K',
    description: '长程任务优化，适合系统性分析',
    features: ['Agent工程', '长程任务'],
    strengths: [
      '面向Agent工程优化',
      '长程任务执行能力强',
      '稳定可靠'
    ],
    bestFor: ['复杂业务流程', '长篇需求文档', '系统性分析'],
    costLevel: 'medium',
    speedLevel: 'medium',
    recommended: false
  }
];

// 获取模型配置
export function getModelConfig(modelId: string): ModelConfig | undefined {
  return AVAILABLE_MODELS.find(m => m.id === modelId);
}

// 获取成本等级文本
export function getCostLevelText(level: 'low' | 'medium' | 'high'): string {
  const map = {
    low: '💰 低成本',
    medium: '💰💰 中等成本',
    high: '💰💰💰 较高成本'
  };
  return map[level];
}

// 获取速度等级文本
export function getSpeedLevelText(level: 'fast' | 'medium' | 'slow'): string {
  const map = {
    fast: '⚡ 快速',
    medium: '⏱️ 中等',
    slow: '🐢 较慢'
  };
  return map[level];
}
