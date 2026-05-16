// 类型定义
export type TrainingTypeId = 'requirement_analysis' | 'test_point' | 'test_case' | 'review' | 'bug_diagnosis';

export interface ScoringCriterion {
  readonly dimension: string;
  readonly name: string;
  readonly maxScore: number;
  readonly weight: number;
  readonly description: string;
}

export interface StepGuide {
  readonly step: number;
  readonly title: string;
  readonly description: string;
  readonly placeholder: string;
  readonly hint: string;
  readonly tip?: string;
}

// 训练类型配置
export const TRAINING_TYPES = [
  {
    id: 'requirement_analysis',
    name: '需求分析训练',
    description: '提取核心业务、功能范围、接口逻辑',
    icon: 'FileText',
    color: 'text-blue-500',
  },
  {
    id: 'test_point',
    name: '测试点编写训练',
    description: '全面覆盖功能/接口/边界/异常场景',
    icon: 'ListChecks',
    color: 'text-green-500',
  },
  {
    id: 'test_case',
    name: '测试用例编写训练',
    description: '规范化用例格式、步骤可执行',
    icon: 'ClipboardCheck',
    color: 'text-purple-500',
  },
  {
    id: 'review',
    name: '评审模拟训练',
    description: '模拟多角色评审问答',
    icon: 'MessageSquare',
    color: 'text-orange-500',
  },
  {
    id: 'bug_diagnosis',
    name: '缺陷诊断训练',
    description: '分析问题现象、定位原因、设计排查思路',
    icon: 'Bug',
    color: 'text-red-500',
  },
] as const;

// 评分标准配置
export const SCORING_CRITERIA = {
  requirement_analysis: [
    { dimension: 'core_business', name: '核心业务识别', maxScore: 25, weight: 0.25, description: '是否准确识别主要业务场景' },
    { dimension: 'scope_coverage', name: '功能范围覆盖', maxScore: 25, weight: 0.25, description: '是否列出所有主要功能模块' },
    { dimension: 'role_identification', name: '角色识别', maxScore: 20, weight: 0.20, description: '是否识别所有用户角色和权限' },
    { dimension: 'interface_logic', name: '接口逻辑', maxScore: 15, weight: 0.15, description: '是否理解数据流转和接口调用' },
    { dimension: 'clarity', name: '表达清晰度', maxScore: 15, weight: 0.15, description: '是否简洁、准确、无歧义' },
  ],
  test_point: [
    { dimension: 'function_coverage', name: '功能覆盖', maxScore: 30, weight: 0.30, description: '功能测试点是否全面' },
    { dimension: 'boundary_coverage', name: '边界场景', maxScore: 25, weight: 0.25, description: '边界值测试是否充分' },
    { dimension: 'exception_coverage', name: '异常场景', maxScore: 25, weight: 0.25, description: '异常情况是否考虑周全' },
    { dimension: 'non_function', name: '非功能测试', maxScore: 20, weight: 0.20, description: '性能/安全/兼容性等' },
  ],
  test_case: [
    { dimension: 'format', name: '格式规范', maxScore: 20, weight: 0.20, description: '用例格式是否符合规范' },
    { dimension: 'precondition', name: '前置条件', maxScore: 15, weight: 0.15, description: '前置条件是否完整准确' },
    { dimension: 'steps', name: '测试步骤', maxScore: 25, weight: 0.25, description: '步骤是否清晰可执行' },
    { dimension: 'expected', name: '预期结果', maxScore: 25, weight: 0.25, description: '预期结果是否明确可验证' },
    { dimension: 'priority', name: '优先级', maxScore: 15, weight: 0.15, description: '优先级设置是否合理' },
  ],
  review: [
    { dimension: 'response_quality', name: '回答质量', maxScore: 30, weight: 0.30, description: '回答是否专业、准确' },
    { dimension: 'coverage', name: '覆盖度', maxScore: 25, weight: 0.25, description: '是否全面回答评审问题' },
    { dimension: 'communication', name: '沟通表达', maxScore: 25, weight: 0.25, description: '表达是否清晰有条理' },
    { dimension: 'professionalism', name: '专业度', maxScore: 20, weight: 0.20, description: '是否体现专业素养' },
  ],
  bug_diagnosis: [
    { dimension: 'cause_coverage', name: '原因覆盖', maxScore: 40, weight: 0.40, description: '是否识别到关键原因，覆盖多种可能性' },
    { dimension: 'investigate_logic', name: '排查思路', maxScore: 35, weight: 0.35, description: '排查方法是否合理，顺序是否高效' },
    { dimension: 'completeness', name: '完整性', maxScore: 25, weight: 0.25, description: '是否考虑工具选择、信息获取等方面' },
  ],
} as const;

