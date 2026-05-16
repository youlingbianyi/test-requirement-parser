/**
 * IndexedDB 存储模块 - 用于存储历史分析报告和训练记录
 */

const DB_NAME = 'TestCaseAnalyzerDB';
const DB_VERSION = 6; // 升级版本以支持缺陷诊断案例
const STORE_NAME = 'reports';
const TRAINING_STORE_NAME = 'trainingRecords';
const PROFILE_STORE_NAME = 'userProfile';
const WEAKNESS_STORE_NAME = 'weaknessRecords'; // 错题/弱项记录
const FAVORITE_STORE_NAME = 'favoriteRecords'; // 收藏记录
const DRAFT_STORE_NAME = 'trainingDrafts'; // 训练草稿
const BUG_CASE_STORE_NAME = 'bugCases'; // 缺陷诊断案例

export interface ReportRecord {
  id: string;
  projectName: string;
  testMode: string;
  modelId: string;
  modelName: string;
  documentNames: string[];
  imageNames: string[];
  documentUrls?: string[];
  imageUrls?: string[];
  reportContent: string;
  reviewReport?: string;
  qualityCheck?: string;
  createdAt: number;
  updatedAt: number;
}

// 训练记录接口
export interface TrainingRecord {
  id: string;
  sourceType: 'history' | 'upload' | 'system'; // 来源类型
  sourceReportId?: string; // 来自历史报告的ID
  projectName?: string;
  trainingType: 'requirement_analysis' | 'test_point' | 'test_case' | 'review' | 'bug_diagnosis';
  trainingTypeName: string;
  documentNames: string[];
  imageNames: string[];
  documentUrls?: string[];
  imageUrls?: string[];
  referenceContent: string; // 参考答案（AI生成的标准答案）
  userAnswer: string; // 用户作答
  aiEvaluation: string; // AI评估结果
  scores: TrainingScore[]; // 各维度得分
  totalScore: number; // 总分
  createdAt: number;
}

// 训练得分
export interface TrainingScore {
  dimension: string;
  dimensionName: string;
  score: number;
  maxScore: number;
  weight: number;
}

// 用户能力档案
export interface UserProfile {
  id: string;
  totalTrainings: number;
  totalScore: number;
  level: number;
  dimensions: {
    requirementAnalysis: number;
    testPointMining: number;
    testCaseWriting: number;
    nonFunctional: number;
    riskIdentification: number;
  };
  updatedAt: number;
}

// 错题/弱项记录
export interface WeaknessRecord {
  id: string;
  trainingRecordId: string; // 关联的训练记录ID
  trainingType: 'requirement_analysis' | 'test_point' | 'test_case' | 'review' | 'bug_diagnosis';
  dimension: string; // 弱项维度
  dimensionName: string;
  weaknessPoint: string; // 具体弱项描述
  userAnswer: string; // 用户当时的答案
  referenceAnswer: string; // 参考答案
  suggestion: string; // 改进建议
  score: number; // 该维度得分
  maxScore: number; // 该维度满分
  practiceCount: number; // 专项练习次数
  lastPracticeAt?: number; // 上次专项练习时间
  createdAt: number;
}

// 别名导出，方便使用
export type WeakPoint = WeaknessRecord;

// 收藏记录
export interface FavoriteRecord {
  id: string;
  trainingRecordId: string; // 关联的训练记录ID
  trainingType: 'requirement_analysis' | 'test_point' | 'test_case' | 'review';
  projectName?: string;
  userAnswer: string; // 用户答案
  referenceAnswer: string; // 参考答案
  score: number; // 总分
  dimensionScores?: TrainingScore[]; // 各维度得分
  note?: string; // 用户笔记
  tags?: string[]; // 标签
  createdAt: number;
}

// 训练草稿（用于自动保存和恢复）
export interface TrainingDraft {
  id: string;
  trainingType: 'requirement_analysis' | 'test_point' | 'test_case' | 'review' | 'bug_diagnosis';
  sourceType: 'history' | 'upload';
  sourceReportId?: string; // 来自历史报告的ID
  projectName?: string;
  documentNames: string[];
  imageNames: string[];
  documentUrls?: string[];
  imageUrls?: string[];
  stepAnswers: Record<string, string>; // 各步骤答案
  currentStep: number; // 当前步骤
  timerSeconds: number; // 计时器秒数
  referenceContent?: string; // 已生成的参考答案
  savedAt: number; // 保存时间
}

// 导出数据结构
export interface ExportData {
  version: number;
  exportedAt: number;
  exportInfo: {
    totalTrainings: number;
    totalScore: number;
    avgScore: number;
    level: number;
  };
  trainingRecords: TrainingRecord[];
  userProfile: UserProfile | null;
  weakPoints: WeaknessRecord[];
  favorites: FavoriteRecord[];
  historyReports: ReportRecord[];
  bugCases?: BugCase[]; // 缺陷诊断案例
}

// ==================== 缺陷诊断案例 ====================

// 问题类型
export type BugType = 
  | 'function_error'      // 功能异常
  | 'data_issue'          // 数据问题
  | 'performance'         // 性能问题
  | 'compatibility'       // 兼容问题
  | 'security'            // 安全问题
  | 'environment';        // 环境问题

// 难度等级
export type DifficultyLevel = 'junior' | 'intermediate' | 'senior';

// 缺陷诊断案例
export interface BugCase {
  id: string;
  title: string;                    // 案例标题
  bugType: BugType;                 // 问题类型
  difficulty: DifficultyLevel;      // 难度等级
  tags: string[];                   // 标签（如：登录、支付、并发）
  
  // 问题现象
  symptom: {
    description: string;            // 问题描述
    environment?: string;           // 环境信息
    reproduceSteps: string[];       // 复现步骤
    expectedResult: string;         // 预期结果
    actualResult: string;           // 实际结果
    errorInfo?: string;             // 错误信息/截图描述
  };
  
  // 用户需要回答的问题
  questions: {
    possibleCauses: string;         // 可能的原因
    investigateSteps: string;       // 排查思路
    neededInfo: string;             // 需要的工具/信息
  };
  
  // 参考答案
  reference: {
    causes: string[];               // 真实原因列表
    investigateProcess: string;     // 真实排查过程
    solution: string;               // 解决方案
    keyPoints: string[];            // 关键学习点
  };
  
  // 评分标准
  scoringCriteria: {
    causeCoverage: number;          // 原因覆盖率分数
    investigateLogic: number;       // 排查逻辑分数
    completeness: number;           // 完整性分数
  };
  
  // 元数据
  source: 'builtin' | 'imported' | 'custom';  // 来源
  projectName?: string;             // 来源项目名
  createdAt: number;
  updatedAt: number;
  practiceCount: number;            // 练习次数
  avgScore?: number;                // 平均得分
  
