/**
 * IndexedDB 存储模块 - 用于存储历史分析报告和训练记录
 */

const DB_NAME = 'TestCaseAnalyzerDB';
const DB_VERSION = 2; // 升级版本以支持训练记录
const STORE_NAME = 'reports';
const TRAINING_STORE_NAME = 'trainingRecords';
const PROFILE_STORE_NAME = 'userProfile';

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
  trainingType: 'requirement_analysis' | 'test_point' | 'test_case' | 'review';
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
