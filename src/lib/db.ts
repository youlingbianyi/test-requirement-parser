/**
 * IndexedDB 存储模块 - 用于存储历史分析报告
 */

const DB_NAME = 'TestCaseAnalyzerDB';
const DB_VERSION = 1;
const STORE_NAME = 'reports';

export interface ReportRecord {
  id: string;
  projectName: string;
  testMode: string;
  modelId: string;
  modelName: string;
  documentNames: string[];
  imageNames: string[];
  reportContent: string;
  reviewReport?: string; // 用例评审报告
  qualityCheck?: string; // 质量检查报告内容
  createdAt: number;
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
      
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('projectName', 'projectName', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
        store.createIndex('testMode', 'testMode', { unique: false });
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