  // 用户标注
  userNotes?: string;               // 用户笔记/心得
  isFavorite?: boolean;             // 是否收藏
  
  // 管理员编辑
  isEdited?: boolean;               // 参考答案是否被编辑过
  editedBy?: string;                // 编辑者标识
  editedAt?: number;                // 编辑时间
}

// 缺陷诊断训练记录
export interface BugDiagnosisRecord {
  id: string;
  caseId: string;                   // 关联的案例ID
  caseTitle: string;
  bugType: BugType;
  difficulty: DifficultyLevel;
  
  // 用户作答
  userAnswers: {
    possibleCauses: string;
    investigateSteps: string;
    neededInfo: string;
  };
  
  // 评估结果
  evaluation: {
    causeCoverage: number;          // 原因覆盖率得分
    investigateLogic: number;       // 排查逻辑得分
    completeness: number;           // 完整性得分
    totalScore: number;             // 总分
    feedback: string;               // AI反馈
  };
  
  createdAt: number;
}

// 案例导入格式
export interface BugCaseImport {
  version: number;
  exportedAt: number;
  source: string;                   // 来源标识
  cases: BugCase[];
}

// 分步训练配置
export interface StepTrainingConfig {
  type: 'requirement_analysis' | 'test_point' | 'test_case' | 'review';
  steps: TrainingStep[];
}

export interface TrainingStep {
  id: string;
  title: string;
  description: string;
  placeholder: string;
  hint: string;
  weight: number; // 该步骤在总分中的权重
  scoringCriteria: ScoringCriterion[];
}

export interface ScoringCriterion {
  item: string;
  description: string;
  points: number;
}

// 训练类型对应的评分标准
export const SCORING_STANDARDS: Record<string, ScoringCriterion[]> = {
  requirement_analysis: [
    { item: '核心业务识别', description: '是否准确识别主要业务场景', points: 25 },
    { item: '功能范围覆盖', description: '是否列出所有主要功能模块', points: 25 },
    { item: '角色识别', description: '是否识别所有用户角色和权限', points: 20 },
    { item: '接口逻辑', description: '是否理解数据流转和接口调用', points: 15 },
    { item: '表达清晰度', description: '是否简洁、准确、无歧义', points: 15 },
  ],
  test_point: [
    { item: '功能测试点', description: '覆盖所有功能场景的测试点', points: 30 },
    { item: '边界值测试', description: '包含边界值和临界值测试', points: 20 },
    { item: '异常场景', description: '覆盖异常和错误处理场景', points: 20 },
    { item: '接口测试点', description: '接口参数、返回值、异常处理', points: 15 },
    { item: '优先级标注', description: '合理标注测试点优先级', points: 15 },
  ],
  test_case: [
    { item: '用例格式', description: 'ID、标题、前置条件、步骤、预期结果完整', points: 25 },
    { item: '步骤可执行', description: '测试步骤清晰、无歧义、可执行', points: 25 },
    { item: '预期结果明确', description: '预期结果可验证、可量化', points: 20 },
    { item: '优先级合理', description: 'P0-P3优先级标注合理', points: 15 },
    { item: '覆盖全面', description: '覆盖正常、异常、边界场景', points: 15 },
  ],
  review: [
    { item: '回答准确性', description: '回答内容准确、专业', points: 30 },
    { item: '逻辑清晰', description: '回答逻辑清晰、有条理', points: 25 },
    { item: '沟通表达', description: '表达清晰、易懂', points: 20 },
    { item: '应变能力', description: '能够应对追问和质疑', points: 15 },
    { item: '专业度', description: '展现测试专业素养', points: 10 },
  ],
};