// 分步训练引导问题
export const STEP_GUIDES = {
  requirement_analysis: [
    {
      step: 1,
      title: '核心业务是什么？',
      description: '请用1-2句话描述这个系统的主要业务目标',
      placeholder: '例如：这是一个电商下单系统，用户可以浏览商品、加入购物车并完成在线支付购买商品。',
      hint: '思考：用户来这个系统主要是做什么的？解决什么问题？',
    },
    {
      step: 2,
      title: '涉及哪些用户角色？',
      description: '请列出系统涉及的所有用户角色及其权限',
      placeholder: '例如：\n1. 普通用户：浏览商品、下单、查看订单\n2. 管理员：管理商品、处理订单、查看报表',
      hint: '思考：谁会使用这个系统？不同角色的权限有什么区别？',
    },
    {
      step: 3,
      title: '有哪些主要功能模块？',
      description: '请列出系统的主要功能模块',
      placeholder: '例如：\n1. 商品模块：商品列表、商品详情、搜索筛选\n2. 购物车模块：添加、删除、修改数量\n3. 订单模块：创建订单、订单列表、订单详情\n4. 支付模块：支付方式选择、支付处理',
      hint: '思考：系统有哪些大的功能板块？每个板块包含什么子功能？',
    },
    {
      step: 4,
      title: '数据如何流转？',
      description: '请描述核心数据的流转过程',
      placeholder: '例如：用户选择商品 → 加入购物车 → 提交订单 → 扣减库存 → 发起支付 → 支付成功 → 订单完成',
      hint: '思考：数据从哪里来？经过哪些处理？最终到哪里去？',
    },
  ],
  test_point: [
    {
      step: 1,
      title: '功能测试点',
      description: '请列出所有功能测试点',
      placeholder: '例如：\n- 正常下单流程\n- 修改购物车商品数量\n- 使用优惠券\n- 取消订单',
      hint: '思考：用户能做的所有操作有哪些？',
    },
    {
      step: 2,
      title: '边界值测试点',
      description: '请列出边界值相关测试点',
      placeholder: '例如：\n- 购买数量最小值（1）和最大值（库存上限）\n- 金额边界（0元、最大金额）\n- 搜索结果为空的情况',
      hint: '思考：数量的最大最小值？金额的边界？',
    },
    {
      step: 3,
      title: '异常场景测试点',
      description: '请列出异常场景测试点',
      placeholder: '例如：\n- 库存不足\n- 支付失败\n- 网络超时\n- 重复提交订单',
      hint: '思考：什么情况下会出错？用户可能进行什么错误操作？',
    },
    {
      step: 4,
      title: '非功能测试点',
      description: '请列出性能、安全等非功能测试点',
      placeholder: '例如：\n- 性能：并发下单压力测试\n- 安全：支付接口鉴权、敏感数据加密\n- 兼容性：多端浏览器兼容',
      hint: '思考：性能有什么要求？安全方面要注意什么？',
    },
  ],
  test_case: [
    {
      step: 1,
      title: '用例基本信息',
      description: '请填写用例ID、模块、标题',
      placeholder: '用例ID: TC_001\n模块: 订单模块\n标题: 正常下单流程',
      hint: '用例ID建议按模块编号，标题要简洁明了',
    },
    {
      step: 2,
      title: '前置条件',
      description: '请列出执行用例的前置条件',
      placeholder: '1. 用户已登录\n2. 商品有库存\n3. 收货地址已设置',
      hint: '思考：执行这个测试前需要满足什么条件？',
    },
    {
      step: 3,
      title: '测试步骤',
      description: '请列出详细的测试步骤',
      placeholder: '1. 打开商品详情页\n2. 点击"加入购物车"\n3. 进入购物车，点击"去结算"\n4. 选择收货地址\n5. 选择支付方式\n6. 点击"提交订单"\n7. 完成支付',
      hint: '步骤要足够详细，让别人也能按步骤执行',
    },
    {
      step: 4,
      title: '预期结果',
      description: '请描述预期的结果',
      placeholder: '1. 订单创建成功，跳转到支付页面\n2. 库存正确扣减\n3. 订单状态为"待支付"\n4. 用户收到订单创建通知',
      hint: '预期结果要可验证，避免模糊描述',
    },
  ],
  review: [
    {
      step: 1,
      title: '回答产品经理的问题',
      description: '产品经理提问：这个用例覆盖了退款场景吗？',
      placeholder: '请输入你的回答...',
      hint: '回答要专业、有条理，展现对业务的理解',
    },
    {
      step: 2,
      title: '回答开发工程师的问题',
      description: '开发工程师提问：这个异常情况技术上怎么模拟？',
      placeholder: '请输入你的回答...',
      hint: '可以从技术角度说明测试方法',
    },
    {
      step: 3,
      title: '回答测试组长的问题',
      description: '测试组长提问：为什么这个用例优先级是P1而不是P0？',
      placeholder: '请输入你的回答...',
      hint: '解释优先级判断的依据',
    },
    {
      step: 4,
      title: '回答其他问题',
      description: '还有其他需要补充或说明的吗？',
      placeholder: '请输入补充内容...',
      hint: '可以补充遗漏的测试点或风险提示',
    },
  ],
  bug_diagnosis: [
    {
      step: 1,
      title: '分析问题现象',
      description: '请仔细阅读问题描述，总结关键信息',
      placeholder: '问题类型：\n发生环境：\n复现条件：\n影响范围：',
      hint: '从问题描述中提取关键信息：什么问题？在哪里？什么情况下？',
    },
    {
      step: 2,
      title: '列举可能原因',
      description: '请列举可能导致这个问题的原因（至少3个）',
      placeholder: '1. ...\n2. ...\n3. ...\n4. ...',
      hint: '从多个角度分析：前端、后端、数据、环境、网络等',
      tip: '思考问题发生的层次：是代码bug、配置问题、还是环境问题？',
    },
    {
      step: 3,
      title: '设计排查思路',
      description: '请描述你的排查步骤和顺序',
      placeholder: '第一步：...\n第二步：...\n第三步：...',
      hint: '排查要有逻辑顺序：先简单后复杂，先常见后罕见',
      tip: '高效的排查顺序可以快速定位问题，避免浪费时间',
    },
    {
      step: 4,
      title: '需要的工具和信息',
      description: '你需要什么工具或信息来辅助定位？',
      placeholder: '工具：\n信息：\n日志：',
      hint: '考虑：日志工具、网络抓包、数据库查询、监控平台等',
    },
  ],
} as const;