// 分步训练配置
export const STEP_TRAINING_CONFIGS: Record<string, TrainingStep[]> = {
  requirement_analysis: [
    {
      id: 'step1',
      title: '核心业务',
      description: '这个系统/功能是做什么的？核心业务场景是什么？',
      placeholder: '例如：这是一个电商下单功能，核心业务场景是用户选择商品后提交订单并完成支付...',
      hint: '思考：系统主要解决什么问题？用户最常用的场景是什么？',
      weight: 25,
      scoringCriteria: [{ item: '核心业务识别', description: '准确描述核心业务场景', points: 25 }],
    },
    {
      id: 'step2',
      title: '用户角色',
      description: '涉及哪些用户角色？每个角色有什么权限？',
      placeholder: '例如：普通用户（浏览、下单）、管理员（审核、配置）、客服（退款处理）...',
      hint: '思考：谁会使用这个系统？不同角色的操作权限有什么区别？',
      weight: 20,
      scoringCriteria: [{ item: '角色识别', description: '识别所有用户角色和权限', points: 20 }],
    },
    {
      id: 'step3',
      title: '功能范围',
      description: '有哪些主要功能模块？每个模块做什么？',
      placeholder: '例如：\n1. 商品展示模块 - 展示商品列表和详情\n2. 购物车模块 - 添加/删除商品、计算价格...',
      hint: '思考：系统可以做什么？有哪些功能入口？',
      weight: 25,
      scoringCriteria: [{ item: '功能范围覆盖', description: '列出所有主要功能模块', points: 25 }],
    },
    {
      id: 'step4',
      title: '数据流转',
      description: '数据如何流转？涉及哪些接口调用？',
      placeholder: '例如：用户下单 → 创建订单记录 → 调用库存服务扣减库存 → 调用支付服务...',
      hint: '思考：数据从哪里来？到哪里去？中间经过哪些处理？',
      weight: 15,
      scoringCriteria: [{ item: '接口逻辑', description: '理解数据流转和接口调用', points: 15 }],
    },
    {
      id: 'step5',
      title: '补充信息',
      description: '还有其他重要信息需要记录吗？（业务规则、约束条件等）',
      placeholder: '例如：\n- 订单30分钟未支付自动取消\n- 同一用户每日下单上限100单...',
      hint: '思考：有什么特殊规则？有什么限制条件？',
      weight: 15,
      scoringCriteria: [{ item: '表达清晰度', description: '简洁、准确、无歧义', points: 15 }],
    },
  ],
  test_point: [
    {
      id: 'step1',
      title: '功能测试点',
      description: '列出所有功能场景的测试点（正常流程 + 主功能）',
      placeholder: '例如：\n- 正常下单流程\n- 修改购物车数量\n- 应用优惠券...',
      hint: '思考：用户能做什么操作？每个操作有什么结果？',
      weight: 30,
      scoringCriteria: [{ item: '功能测试点', description: '覆盖所有功能场景', points: 30 }],
    },
    {
      id: 'step2',
      title: '边界值测试',
      description: '列出边界值和临界值测试点',
      placeholder: '例如：\n- 购买数量：1、最大值、超出最大值\n- 价格：0.01、整数、多位小数...',
      hint: '思考：数值、字符、时间等字段的最大最小值是什么？',
      weight: 20,
      scoringCriteria: [{ item: '边界值测试', description: '边界值和临界值测试', points: 20 }],
    },
    {
      id: 'step3',
      title: '异常场景',
      description: '列出异常和错误处理场景',
      placeholder: '例如：\n- 库存不足时下单\n- 支付超时\n- 网络断开...',
      hint: '思考：什么情况下会出错？系统如何处理？',
      weight: 20,
      scoringCriteria: [{ item: '异常场景', description: '异常和错误处理场景', points: 20 }],
    },
    {
      id: 'step4',
      title: '接口测试点',
      description: '列出接口相关的测试点',
      placeholder: '例如：\n- 接口参数校验\n- 接口返回值验证\n- 接口异常处理...',
      hint: '思考：有哪些API？参数是什么？返回什么？',
      weight: 15,
      scoringCriteria: [{ item: '接口测试点', description: '接口测试相关', points: 15 }],
    },
    {
      id: 'step5',
      title: '优先级标注',
      description: '为测试点标注优先级（P0核心/P1重要/P2一般/P3低）',
      placeholder: '例如：\n- P0: 正常下单流程（核心功能）\n- P1: 优惠券使用（影响转化）...',
      hint: '思考：哪些测试点最重要？哪些必须优先执行？',
      weight: 15,
      scoringCriteria: [{ item: '优先级标注', description: '合理标注优先级', points: 15 }],
    },
  ],
  test_case: [
    {
      id: 'step1',
      title: '用例基本信息',
      description: '填写用例ID、标题和前置条件',
      placeholder: '用例ID: TC_001\n标题: 正常下单流程测试\n前置条件: 用户已登录、商品有库存、地址已填写',
      hint: '前置条件要完整，包括账号状态、数据准备等',
      weight: 25,
      scoringCriteria: [{ item: '用例格式', description: 'ID、标题、前置条件完整', points: 25 }],
    },
    {
      id: 'step2',
      title: '测试步骤',
      description: '编写详细的测试步骤（每步一个操作）',
      placeholder: '步骤1: 进入商品详情页\n步骤2: 点击"立即购买"\n步骤3: 选择收货地址\n步骤4: 点击"提交订单"...',
      hint: '每一步只写一个操作，不要合并多个操作',
      weight: 25,
      scoringCriteria: [{ item: '步骤可执行', description: '测试步骤清晰可执行', points: 25 }],
    },
    {
      id: 'step3',
      title: '预期结果',
      description: '编写明确可验证的预期结果',
      placeholder: '预期结果:\n1. 订单创建成功，订单号显示\n2. 库存扣减正确\n3. 跳转到支付页面\n4. 收到下单成功通知',
      hint: '预期结果要具体、可验证、能量化',
      weight: 20,
      scoringCriteria: [{ item: '预期结果明确', description: '预期结果可验证', points: 20 }],
    },
    {
      id: 'step4',
      title: '优先级和标签',
      description: '标注用例优先级和相关标签',
      placeholder: '优先级: P0（核心功能，必须测试）\n标签: 下单、支付、核心流程',
      hint: 'P0=核心功能，P1=重要功能，P2=一般功能，P3=低频场景',
      weight: 15,
      scoringCriteria: [{ item: '优先级合理', description: 'P0-P3优先级标注合理', points: 15 }],
    },
    {
      id: 'step5',
      title: '补充场景',
      description: '是否需要补充异常场景或边界场景？',
      placeholder: '补充场景建议：\n- 库存不足场景\n- 地址未填写场景\n- 支付超时场景...',
      hint: '一个核心用例可以派生出多个异常/边界用例',
      weight: 15,
      scoringCriteria: [{ item: '覆盖全面', description: '覆盖正常、异常、边界', points: 15 }],
    },
  ],
  review: [
    {
      id: 'step1',
      title: '理解问题',
      description: '复述评审人员的问题，确保理解正确',
      placeholder: '您的意思是...，我理解对吗？',
      hint: '先确认理解是否正确，避免答非所问',
      weight: 10,
      scoringCriteria: [{ item: '专业度', description: '展现测试专业素养', points: 10 }],
    },
    {
      id: 'step2',
      title: '回答问题',
      description: '清晰、有条理地回答问题',
      placeholder: '关于这个问题，我的回答是：\n1. ...\n2. ...\n3. ...',
      hint: '用第一、第二、第三的方式组织回答',
      weight: 30,
      scoringCriteria: [{ item: '回答准确性', description: '回答内容准确专业', points: 30 }],
    },
    {
      id: 'step3',
      title: '补充说明',
      description: '补充相关的考虑或建议',
      placeholder: '另外，考虑到...，我建议...',
      hint: '展示你的思考深度和专业性',
      weight: 25,
      scoringCriteria: [{ item: '逻辑清晰', description: '回答逻辑清晰有条理', points: 25 }],
    },
    {
      id: 'step4',
      title: '确认和记录',
      description: '确认评审人员是否还有疑问，记录需要跟进的事项',
      placeholder: '请问还有其他疑问吗？\n需要我后续补充：\n1. ...\n2. ...',
      hint: '展现主动性和责任心',
      weight: 20,
      scoringCriteria: [{ item: '沟通表达', description: '表达清晰易懂', points: 20 }],
    },
    {
      id: 'step5',
      title: '总结',
      description: '总结本次回答的要点',
      placeholder: '总结一下：\n1. 我确认了...\n2. 我会补充...\n3. 我建议...',
      hint: '简洁有力的总结，展现专业素养',
      weight: 15,
      scoringCriteria: [{ item: '应变能力', description: '应对追问和质疑', points: 15 }],
    },
  ],
};

let dbInstance: IDBDatabase | null = null;

/**
 * 初始化数据库
 */
export function initDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (dbInstance) {
      resolve(dbInstance);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      reject(new Error('无法打开数据库'));
    };

    request.onsuccess = () => {
      dbInstance = request.result;
      resolve(dbInstance);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      
      // 报告存储
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('projectName', 'projectName', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
        store.createIndex('testMode', 'testMode', { unique: false });
      }
      
      // 训练记录存储
      if (!db.objectStoreNames.contains(TRAINING_STORE_NAME)) {
        const trainingStore = db.createObjectStore(TRAINING_STORE_NAME, { keyPath: 'id' });
        trainingStore.createIndex('trainingType', 'trainingType', { unique: false });
        trainingStore.createIndex('createdAt', 'createdAt', { unique: false });
        trainingStore.createIndex('sourceType', 'sourceType', { unique: false });
        trainingStore.createIndex('projectName', 'projectName', { unique: false });
      }
      
      // 用户能力档案存储
      if (!db.objectStoreNames.contains(PROFILE_STORE_NAME)) {
        db.createObjectStore(PROFILE_STORE_NAME, { keyPath: 'id' });
      }
      
      // 错题本存储
      if (!db.objectStoreNames.contains(WEAKNESS_STORE_NAME)) {
        const weakStore = db.createObjectStore(WEAKNESS_STORE_NAME, { keyPath: 'id' });
        weakStore.createIndex('trainingType', 'trainingType', { unique: false });
        weakStore.createIndex('dimension', 'dimension', { unique: false });
        weakStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
      
      // 收藏存储
      if (!db.objectStoreNames.contains(FAVORITE_STORE_NAME)) {
        const favStore = db.createObjectStore(FAVORITE_STORE_NAME, { keyPath: 'id' });
        favStore.createIndex('trainingType', 'trainingType', { unique: false });
        favStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
      
      // 草稿存储
      if (!db.objectStoreNames.contains(DRAFT_STORE_NAME)) {
        const draftStore = db.createObjectStore(DRAFT_STORE_NAME, { keyPath: 'id' });
        draftStore.createIndex('trainingType', 'trainingType', { unique: false });
        draftStore.createIndex('savedAt', 'savedAt', { unique: false });
      }
      
      // 缺陷诊断案例存储
      if (!db.objectStoreNames.contains(BUG_CASE_STORE_NAME)) {
        const caseStore = db.createObjectStore(BUG_CASE_STORE_NAME, { keyPath: 'id' });
        caseStore.createIndex('bugType', 'bugType', { unique: false });
        caseStore.createIndex('difficulty', 'difficulty', { unique: false });
        caseStore.createIndex('source', 'source', { unique: false });
        caseStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
  });
}

/**
 * 保存报告
 */
export async function saveReport(report: Omit<ReportRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const db = await initDB();
  const id = `report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  const record: ReportRecord = {
    ...report,
    id,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.add(record);

    request.onsuccess = () => resolve(id);
    request.onerror = () => reject(new Error('保存报告失败'));
  });
}

/**
 * 更新报告
 */
export async function updateReport(id: string, updates: Partial<ReportRecord>): Promise<void> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const getRequest = store.get(id);

    getRequest.onsuccess = () => {
      const record = getRequest.result;
      if (!record) {
        reject(new Error('报告不存在'));
        return;
      }

      const updatedRecord = {
        ...record,
        ...updates,
        updatedAt: Date.now(),
      };

      const putRequest = store.put(updatedRecord);
      putRequest.onsuccess = () => resolve();
      putRequest.onerror = () => reject(new Error('更新报告失败'));
    };

    getRequest.onerror = () => reject(new Error('获取报告失败'));
  });
}

/**
 * 获取所有报告
 */
export async function getAllReports(): Promise<ReportRecord[]> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const index = store.index('createdAt');
    const request = index.openCursor(null, 'prev');
    
    const results: ReportRecord[] = [];
    
    request.onsuccess = (event) => {
      const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
      if (cursor) {
        results.push(cursor.value);
        cursor.continue();
      } else {
        resolve(results);
      }
    };
    
    request.onerror = () => reject(new Error('获取报告列表失败'));
  });
}

/**
 * 获取单个报告
 */
export async function getReport(id: string): Promise<ReportRecord | null> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(id);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(new Error('获取报告失败'));
  });
}

/**
 * 删除报告
 */
export async function deleteReport(id: string): Promise<void> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(new Error('删除报告失败'));
  });
}

/**
 * 清空所有报告
 */
export async function clearAllReports(): Promise<void> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.clear();

    request.onsuccess = () => resolve();
    request.onerror = () => reject(new Error('清空报告失败'));
  });
}

/**
 * 搜索报告
 */
export interface SearchParams {
  keyword?: string;
  projectName?: string;
  testMode?: string;
  startDate?: number;
  endDate?: number;
}

export async function searchReports(params: SearchParams): Promise<ReportRecord[]> {
  const allReports = await getAllReports();
  
  return allReports.filter(report => {
    // 关键词搜索（搜索项目名称和报告内容）
    if (params.keyword) {
      const keyword = params.keyword.toLowerCase();
      const matchProject = report.projectName.toLowerCase().includes(keyword);
      const matchContent = report.reportContent.toLowerCase().includes(keyword);
      if (!matchProject && !matchContent) return false;
    }
    
    // 项目名称筛选
    if (params.projectName && report.projectName !== params.projectName) {
      return false;
    }
    
    // 测试模式筛选
    if (params.testMode && report.testMode !== params.testMode) {
      return false;
    }
    
    // 日期范围筛选
    if (params.startDate && report.createdAt < params.startDate) {
      return false;
    }
    if (params.endDate && report.createdAt > params.endDate) {
      return false;
    }
    
    return true;
  });
}

/**
 * 获取所有项目名称列表
 */
export async function getAllProjectNames(): Promise<string[]> {
  const reports = await getAllReports();
  const projectNames = new Set(reports.map(r => r.projectName).filter(Boolean));
  return Array.from(projectNames).sort();
}

/**
 * 按项目分组获取报告
 */
export interface GroupedReports {
  projectName: string;
  reports: ReportRecord[];
  count: number;
  latestTime: number;
}

export async function getReportsGroupedByProject(): Promise<GroupedReports[]> {
  const reports = await getAllReports();
  const groups: Map<string, ReportRecord[]> = new Map();
  
  reports.forEach(report => {
    const name = report.projectName || '未命名项目';
    if (!groups.has(name)) {
      groups.set(name, []);
    }
    groups.get(name)!.push(report);
  });
  
  const result: GroupedReports[] = [];
  groups.forEach((projectReports, projectName) => {
    result.push({
      projectName,
      reports: projectReports,
      count: projectReports.length,
      latestTime: Math.max(...projectReports.map(r => r.createdAt)),
    });
  });
  
  // 按最新时间排序
  return result.sort((a, b) => b.latestTime - a.latestTime);
}

/**
 * 按项目名称分组获取报告
 */
export async function getReportsByProject(): Promise<Map<string, ReportRecord[]>> {
  const reports = await getAllReports();
  const grouped = new Map<string, ReportRecord[]>();
  
  reports.forEach(report => {
    const project = report.projectName || '未命名项目';
    if (!grouped.has(project)) {
      grouped.set(project, []);
    }
    grouped.get(project)!.push(report);
  });
  
  return grouped;
}

// ==================== 训练记录相关方法 ====================

/**
 * 保存训练记录
 */
export async function saveTrainingRecord(record: Omit<TrainingRecord, 'id' | 'createdAt'>): Promise<string> {
  const db = await initDB();
  const id = `training_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  const trainingRecord: TrainingRecord = {
    ...record,
    id,
    createdAt: Date.now(),
  };

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([TRAINING_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(TRAINING_STORE_NAME);
    const request = store.add(trainingRecord);

    request.onsuccess = () => resolve(id);
    request.onerror = () => reject(new Error('保存训练记录失败'));
  });
}

/**
 * 获取所有训练记录
 */
export async function getAllTrainingRecords(): Promise<TrainingRecord[]> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([TRAINING_STORE_NAME], 'readonly');
    const store = transaction.objectStore(TRAINING_STORE_NAME);
    const index = store.index('createdAt');
    const request = index.openCursor(null, 'prev');
    
    const results: TrainingRecord[] = [];
    
    request.onsuccess = (event) => {
      const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
      if (cursor) {
        results.push(cursor.value);
        cursor.continue();
      } else {
        resolve(results);
      }
    };
    
    request.onerror = () => reject(new Error('获取训练记录列表失败'));
  });
}