// 能力维度名称映射
export const DIMENSION_NAMES = {
  requirementAnalysis: '需求分析',
  testPointMining: '测试点挖掘',
  testCaseWriting: '用例编写',
  nonFunctional: '非功能测试',
  riskIdentification: '风险识别',
  bugDiagnosis: '缺陷诊断',
} as const;

// 弱项阈值
export const WEAKNESS_THRESHOLD = 60; // 低于60分视为弱项

// 训练时间建议（分钟）
export const TIME_SUGGESTIONS = {
  requirement_analysis: { min: 10, max: 20, default: 15 },
  test_point: { min: 15, max: 30, default: 20 },
  test_case: { min: 10, max: 20, default: 15 },
  review: { min: 5, max: 15, default: 10 },
  bug_diagnosis: { min: 10, max: 25, default: 15 },
} as const;

// 思路提示（卡住时显示）
export const THINKING_TIPS = {
  requirement_analysis: [
    '从用户角度思考：谁会用这个系统？他们想做什么？',
    '从数据角度思考：数据从哪里来？怎么处理？存在哪里？',
    '从流程角度思考：一个完整的业务流程是怎样的？',
    '从角色角度思考：不同用户能看到什么？能做什么？',
  ],
  test_point: [
    '正向场景：用户正常操作会怎样？',
    '逆向场景：用户取消、返回、关闭会怎样？',
    '边界场景：最大值、最小值、临界值是什么？',
    '异常场景：网络断了、库存没了、支付失败了怎么办？',
    '安全场景：权限绕过、SQL注入、XSS攻击能否发生？',
  ],
  test_case: [
    '前置条件：执行测试前需要准备什么？',
    '步骤分解：每一步操作都要明确，不要有歧义',
    '预期结果：怎么判断测试通过还是失败？',
    '优先级判断：核心功能P0，重要功能P1，一般功能P2',
  ],
  review: [
    '回答结构：先给出结论，再说明理由',
    '展示专业性：引用具体数据、场景、风险',
    '承认不足：不确定的地方诚实说明，给出后续计划',
    '主动补充：可以补充评审者未问到的风险点',
  ],
  bug_diagnosis: [
    '现象分析：问题是什么？在哪里发生？什么情况下发生？',
    '环境排查：是否与环境有关？浏览器？操作系统？网络？',
    '日志分析：控制台有没有报错？网络请求是否正常？',
    '代码定位：最近有没有相关代码变更？',
    '复现验证：能否稳定复现？有什么规律？',
  ],
} as const;

// 获取指定类型的时间建议
export function getTimeSuggestion(type: TrainingTypeId) {
  return TIME_SUGGESTIONS[type] || { min: 10, max: 30, default: 15 };
}

// 获取指定类型的思路提示
export function getThinkingTips(type: TrainingTypeId) {
  return THINKING_TIPS[type] || [];
}

// 获取指定类型的分步引导
export function getStepsForType(type: TrainingTypeId) {
  return STEP_GUIDES[type] || [];
}

// 获取指定类型的评分标准
export function getCriteriaForType(type: TrainingTypeId) {
  return SCORING_CRITERIA[type] || [];
}

// 导出分步训练引导的别名
export const TRAINING_STEPS = STEP_GUIDES;