/**
 * 获取单个训练记录
 */
export async function getTrainingRecord(id: string): Promise<TrainingRecord | null> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([TRAINING_STORE_NAME], 'readonly');
    const store = transaction.objectStore(TRAINING_STORE_NAME);
    const request = store.get(id);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(new Error('获取训练记录失败'));
  });
}

/**
 * 删除训练记录
 */
export async function deleteTrainingRecord(id: string): Promise<void> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([TRAINING_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(TRAINING_STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(new Error('删除训练记录失败'));
  });
}

/**
 * 清空所有训练记录
 */
export async function clearAllTrainingRecords(): Promise<void> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([TRAINING_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(TRAINING_STORE_NAME);
    const request = store.clear();

    request.onsuccess = () => resolve();
    request.onerror = () => reject(new Error('清空训练记录失败'));
  });
}

/**
 * 按训练类型获取训练记录
 */
export async function getTrainingRecordsByType(trainingType: string): Promise<TrainingRecord[]> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([TRAINING_STORE_NAME], 'readonly');
    const store = transaction.objectStore(TRAINING_STORE_NAME);
    const index = store.index('trainingType');
    const request = index.getAll(trainingType);

    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(new Error('获取训练记录失败'));
  });
}

// ==================== 用户能力档案相关方法 ====================

const DEFAULT_PROFILE: Omit<UserProfile, 'id' | 'updatedAt'> = {
  totalTrainings: 0,
  totalScore: 0,
  level: 1,
  dimensions: {
    requirementAnalysis: 0,
    testPointMining: 0,
    testCaseWriting: 0,
    nonFunctional: 0,
    riskIdentification: 0,
  },
};

/**
 * 获取用户能力档案
 */
export async function getUserProfile(): Promise<UserProfile> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([PROFILE_STORE_NAME], 'readonly');
    const store = transaction.objectStore(PROFILE_STORE_NAME);
    const request = store.get('user_profile');

    request.onsuccess = () => {
      if (request.result) {
        resolve(request.result);
      } else {
        // 返回默认档案
        resolve({
          id: 'user_profile',
          ...DEFAULT_PROFILE,
          updatedAt: Date.now(),
        });
      }
    };
    request.onerror = () => reject(new Error('获取用户档案失败'));
  });
}

/**
 * 更新用户能力档案
 */
export async function updateUserProfile(updates: Partial<Omit<UserProfile, 'id' | 'updatedAt'>>): Promise<UserProfile> {
  const db = await initDB();
  const currentProfile = await getUserProfile();
  
  const newProfile: UserProfile = {
    ...currentProfile,
    ...updates,
    id: 'user_profile',
    updatedAt: Date.now(),
  };

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([PROFILE_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(PROFILE_STORE_NAME);
    const request = store.put(newProfile);

    request.onsuccess = () => resolve(newProfile);
    request.onerror = () => reject(new Error('更新用户档案失败'));
  });
}

/**
 * 根据训练结果更新用户能力
 */
export async function updateProfileFromTraining(
  trainingType: string,
  scores: TrainingScore[]
): Promise<UserProfile> {
  const profile = await getUserProfile();
  
  // 维度映射
  const dimensionMap: Record<string, keyof UserProfile['dimensions']> = {
    'requirement_analysis': 'requirementAnalysis',
    'test_point': 'testPointMining',
    'test_case': 'testCaseWriting',
    'non_functional': 'nonFunctional',
    'risk_identification': 'riskIdentification',
  };
  
  // 计算加权平均分更新对应维度
  scores.forEach(score => {
    const dimKey = dimensionMap[score.dimension];
    if (dimKey && profile.dimensions[dimKey] !== undefined) {
      // 使用移动平均更新能力值
      const currentWeight = profile.totalTrainings;
      const currentValue = profile.dimensions[dimKey];
      const newValue = (currentValue * currentWeight + score.score) / (currentWeight + 1);
      profile.dimensions[dimKey] = Math.round(newValue);
    }
  });
  
  // 更新统计
  profile.totalTrainings += 1;
  profile.totalScore += scores.reduce((sum, s) => sum + s.score, 0) / scores.length;
  
  // 计算等级
  const avgScore = Object.values(profile.dimensions).reduce((a, b) => a + b, 0) / 5;
  if (avgScore >= 90) profile.level = 5;
  else if (avgScore >= 75) profile.level = 4;
  else if (avgScore >= 60) profile.level = 3;
  else if (avgScore >= 40) profile.level = 2;
  else profile.level = 1;
  
  return updateUserProfile(profile);
}

/**
 * 获取训练统计数据
 */
export async function getTrainingStats(): Promise<{
  totalTrainings: number;
  avgScore: number;
  typeDistribution: Record<string, number>;
  recentTrend: { date: string; score: number }[];
}> {
  const records = await getAllTrainingRecords();
  
  if (records.length === 0) {
    return {
      totalTrainings: 0,
      avgScore: 0,
      typeDistribution: {},
      recentTrend: [],
    };
  }
  
  const totalScore = records.reduce((sum, r) => sum + r.totalScore, 0);
  const avgScore = Math.round(totalScore / records.length);
  
  const typeDistribution: Record<string, number> = {};
  records.forEach(r => {
    typeDistribution[r.trainingType] = (typeDistribution[r.trainingType] || 0) + 1;
  });
  
  // 最近7天的趋势
  const recentTrend: { date: string; score: number }[] = [];
  const dayGroups: Map<string, number[]> = new Map();
  
  records.forEach(r => {
    const date = new Date(r.createdAt).toISOString().split('T')[0];
    if (!dayGroups.has(date)) {
      dayGroups.set(date, []);
    }
    dayGroups.get(date)!.push(r.totalScore);
  });
  
  dayGroups.forEach((scores, date) => {
    recentTrend.push({
      date,
      score: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
    });
  });
  
  recentTrend.sort((a, b) => a.date.localeCompare(b.date));
  
  return {
    totalTrainings: records.length,
    avgScore,
    typeDistribution,
    recentTrend: recentTrend.slice(-7),
  };
}

// ==================== 错题本和弱项相关方法 ====================

/**
 * 保存弱项记录
 */
export async function saveWeakPoint(weakPoint: Omit<WeaknessRecord, 'id' | 'createdAt'>): Promise<string> {
  const db = await initDB();
  const id = `weak_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  const record: WeaknessRecord = {
    ...weakPoint,
    id,
    createdAt: Date.now(),
  };

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([WEAKNESS_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(WEAKNESS_STORE_NAME);
    const request = store.add(record);

    request.onsuccess = () => resolve(id);
    request.onerror = () => reject(new Error('保存弱项记录失败'));
  });
}

/**
 * 获取所有弱项记录
 */
export async function getAllWeakPoints(): Promise<WeaknessRecord[]> {
  const db = await initDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([WEAKNESS_STORE_NAME], 'readonly');
    const store = transaction.objectStore(WEAKNESS_STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      const results = request.result || [];
      // 按时间倒序排列
      results.sort((a, b) => b.createdAt - a.createdAt);
      resolve(results);
    };
    request.onerror = () => reject(new Error('获取弱项记录失败'));
  });
}

/**
 * 获取各维度的平均得分率
 */
export async function getDimensionScoreRates(): Promise<Record<string, number>> {
  const records = await getAllTrainingRecords();
  
  if (records.length === 0) {
    return {
      requirementAnalysis: 0,
      testPointMining: 0,
      testCaseWriting: 0,
      nonFunctional: 0,
      riskIdentification: 0,
    };
  }
  
  const dimensionScores: Record<string, number[]> = {
    requirementAnalysis: [],
    testPointMining: [],
    testCaseWriting: [],
    nonFunctional: [],
    riskIdentification: [],
  };
  
  // 维度映射
  const dimensionMap: Record<string, keyof typeof dimensionScores> = {
    'requirement_analysis': 'requirementAnalysis',
    'test_point': 'testPointMining',
    'test_case': 'testCaseWriting',
    'non_functional': 'nonFunctional',
    'risk_identification': 'riskIdentification',
  };
  
  records.forEach(record => {
    record.scores.forEach(score => {
      const dimKey = dimensionMap[score.dimension];
      if (dimKey) {
        dimensionScores[dimKey].push(score.score);
      }
    });
  });
  
  const result: Record<string, number> = {};
  Object.entries(dimensionScores).forEach(([dim, scores]) => {
    if (scores.length > 0) {
      result[dim] = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    } else {
      result[dim] = 0;
    }
  });
  
  return result;
}

/**
 * 获取弱项维度（得分率低于60%的维度）
 */
export async function getWeakDimensions(): Promise<{ dimension: string; scoreRate: number }[]> {
  const scoreRates = await getDimensionScoreRates();
  
  const weakDimensions: { dimension: string; scoreRate: number }[] = [];
  
  const dimensionNames: Record<string, string> = {
    requirementAnalysis: '需求分析',
    testPointMining: '测试点挖掘',
    testCaseWriting: '用例编写',
    nonFunctional: '非功能测试',
    riskIdentification: '风险识别',
  };
  
  Object.entries(scoreRates).forEach(([dim, rate]) => {
    if (rate < 60) {
      weakDimensions.push({
        dimension: dimensionNames[dim] || dim,
        scoreRate: rate,
      });
    }
  });
  
  // 按得分率升序排列（最弱的在前）
  return weakDimensions.sort((a, b) => a.scoreRate - b.scoreRate);
}

/**
 * 删除弱项记录
 */
export async function deleteWeakPoint(id: string): Promise<void> {
  const db = await initDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([WEAKNESS_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(WEAKNESS_STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(new Error('删除弱项记录失败'));
  });
}

/**
 * 清空所有弱项记录
 */
export async function clearAllWeakPoints(): Promise<void> {
  const db = await initDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([WEAKNESS_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(WEAKNESS_STORE_NAME);
    const request = store.clear();

    request.onsuccess = () => resolve();
    request.onerror = () => reject(new Error('清空弱项记录失败'));
  });
}

/**
 * 获取成长曲线数据（按日期聚合）
 */
export async function getGrowthCurveData(): Promise<{ date: string; avgScore: number; count: number }[]> {
  const records = await getAllTrainingRecords();
  
  if (records.length === 0) return [];
  
  // 按日期分组
  const dateMap = new Map<string, { scores: number[]; count: number }>();
  
  records.forEach(record => {
    const date = new Date(record.createdAt).toISOString().split('T')[0];
    const avgScore = record.scores.reduce((sum, s) => sum + s.score, 0) / record.scores.length;
    
    if (!dateMap.has(date)) {
      dateMap.set(date, { scores: [], count: 0 });
    }
    const data = dateMap.get(date)!;
    data.scores.push(avgScore);
    data.count++;
  });
  
  // 转换为数组并计算每日平均分
  const result = Array.from(dateMap.entries()).map(([date, data]) => ({
    date,
    avgScore: Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length),
    count: data.count,
  }));
  
  // 按日期排序
  return result.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * 获取各维度的成长趋势
 */
export async function getDimensionGrowthTrend(): Promise<Record<string, { date: string; score: number }[]>> {
  const records = await getAllTrainingRecords();
  
  const dimensionMap: Record<string, string> = {
    'requirement_analysis': '需求分析',
    'test_point': '测试点挖掘',
    'test_case': '用例编写',
    'review': '评审应对',
    'non_functional': '非功能测试',
    'risk_identification': '风险识别',
  };
  
  const result: Record<string, { date: string; score: number }[]> = {};
  
  // 初始化所有维度
  Object.values(dimensionMap).forEach(name => {
    result[name] = [];
  });
  
  records.forEach(record => {
    const date = new Date(record.createdAt).toISOString().split('T')[0];
    
    record.scores.forEach(score => {
      const dimName = dimensionMap[score.dimension];
      if (dimName && result[dimName]) {
        result[dimName].push({ date, score: score.score });
      }
    });
  });
  
  // 按日期排序
  Object.keys(result).forEach(dim => {
    result[dim].sort((a, b) => a.date.localeCompare(b.date));
  });
  
  return result;
}

/**
 * 收藏答案
 */
export async function saveFavorite(favorite: Omit<FavoriteRecord, 'id' | 'createdAt'>): Promise<string> {
  const db = await initDB();
  const id = `fav_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  const record: FavoriteRecord = {
    ...favorite,
    id,
    createdAt: Date.now(),
  };

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([FAVORITE_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(FAVORITE_STORE_NAME);
    const request = store.add(record);

    request.onsuccess = () => resolve(id);
    request.onerror = () => reject(new Error('保存收藏失败'));
  });
}

/**
 * 获取所有收藏
 */
export async function getAllFavorites(): Promise<FavoriteRecord[]> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([FAVORITE_STORE_NAME], 'readonly');
    const store = transaction.objectStore(FAVORITE_STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      const favorites = request.result as FavoriteRecord[];
      resolve(favorites.sort((a, b) => b.createdAt - a.createdAt));
    };
    request.onerror = () => reject(new Error('获取收藏失败'));
  });
}

/**
 * 删除收藏
 */
export async function deleteFavorite(id: string): Promise<void> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([FAVORITE_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(FAVORITE_STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(new Error('删除收藏失败'));
  });
}

// ==================== 草稿存储 ====================

/**
 * 保存训练草稿
 */
export async function saveTrainingDraft(draft: Omit<TrainingDraft, 'id' | 'savedAt'>): Promise<string> {
  const db = await initDB();
  const id = `draft_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  const record: TrainingDraft = {
    ...draft,
    id,
    savedAt: Date.now(),
  };

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([DRAFT_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(DRAFT_STORE_NAME);
    
    // 先删除该训练类型的旧草稿
    const index = store.index('trainingType');
    const deleteRequest = index.openCursor(IDBKeyRange.only(draft.trainingType));
    
    deleteRequest.onsuccess = () => {
      const cursor = deleteRequest.result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      } else {
        // 删除完成后保存新草稿
        const addRequest = store.add(record);
        addRequest.onsuccess = () => resolve(id);
        addRequest.onerror = () => reject(new Error('保存草稿失败'));
      }
    };
    deleteRequest.onerror = () => reject(new Error('清理旧草稿失败'));
  });
}

/**
 * 获取最新的训练草稿
 */
export async function getLatestDraft(trainingType?: string): Promise<TrainingDraft | null> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([DRAFT_STORE_NAME], 'readonly');
    const store = transaction.objectStore(DRAFT_STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      let drafts = request.result as TrainingDraft[];
      
      if (trainingType) {
        drafts = drafts.filter(d => d.trainingType === trainingType);
      }
      
      // 按保存时间倒序，返回最新的
      drafts.sort((a, b) => b.savedAt - a.savedAt);
      resolve(drafts.length > 0 ? drafts[0] : null);
    };
    request.onerror = () => reject(new Error('获取草稿失败'));
  });
}

/**
 * 删除训练草稿
 */
export async function deleteDraft(id: string): Promise<void> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([DRAFT_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(DRAFT_STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(new Error('删除草稿失败'));
  });
}

/**
 * 清除所有草稿
 */
export async function clearAllDrafts(): Promise<void> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([DRAFT_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(DRAFT_STORE_NAME);
    const request = store.clear();

    request.onsuccess = () => resolve();
    request.onerror = () => reject(new Error('清除草稿失败'));
  });
}

// ==================== 数据导出/导入 ====================

/**
 * 导出所有训练数据
 */
export async function exportAllData(): Promise<ExportData> {
  const [trainingRecords, userProfile, weakPoints, favorites, historyReports] = await Promise.all([
    getAllTrainingRecords(),
    getUserProfile(),
    getAllWeakPoints(),
    getAllFavorites(),
    getAllReports(),
  ]);

  const totalScore = trainingRecords.reduce((sum, r) => sum + r.totalScore, 0);
  const avgScore = trainingRecords.length > 0 ? Math.round(totalScore / trainingRecords.length) : 0;

  return {
    version: 1,
    exportedAt: Date.now(),
    exportInfo: {
      totalTrainings: trainingRecords.length,
      totalScore,
      avgScore,
      level: userProfile?.level || 1,
    },
    trainingRecords,
    userProfile,
    weakPoints,
    favorites,
    historyReports,
  };
}

/**
 * 生成导出文件名
 */
export function generateExportFileName(data: ExportData): string {
  const date = new Date(data.exportedAt);
  const dateStr = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const timeStr = `${String(date.getHours()).padStart(2, '0')}${String(date.getMinutes()).padStart(2, '0')}`;
  
  return `训练数据_${dateStr}_${timeStr}_Lv${data.exportInfo.level}_${data.exportInfo.totalTrainings}次_${data.exportInfo.avgScore}分.json`;
}

/**
 * 导入数据
 */
export async function importData(
  data: ExportData, 
  mode: 'merge' | 'overwrite' = 'merge'
): Promise<{ success: boolean; imported: { trainings: number; reports: number; weakPoints: number; favorites: number } }> {
  const db = await initDB();
  
  // 验证数据格式
  if (!data.version || !data.trainingRecords) {
    throw new Error('无效的备份文件格式');
  }

  // 如果是覆盖模式，先清除所有数据
  if (mode === 'overwrite') {
    await Promise.all([
      clearStore(TRAINING_STORE_NAME),
      clearStore(PROFILE_STORE_NAME),
      clearStore(WEAKNESS_STORE_NAME),
      clearStore(FAVORITE_STORE_NAME),
      clearStore(STORE_NAME),
    ]);
  }

  // 导入训练记录
  let importedTrainings = 0;
  for (const record of data.trainingRecords) {
    try {
      await saveTrainingRecord(record);
      importedTrainings++;
    } catch (e) {
      // 跳过重复或无效记录
      console.warn('导入训练记录失败:', record.id, e);
    }
  }

  // 导入用户档案
  if (data.userProfile) {
    await saveUserProfile(data.userProfile);
  }

  // 导入弱项记录
  let importedWeakPoints = 0;
  for (const wp of data.weakPoints || []) {
    try {
      await saveWeakPoint(wp);
      importedWeakPoints++;
    } catch (e) {
      console.warn('导入弱项记录失败:', wp.id, e);
    }
  }

  // 导入收藏
  let importedFavorites = 0;
  for (const fav of data.favorites || []) {
    try {
      await saveFavorite(fav);
      importedFavorites++;
    } catch (e) {
      console.warn('导入收藏失败:', fav.id, e);
    }
  }

  // 导入历史报告
  let importedReports = 0;
  for (const report of data.historyReports || []) {
    try {
      const { id, createdAt, updatedAt, ...reportData } = report;
      await saveReport(reportData);
      importedReports++;
    } catch (e) {
      console.warn('导入报告失败:', report.id, e);
    }
  }

  return {
    success: true,
    imported: {
      trainings: importedTrainings,
      reports: importedReports,
      weakPoints: importedWeakPoints,
      favorites: importedFavorites,
    },
  };
}

/**
 * 清空指定存储
 */
async function clearStore(storeName: string): Promise<void> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.clear();

    request.onsuccess = () => resolve();
    request.onerror = () => reject(new Error(`清空${storeName}失败`));
  });
}

/**
 * 保存用户档案（导入用）
 */
async function saveUserProfile(profile: UserProfile): Promise<void> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([PROFILE_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(PROFILE_STORE_NAME);
    const request = store.put(profile);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(new Error('保存用户档案失败'));
  });
}

// ==================== 缺陷诊断案例管理 ====================

/**
 * 保存缺陷诊断案例
 */
export async function saveBugCase(caseData: Omit<BugCase, 'id' | 'createdAt' | 'updatedAt' | 'practiceCount'>): Promise<string> {
  const db = await initDB();
  const id = `bugcase_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  const record: BugCase = {
    ...caseData,
    id,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    practiceCount: 0,
  };

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([BUG_CASE_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(BUG_CASE_STORE_NAME);
    const request = store.add(record);

    request.onsuccess = () => resolve(id);
    request.onerror = () => reject(new Error('保存案例失败'));
  });
}

/**
 * 获取所有缺陷诊断案例
 */
export async function getAllBugCases(): Promise<BugCase[]> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([BUG_CASE_STORE_NAME], 'readonly');
    const store = transaction.objectStore(BUG_CASE_STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      const cases = request.result as BugCase[];
      resolve(cases.sort((a, b) => b.createdAt - a.createdAt));
    };
    request.onerror = () => reject(new Error('获取案例失败'));
  });
}

/**
 * 根据ID获取案例
 */
export async function getBugCaseById(id: string): Promise<BugCase | null> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([BUG_CASE_STORE_NAME], 'readonly');
    const store = transaction.objectStore(BUG_CASE_STORE_NAME);
    const request = store.get(id);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(new Error('获取案例失败'));
  });
}

/**
 * 更新案例练习次数和平均分
 */
export async function updateBugCaseStats(id: string, score: number): Promise<void> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([BUG_CASE_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(BUG_CASE_STORE_NAME);
    const getRequest = store.get(id);

    getRequest.onsuccess = () => {
      const record = getRequest.result as BugCase;
      if (!record) {
        reject(new Error('案例不存在'));
        return;
      }

      const newCount = record.practiceCount + 1;
      const newAvg = record.avgScore 
        ? Math.round((record.avgScore * record.practiceCount + score) / newCount)
        : score;

      const updated = {
        ...record,
        practiceCount: newCount,
        avgScore: newAvg,
        updatedAt: Date.now(),
      };

      const putRequest = store.put(updated);
      putRequest.onsuccess = () => resolve();
      putRequest.onerror = () => reject(new Error('更新案例失败'));
    };
    getRequest.onerror = () => reject(new Error('获取案例失败'));
  });
}

/**
 * 删除案例
 */
export async function deleteBugCase(id: string): Promise<void> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([BUG_CASE_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(BUG_CASE_STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(new Error('删除案例失败'));
  });
}

/**
 * 更新用户笔记
 */
export async function updateBugCaseNotes(id: string, notes: string): Promise<void> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([BUG_CASE_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(BUG_CASE_STORE_NAME);
    const getRequest = store.get(id);

    getRequest.onsuccess = () => {
      const record = getRequest.result;
      if (!record) {
        reject(new Error('案例不存在'));
        return;
      }

      const updated = {
        ...record,
        userNotes: notes,
        updatedAt: Date.now(),
      };

      const putRequest = store.put(updated);
      putRequest.onsuccess = () => resolve();
      putRequest.onerror = () => reject(new Error('更新笔记失败'));
    };
    getRequest.onerror = () => reject(new Error('获取案例失败'));
  });
}

/**
 * 切换案例收藏状态
 */
export async function toggleBugCaseFavorite(id: string): Promise<boolean> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([BUG_CASE_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(BUG_CASE_STORE_NAME);
    const getRequest = store.get(id);

    getRequest.onsuccess = () => {
      const record = getRequest.result;
      if (!record) {
        reject(new Error('案例不存在'));
        return;
      }

      const newFavoriteState = !record.isFavorite;
      const updated = {
        ...record,
        isFavorite: newFavoriteState,
        updatedAt: Date.now(),
      };

      const putRequest = store.put(updated);
      putRequest.onsuccess = () => resolve(newFavoriteState);
      putRequest.onerror = () => reject(new Error('更新收藏状态失败'));
    };
    getRequest.onerror = () => reject(new Error('获取案例失败'));
  });
}

/**
 * 更新参考答案（管理员功能）
 */
export async function updateBugCaseAnswer(
  id: string, 
  answer: {
    possibleCauses?: string[];
    investigateSteps?: string[];
    rootCause?: string;
    solution?: string;
  },
  editor?: string
): Promise<void> {
  const db = await initDB();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([BUG_CASE_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(BUG_CASE_STORE_NAME);
    const getRequest = store.get(id);

    getRequest.onsuccess = () => {
      const record = getRequest.result;
      if (!record) {
        reject(new Error('案例不存在'));
        return;
      }

      const updated = {
        ...record,
        referenceAnswer: {
          ...record.referenceAnswer,
          ...answer,
        },
        isEdited: true,
        editedBy: editor || 'admin',
        editedAt: Date.now(),
        updatedAt: Date.now(),
      };

      const putRequest = store.put(updated);
      putRequest.onsuccess = () => resolve();
      putRequest.onerror = () => reject(new Error('更新参考答案失败'));
    };
    getRequest.onerror = () => reject(new Error('获取案例失败'));
  });
}

/**
 * 批量导入案例
 */
export async function importBugCases(importData: BugCaseImport): Promise<{ success: boolean; imported: number }> {
  const db = await initDB();
  
  // 验证数据格式
  if (!importData.version || !importData.cases || !Array.isArray(importData.cases)) {
    throw new Error('无效的案例文件格式');
  }

  let imported = 0;
  for (const caseItem of importData.cases) {
    try {
      const id = `bugcase_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const record: BugCase = {
        ...caseItem,
        id,
        source: 'imported',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        practiceCount: 0,
      };

      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction([BUG_CASE_STORE_NAME], 'readwrite');
        const store = transaction.objectStore(BUG_CASE_STORE_NAME);
        const request = store.add(record);

        request.onsuccess = () => resolve();
        request.onerror = () => reject(new Error('导入案例失败'));
      });
      
      imported++;
    } catch (e) {
      console.warn('导入案例失败:', caseItem.title, e);
    }
  }

  return { success: true, imported };
}

/**
 * 导出案例
 */
export async function exportBugCases(caseIds?: string[]): Promise<BugCaseImport> {
  const allCases = await getAllBugCases();
  const casesToExport = caseIds ? allCases.filter(c => caseIds.includes(c.id)) : allCases;

  return {
    version: 1,
    exportedAt: Date.now(),
    source: '测试需求解析引擎',
    cases: casesToExport.map(({ ...rest }) => ({
      ...rest,
      source: 'imported' as const,
    })),
  };
}

/**
 * 生成案例导出文件名
 */
export function generateCaseExportFileName(cases: BugCase[]): string {
  const date = new Date();
  const dateStr = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const timeStr = `${String(date.getHours()).padStart(2, '0')}${String(date.getMinutes()).padStart(2, '0')}`;
  
  return `缺陷诊断案例_${dateStr}_${timeStr}_${cases.length}个.json`;
}
