'use client';

import { useState, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { 
  FileText, 
  Image as ImageIcon, 
  Upload, 
  X, 
  FileCheck, 
  Loader2,
  Download,
  Copy,
  CheckCircle,
  AlertCircle,
  FileArchive,
  Zap,
  DollarSign,
  Brain,
  Star,
  FileSpreadsheet,
  FileImage,
  FileDown,
  History,
  Trash2,
  Eye,
  RotateCcw,
  Search,
  CheckSquare,
  Square,
  MinusSquare,
  ClipboardCheck,
  Gavel,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  FolderOpen,
  Filter,
  Package,
  BookOpen,
  Sparkles
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { AVAILABLE_MODELS, getModelConfig, getCostLevelText, getSpeedLevelText } from '@/lib/models';
import { exportToExcel, exportToXMind, exportToPDF, copyToClipboard, type ExportReport } from '@/lib/export-utils';
import { 
  OUTPUT_OPTIONS, 
  type OutputOption,
  getDefaultSelectedOutputs, 
  getAdvancedOutputs,
  getReviewOutputs,
  getCoreOutputs,
  getOutputsByCategory,
  isAllAdvancedSelected,
  isAllReviewSelected,
  selectAllAdvanced,
  deselectAllAdvanced,
  selectAllReview,
  deselectAllReview
} from '@/lib/output-config';
import { GeneratedFiles, generateFilesFromReport } from '@/components/GeneratedFiles';
import { 
  initDB, 
  saveReport, 
  getAllReports, 
  getReport, 
  deleteReport, 
  clearAllReports,
  searchReports,
  getAllProjectNames,
  getReportsGroupedByProject,
  type ReportRecord,
  type GroupedReports
} from '@/lib/db';
import { BatchExportDialog } from '@/components/BatchExportDialog';

interface UploadedFile {
  file: File;
  preview?: string;
  type: 'document' | 'image';
  isArchive?: boolean;
}

interface ModelResult {
  modelId: string;
  modelName: string;
  content: string;
  status: 'pending' | 'streaming' | 'completed' | 'error';
  error?: string;
  qualityCheck?: string;
  caseReview?: string;
}

export default function Home() {
  // 文件上传状态
  const [documentFiles, setDocumentFiles] = useState<UploadedFile[]>([]);
  const [imageFiles, setImageFiles] = useState<UploadedFile[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  // 模型选择状态
  const [selectedModels, setSelectedModels] = useState<string[]>(['doubao-seed-2-0-pro-260215']);

  // 输出物选择状态
  const [selectedOutputs, setSelectedOutputs] = useState<string[]>(getDefaultSelectedOutputs());
  
  // 项目名称
  const [projectName, setProjectName] = useState('');

  // 分析结果状态
  const [modelResults, setModelResults] = useState<ModelResult[]>([]);
  const [activeTab, setActiveTab] = useState('');
  const [analyzing, setAnalyzing] = useState(false);

  // 历史记录状态
  const [showHistory, setShowHistory] = useState(false);
  const [historyRecords, setHistoryRecords] = useState<ReportRecord[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<ReportRecord | null>(null);

  // 质量检查和评审状态
  const [showQualityCheck, setShowQualityCheck] = useState(false);
  const [showCaseReview, setShowCaseReview] = useState(false);
  const [qualityChecking, setQualityChecking] = useState(false);
  const [caseReviewing, setCaseReviewing] = useState(false);

  // 智能识别状态
  const [smartMode, setSmartMode] = useState(true); // 默认开启智能模式
  const [analyzingDocuments, setAnalyzingDocuments] = useState(false);
  const [documentAnalysis, setDocumentAnalysis] = useState<{
    documentTypes: { type: string; confidence: number; indicators: string[] }[];
    recommendedMode: { mode: string; reason: string };
    detectedRules: { category: string; rule: string; testPoints: string[] }[];
    testFocus: { primaryAreas: string[]; suggestedTestCount: number; riskPoints: string[] };
    imageInsights?: { imageUrl: string; description: string; relatedText: string }[];
  } | null>(null);

  // 文件列表展开状态
  const [documentsExpanded, setDocumentsExpanded] = useState(true);
  const [imagesExpanded, setImagesExpanded] = useState(true);

  // 历史记录搜索和筛选状态
  const [historySearchKeyword, setHistorySearchKeyword] = useState('');
  const [historyFilterProject, setHistoryFilterProject] = useState('');
  const [historyFilterMode, setHistoryFilterMode] = useState('');
  const [projectNames, setProjectNames] = useState<string[]>([]);
  const [groupedHistory, setGroupedHistory] = useState<GroupedReports[]>([]);
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [groupByProject, setGroupByProject] = useState(true);

  // 需求变更状态
  const [showChangeInput, setShowChangeInput] = useState(false);
  const [changeDescription, setChangeDescription] = useState('');
  const [analyzingChange, setAnalyzingChange] = useState(false);
  const [changeReport, setChangeReport] = useState<string | null>(null);

  // 批量导出状态
  const [showBatchExport, setShowBatchExport] = useState(false);

  // 初始化数据库
  useEffect(() => {
    initDB().catch(console.error);
    loadHistory();
  }, []);

  // 加载历史记录
  const loadHistory = async () => {
    try {
      const records = await getAllReports();
      setHistoryRecords(records);
      
      // 加载项目名称列表
      const names = await getAllProjectNames();
      setProjectNames(names);
      
      // 加载分组数据
      const grouped = await getReportsGroupedByProject();
      setGroupedHistory(grouped);
    } catch (error) {
      console.error('加载历史记录失败:', error);
    }
  };

  // 搜索历史记录
  const handleHistorySearch = useCallback(async () => {
    try {
      const results = await searchReports({
        keyword: historySearchKeyword || undefined,
        projectName: historyFilterProject || undefined,
        testMode: historyFilterMode || undefined,
      });
      setHistoryRecords(results);
      
      // 更新分组数据
      const grouped = await getReportsGroupedByProject();
      setGroupedHistory(grouped);
    } catch (error) {
      console.error('搜索历史记录失败:', error);
    }
  }, [historySearchKeyword, historyFilterProject, historyFilterMode]);

  // 切换项目展开状态
  const toggleProjectExpand = useCallback((projectName: string) => {
    setExpandedProjects(prev => {
      const newSet = new Set(prev);
      if (newSet.has(projectName)) {
        newSet.delete(projectName);
      } else {
        newSet.add(projectName);
      }
      return newSet;
    });
  }, []);

  // 测试模式识别
  const getTestMode = useCallback(() => {
    const hasDocs = documentFiles.length > 0;
    const hasImages = imageFiles.length > 0;
    
    if (hasDocs && hasImages) return 'UI+接口混合测试';
    if (hasImages) return '纯UI功能测试';
    if (hasDocs) return '纯接口测试';
    return '通用默认模式';
  }, [documentFiles, imageFiles]);

  // 文件上传处理
  const handleDocumentUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newFiles = files.map(file => ({
      file,
      type: 'document' as const,
      isArchive: file.name.endsWith('.zip') || file.name.endsWith('.rar') || file.name.endsWith('.7z'),
    }));
    setDocumentFiles(prev => [...prev, ...newFiles]);
    e.target.value = '';
  }, []);

  const handleImageUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newFiles: UploadedFile[] = files.map(file => ({
      file,
      type: 'image' as const,
      preview: URL.createObjectURL(file),
      isArchive: file.name.endsWith('.zip') || file.name.endsWith('.rar') || file.name.endsWith('.7z'),
    }));
    setImageFiles(prev => [...prev, ...newFiles]);
    e.target.value = '';
  }, []);

  const removeDocument = useCallback((index: number) => {
    setDocumentFiles(prev => prev.filter((_, i) => i !== index));
  }, []);

  const removeImage = useCallback((index: number) => {
    setImageFiles(prev => {
      const newFiles = prev.filter((_, i) => i !== index);
      prev.forEach((f, i) => {
        if (i === index && f.preview) URL.revokeObjectURL(f.preview);
      });
      return newFiles;
    });
  }, []);

  const clearDocuments = useCallback(() => setDocumentFiles([]), []);
  const clearImages = useCallback(() => setImageFiles([]), []);

  // 模型选择处理
  const toggleModel = useCallback((modelId: string) => {
    setSelectedModels(prev => 
      prev.includes(modelId) 
        ? prev.filter(id => id !== modelId)
        : [...prev, modelId]
    );
  }, []);

  // 输出物选择处理
  const toggleOutput = useCallback((outputId: string) => {
    setSelectedOutputs(prev => {
      const option = OUTPUT_OPTIONS.find(o => o.id === outputId);
      if (option?.required) return prev; // 必选项不能取消
      
      return prev.includes(outputId)
        ? prev.filter(id => id !== outputId)
        : [...prev, outputId];
    });
  }, []);

  // 上传文件到存储
  const uploadFiles = async (): Promise<{ documentUrls: string[]; imageUrls: string[] }> => {
    setUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    // 使用后端期望的格式
    formData.append('documentCount', documentFiles.length.toString());
    formData.append('imageCount', imageFiles.length.toString());
    
    documentFiles.forEach((f, i) => formData.append(`document_${i}`, f.file));
    imageFiles.forEach((f, i) => formData.append(`image_${i}`, f.file));

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || '上传失败');
      }

      setUploadProgress(100);
      return {
        documentUrls: result.documentUrls || [],
        imageUrls: result.imageUrls || [],
      };
    } finally {
      setUploading(false);
    }
  };

  // 智能识别文档
  const analyzeDocuments = async () => {
    if (documentFiles.length === 0 && imageFiles.length === 0) {
      alert('请先上传文档或图片');
      return;
    }

    setAnalyzingDocuments(true);
    setDocumentAnalysis(null);

    try {
      // 上传文件
      const { documentUrls, imageUrls } = await uploadFiles();

      // 调用智能识别API
      const response = await fetch('/api/analyze-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentUrls,
          imageUrls,
          modelId: selectedModels[0],
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.details || data.error || '智能识别失败');
      }

      if (data.success && data.result) {
        setDocumentAnalysis(data.result);
      } else {
        throw new Error('识别结果格式异常');
      }
    } catch (error) {
      console.error('智能识别错误:', error);
      alert(`智能识别失败: ${error instanceof Error ? error.message : '请重试'}`);
    } finally {
      setAnalyzingDocuments(false);
    }
  };

  // 开始分析（合并识别和分析）
  const startAnalysis = async () => {
    if (selectedModels.length === 0) {
      alert('请至少选择一个模型');
      return;
    }

    // 如果开启智能模式且有文档，先进行识别
    if (smartMode && (documentFiles.length > 0 || imageFiles.length > 0) && !documentAnalysis) {
      setAnalyzingDocuments(true);
      try {
        const formData = new FormData();
        
        // 添加文档
        const documentFilesToUpload = documentFiles.filter(f => f.file);
        formData.append('documentCount', documentFilesToUpload.length.toString());
        documentFilesToUpload.forEach((f, i) => {
          if (f.file) formData.append(`document_${i}`, f.file);
        });
        
        // 添加图片
        const imageFilesToUpload = imageFiles.filter(f => f.file);
        formData.append('imageCount', imageFilesToUpload.length.toString());
        imageFilesToUpload.forEach((f, i) => {
          if (f.file) formData.append(`image_${i}`, f.file);
        });
        
        const response = await fetch('/api/analyze-document', {
          method: 'POST',
          body: formData,
        });
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || '智能识别失败');
        }
        
        // 解析流式响应
        const reader = response.body?.getReader();
        if (!reader) throw new Error('无法读取响应');
        
        let fullText = '';
        const decoder = new TextDecoder();
        
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          fullText += decoder.decode(value, { stream: true });
        }
        
        // 尝试解析JSON
        const jsonMatch = fullText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const analysis = JSON.parse(jsonMatch[0]);
          setDocumentAnalysis(analysis);
        }
      } catch (err) {
        console.error('智能识别失败:', err);
        // 识别失败不影响后续分析
      } finally {
        setAnalyzingDocuments(false);
      }
    }

    setAnalyzing(true);
    setModelResults(selectedModels.map(modelId => {
      const config = getModelConfig(modelId);
      return {
        modelId,
        modelName: config?.name || modelId,
        content: '',
        status: 'pending' as const,
      };
    }));

    try {
      // 上传文件
      const { documentUrls, imageUrls } = await uploadFiles();
      const testMode = getTestMode();

      // 并行调用多个模型
      const results = await Promise.all(
        selectedModels.map(async (modelId) => {
          const config = getModelConfig(modelId);
          const result: ModelResult = {
            modelId,
            modelName: config?.name || modelId,
            content: '',
            status: 'streaming',
          };

          try {
            const response = await fetch('/api/analyze', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                documentUrls,
                imageUrls,
                testMode: smartMode ? 'smart' : testMode,
                modelId,
                selectedOutputs,
                projectName,
                skipAnalysis: !smartMode, // 如果不是智能模式，跳过识别
                analysisResult: documentAnalysis, // 传入已有的识别结果
              }),
            });

            if (!response.ok) {
              throw new Error(`分析失败: ${response.status}`);
            }

            const reader = response.body?.getReader();
            if (!reader) throw new Error('无法读取响应');

            const decoder = new TextDecoder();
            let content = '';

            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              
              const chunk = decoder.decode(value, { stream: true });
              content += chunk;
              
              setModelResults(prev => 
                prev.map(r => r.modelId === modelId ? { ...r, content } : r)
              );
            }

            result.content = content;
            result.status = 'completed';

            // 保存到历史记录
            await saveReport({
              projectName: projectName || '未命名项目',
              testMode,
              modelId,
              modelName: result.modelName,
              documentNames: documentFiles.map(f => f.file.name),
              imageNames: imageFiles.map(f => f.file.name),
              reportContent: content,
            });
            loadHistory();

          } catch (error) {
            result.status = 'error';
            result.error = error instanceof Error ? error.message : '分析失败';
          }

          return result;
        })
      );

      setModelResults(results);
      if (results.length > 0) {
        setActiveTab(results[0].modelId);
      }

    } catch (error) {
      console.error('Analysis error:', error);
      alert('分析失败: ' + (error instanceof Error ? error.message : '未知错误'));
    } finally {
      setAnalyzing(false);
    }
  };

  // 质量检查
  const runQualityCheck = async () => {
    const currentResult = modelResults.find(r => r.modelId === activeTab);
    if (!currentResult?.content) return;

    setQualityChecking(true);
    setShowQualityCheck(true);

    try {
      const response = await fetch('/api/quality-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportContent: currentResult.content,
          modelId: activeTab,
        }),
      });

      const reader = response.body?.getReader();
      if (!reader) throw new Error('无法读取响应');

      const decoder = new TextDecoder();
      let content = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        content += chunk;
        
        setModelResults(prev =>
          prev.map(r => r.modelId === activeTab ? { ...r, qualityCheck: content } : r)
        );
      }

    } catch (error) {
      console.error('Quality check error:', error);
    } finally {
      setQualityChecking(false);
    }
  };

  // 用例评审
  const runCaseReview = async () => {
    const currentResult = modelResults.find(r => r.modelId === activeTab);
    if (!currentResult?.content) return;

    setCaseReviewing(true);
    setShowCaseReview(true);

    try {
      const response = await fetch('/api/case-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportContent: currentResult.content,
          modelId: activeTab,
          documentInfo: `项目: ${projectName || '未命名'}\n测试模式: ${getTestMode()}`,
        }),
      });

      const reader = response.body?.getReader();
      if (!reader) throw new Error('无法读取响应');

      const decoder = new TextDecoder();
      let content = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        content += chunk;
        
        setModelResults(prev =>
          prev.map(r => r.modelId === activeTab ? { ...r, caseReview: content } : r)
        );
      }

    } catch (error) {
      console.error('Case review error:', error);
    } finally {
      setCaseReviewing(false);
    }
  };

  // 需求变更分析
  const runChangeAnalysis = async () => {
    if (!changeDescription.trim()) return;
    
    const currentResult = modelResults.find(r => r.modelId === activeTab);
    if (!currentResult?.content) return;

    setAnalyzingChange(true);
    setChangeReport(null);

    try {
      const response = await fetch('/api/change-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentReport: currentResult.content,
          changeDescription: changeDescription.trim(),
          testMode: getTestMode(),
          modelId: activeTab,
        }),
      });

      const reader = response.body?.getReader();
      if (!reader) throw new Error('无法读取响应');

      const decoder = new TextDecoder();
      let content = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        content += chunk;
        
        setChangeReport(content);
      }

    } catch (error) {
      console.error('Change analysis error:', error);
    } finally {
      setAnalyzingChange(false);
    }
  };

  // 加载历史记录
  const loadHistoryRecord = async (record: ReportRecord) => {
    setSelectedRecord(record);
    setModelResults([{
      modelId: record.modelId,
      modelName: record.modelName,
      content: record.reportContent,
      status: 'completed',
      qualityCheck: record.qualityCheck,
      caseReview: record.reviewReport,
    }]);
    setActiveTab(record.modelId);
    setShowHistory(false);
  };

  // 删除历史记录
  const deleteHistoryRecord = async (id: string) => {
    if (confirm('确定删除此记录？')) {
      await deleteReport(id);
      loadHistory();
    }
  };

  // 导出功能
  const handleExportExcel = () => {
    const currentResult = modelResults.find(r => r.modelId === activeTab);
    if (currentResult?.content) {
      exportToExcel(currentResult.content, currentResult.modelName, getTestMode());
    }
  };

  const handleExportXMind = () => {
    const currentResult = modelResults.find(r => r.modelId === activeTab);
    if (currentResult?.content) {
      exportToXMind(currentResult.content, currentResult.modelName, getTestMode());
    }
  };

  const handleExportPDF = async () => {
    const currentResult = modelResults.find(r => r.modelId === activeTab);
    if (currentResult?.content) {
      await exportToPDF(currentResult.content, projectName || '测试报告');
    }
  };

  const handleExportMarkdown = () => {
    const currentResult = modelResults.find(r => r.modelId === activeTab);
    if (currentResult?.content) {
      const blob = new Blob([currentResult.content], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${projectName || '测试报告'}.md`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleCopy = async () => {
    const currentResult = modelResults.find(r => r.modelId === activeTab);
    if (currentResult?.content) {
      await copyToClipboard(currentResult.content);
    }
  };

  const outputCategories = getOutputsByCategory() as { core: OutputOption[]; advanced: OutputOption[]; review: OutputOption[] };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-8">
        {/* 标题栏 */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-800 dark:text-white">
              测试需求解析引擎
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2">
              上传文档/图片，AI自动生成测试用例
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/training">
              <Button variant="outline" className="gap-2">
                <BookOpen className="w-4 h-4" />
                训练模式
              </Button>
            </Link>
            <Button
              variant="outline"
              onClick={() => setShowHistory(!showHistory)}
              className="gap-2"
            >
              <History className="w-4 h-4" />
              历史记录
            </Button>
          </div>
        </div>

        {/* 历史记录面板 */}
        {showHistory && (
          <Card className="mb-6">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">历史记录</CardTitle>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={loadHistory}>
                  <RotateCcw className="w-4 h-4 mr-1" /> 刷新
                </Button>
                <Button 
                  variant="destructive" 
                  size="sm"
                  onClick={() => {
                    if (confirm('确定清空所有历史记录？')) {
                      clearAllReports();
                      loadHistory();
                    }
                  }}
                >
                  <Trash2 className="w-4 h-4 mr-1" /> 清空
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* 搜索和筛选 */}
              <div className="flex flex-wrap gap-2 mb-4">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    placeholder="搜索项目名称..."
                    value={historySearchKeyword}
                    onChange={(e) => setHistorySearchKeyword(e.target.value)}
                    className="pl-8"
                  />
                </div>
                <select
                  value={historyFilterProject}
                  onChange={(e) => setHistoryFilterProject(e.target.value)}
                  className="px-3 py-2 border rounded-md text-sm bg-background"
                >
                  <option value="">全部项目</option>
                  {projectNames.map(name => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
                <select
                  value={historyFilterMode}
                  onChange={(e) => setHistoryFilterMode(e.target.value)}
                  className="px-3 py-2 border rounded-md text-sm bg-background"
                >
                  <option value="">全部模式</option>
                  <option value="纯UI功能测试">纯UI功能测试</option>
                  <option value="纯接口测试">纯接口测试</option>
                  <option value="UI+接口混合测试">UI+接口混合测试</option>
                  <option value="通用默认模式">通用默认模式</option>
                </select>
                <Button variant="outline" size="sm" onClick={handleHistorySearch}>
                  <Filter className="w-4 h-4 mr-1" /> 筛选
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setGroupByProject(!groupByProject)}
                >
                  {groupByProject ? '按时间' : '按项目'}
                </Button>
              </div>

              {historyRecords.length === 0 ? (
                <p className="text-slate-500 text-center py-8">暂无历史记录</p>
              ) : groupByProject ? (
                /* 按项目分组显示 */
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {groupedHistory.map(group => (
                    <div key={group.projectName} className="border rounded-lg">
                      <div 
                        className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 cursor-pointer"
                        onClick={() => toggleProjectExpand(group.projectName)}
                      >
                        <div className="flex items-center gap-2">
                          <FolderOpen className="w-4 h-4 text-amber-500" />
                          <span className="font-medium">{group.projectName}</span>
                          <Badge variant="secondary">{group.count}</Badge>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-500">
                          <span>{new Date(group.latestTime).toLocaleDateString()}</span>
                          {expandedProjects.has(group.projectName) ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </div>
                      {expandedProjects.has(group.projectName) && (
                        <div className="p-2 space-y-1">
                          {group.reports.map(record => (
                            <div 
                              key={record.id}
                              className="flex items-center justify-between p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded"
                            >
                              <div className="flex-1 min-w-0">
                                <div className="text-sm text-slate-500 truncate">
                                  {record.modelName} · {record.testMode}
                                </div>
                                <div className="text-xs text-slate-400">
                                  {new Date(record.createdAt).toLocaleString()}
                                </div>
                              </div>
                              <div className="flex gap-1">
                                <Button size="sm" variant="ghost" onClick={() => loadHistoryRecord(record)}>
                                  <Eye className="w-4 h-4" />
                                </Button>
                                <Button size="sm" variant="ghost" className="text-red-500" onClick={() => deleteHistoryRecord(record.id)}>
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                /* 按时间列表显示 */
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {historyRecords.map(record => (
                    <div 
                      key={record.id}
                      className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{record.projectName}</div>
                        <div className="text-sm text-slate-500">
                          {record.modelName} · {record.testMode} · {new Date(record.createdAt).toLocaleString()}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => loadHistoryRecord(record)}>
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => deleteHistoryRecord(record.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 左侧：上传区域 + 配置 */}
          <div className="space-y-4">
            {/* 项目名称 */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">项目名称</CardTitle>
              </CardHeader>
              <CardContent>
                <Input
                  placeholder="输入项目名称（可选）"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                />
              </CardContent>
            </Card>

            {/* 文档上传区 */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-500" />
                    需求/接口文档
                    {documentFiles.length > 0 && (
                      <Badge variant="secondary" className="ml-1">{documentFiles.length}</Badge>
                    )}
                  </CardTitle>
                  <div className="flex gap-1">
                    {documentFiles.length > 0 && (
                      <>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => setDocumentsExpanded(!documentsExpanded)}
                        >
                          {documentsExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={clearDocuments}>
                          <X className="w-4 h-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
                <CardDescription>
                  支持 PDF、Word、TXT、Markdown、ZIP压缩包
                </CardDescription>
              </CardHeader>
              <CardContent>
                <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-lg cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  <Upload className="w-6 h-6 text-slate-400 mb-2" />
                  <span className="text-sm text-slate-500">点击或拖拽上传</span>
                  <input type="file" multiple accept=".pdf,.doc,.docx,.txt,.md,.zip,.rar,.7z" className="hidden" onChange={handleDocumentUpload} />
                </label>
                {documentFiles.length > 0 && documentsExpanded && (
                  <div className="mt-3 space-y-1 max-h-40 overflow-y-auto">
                    {documentFiles.map((file, index) => (
                      <div key={index} className="flex items-center justify-between text-sm p-2 bg-slate-50 dark:bg-slate-800 rounded">
                        <span className="flex items-center gap-1 truncate max-w-[180px]">
                          {file.isArchive ? <FileArchive className="w-4 h-4 text-amber-500 flex-shrink-0" /> : <FileCheck className="w-4 h-4 text-green-500 flex-shrink-0" />}
                          <span className="truncate" title={file.file.name}>{file.file.name}</span>
                        </span>
                        <Button variant="ghost" size="sm" onClick={() => removeDocument(index)}>
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 图片上传区 */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-purple-500" />
                    UI原型图
                    {imageFiles.length > 0 && (
                      <Badge variant="secondary" className="ml-1">{imageFiles.length}</Badge>
                    )}
                  </CardTitle>
                  <div className="flex gap-1">
                    {imageFiles.length > 0 && (
                      <>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => setImagesExpanded(!imagesExpanded)}
                        >
                          {imagesExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={clearImages}>
                          <X className="w-4 h-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
                <CardDescription>
                  支持 PNG、JPG、JPEG、GIF、WebP、ZIP压缩包
                </CardDescription>
              </CardHeader>
              <CardContent>
                <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-lg cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  <Upload className="w-6 h-6 text-slate-400 mb-2" />
                  <span className="text-sm text-slate-500">点击或拖拽上传</span>
                  <input type="file" multiple accept="image/*,.zip,.rar,.7z" className="hidden" onChange={handleImageUpload} />
                </label>
                {imageFiles.length > 0 && imagesExpanded && (
                  <div className="mt-3 grid grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                    {imageFiles.map((file, index) => (
                      <div key={index} className="relative group">
                        {file.preview ? (
                          <img src={file.preview} alt="" className="w-full h-16 object-cover rounded" />
                        ) : (
                          <div className="w-full h-16 bg-slate-100 dark:bg-slate-800 rounded flex items-center justify-center">
                            <FileArchive className="w-6 h-6 text-amber-500" />
                          </div>
                        )}
                        <Button
                          variant="destructive"
                          size="sm"
                          className="absolute -top-1 -right-1 w-5 h-5 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => removeImage(index)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 智能识别开关 */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  智能识别模式
                </CardTitle>
                <CardDescription>
                  自动识别文档类型，智能生成测试策略
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm">启用智能识别</span>
                  <Switch
                    checked={smartMode}
                    onCheckedChange={setSmartMode}
                  />
                </div>
              </CardContent>
            </Card>

            {/* 智能识别结果 */}
            {documentAnalysis && (
              <Card className="border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-900/10">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    识别结果
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* 文档类型 */}
                  <div>
                    <div className="text-xs text-slate-500 mb-1">文档类型</div>
                    <div className="flex flex-wrap gap-1">
                      {documentAnalysis.documentTypes.map((dt, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {dt.type === 'api' ? '接口文档' :
                           dt.type === 'requirement' ? '需求文档' :
                           dt.type === 'database' ? '数据库设计' :
                           dt.type === 'ui_spec' ? 'UI规范' :
                           dt.type === 'workflow' ? '流程文档' :
                           dt.type === 'mixed' ? '混合文档' : '未知类型'}
                          <span className="ml-1 text-green-600">({dt.confidence}%)</span>
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* 推荐测试模式 */}
                  <div>
                    <div className="text-xs text-slate-500 mb-1">推荐测试模式</div>
                    <Badge className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
                      {documentAnalysis.recommendedMode.mode === 'api_only' ? '纯接口测试' :
                       documentAnalysis.recommendedMode.mode === 'ui_only' ? '纯UI测试' :
                       documentAnalysis.recommendedMode.mode === 'mixed' ? '混合测试' : '通用测试'}
                    </Badge>
                    <p className="text-xs text-slate-500 mt-1">{documentAnalysis.recommendedMode.reason}</p>
                  </div>

                  {/* 检测到的测试规则 */}
                  {documentAnalysis.detectedRules.length > 0 && (
                    <div>
                      <div className="text-xs text-slate-500 mb-1">检测到 {documentAnalysis.detectedRules.length} 条测试规则</div>
                      <div className="space-y-1 max-h-32 overflow-y-auto">
                        {documentAnalysis.detectedRules.slice(0, 5).map((rule, i) => (
                          <div key={i} className="text-xs p-1.5 bg-white dark:bg-slate-800 rounded">
                            <span className="font-medium">{rule.category}</span>: {rule.rule}
                          </div>
                        ))}
                        {documentAnalysis.detectedRules.length > 5 && (
                          <div className="text-xs text-slate-400 text-center">
                            还有 {documentAnalysis.detectedRules.length - 5} 条规则...
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* 测试重点 */}
                  {documentAnalysis.testFocus && (
                    <div>
                      <div className="text-xs text-slate-500 mb-1">建议测试用例数</div>
                      <span className="text-lg font-bold text-indigo-600">{documentAnalysis.testFocus.suggestedTestCount}</span>
                      <span className="text-xs text-slate-500 ml-1">个</span>
                      {documentAnalysis.testFocus.riskPoints.length > 0 && (
                        <div className="mt-2">
                          <div className="text-xs text-red-500 mb-1">⚠️ 风险点</div>
                          <div className="text-xs text-slate-600 dark:text-slate-400">
                            {documentAnalysis.testFocus.riskPoints.slice(0, 3).join('、')}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* 输出物选择 */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-green-500" />
                  输出物选择
                </CardTitle>
                <CardDescription>
                  选择需要输出的内容，未选中的将不分析
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* 核心输出物 */}
                <div>
                  <div className="text-xs text-slate-500 mb-2">核心输出物（必选）</div>
                  <div className="space-y-1">
                    {outputCategories.core.map((option: OutputOption) => (
                      <div key={option.id} className="flex items-center gap-2 p-1.5 rounded hover:bg-slate-50 dark:hover:bg-slate-800">
                        <Checkbox checked={true} disabled />
                        <span className="text-sm">{option.icon} {option.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* 高级输出物 */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs text-slate-500">高级输出物（可选）</div>
                    <button
                      onClick={() => {
                        if (isAllAdvancedSelected(selectedOutputs)) {
                          setSelectedOutputs(prev => deselectAllAdvanced(prev));
                        } else {
                          setSelectedOutputs(prev => selectAllAdvanced(prev));
                        }
                      }}
                      className="text-xs text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                    >
                      {isAllAdvancedSelected(selectedOutputs) ? (
                        <>
                          <MinusSquare className="w-3 h-3" />
                          取消全选
                        </>
                      ) : (
                        <>
                          <CheckSquare className="w-3 h-3" />
                          全选
                        </>
                      )}
                    </button>
                  </div>
                  <div className="space-y-1">
                    {outputCategories.advanced.map((option: OutputOption) => (
                      <div 
                        key={option.id} 
                        className="flex items-center gap-2 p-1.5 rounded hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        onClick={() => toggleOutput(option.id)}
                      >
                        {selectedOutputs.includes(option.id) ? (
                          <CheckSquare className="w-4 h-4 text-green-500" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                        <span className="text-sm">{option.icon} {option.name}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 评审输出物 */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs text-slate-500">评审输出物（可选）</div>
                    <button
                      onClick={() => {
                        if (isAllReviewSelected(selectedOutputs)) {
                          setSelectedOutputs(prev => deselectAllReview(prev));
                        } else {
                          setSelectedOutputs(prev => selectAllReview(prev));
                        }
                      }}
                      className="text-xs text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                    >
                      {isAllReviewSelected(selectedOutputs) ? (
                        <>
                          <MinusSquare className="w-3 h-3" />
                          取消全选
                        </>
                      ) : (
                        <>
                          <CheckSquare className="w-3 h-3" />
                          全选
                        </>
                      )}
                    </button>
                  </div>
                  <div className="space-y-1">
                    {outputCategories.review.map((option: OutputOption) => (
                      <div 
                        key={option.id} 
                        className="flex items-center gap-2 p-1.5 rounded hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        onClick={() => toggleOutput(option.id)}
                      >
                        {selectedOutputs.includes(option.id) ? (
                          <CheckSquare className="w-4 h-4 text-green-500" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                        <span className="text-sm">{option.icon} {option.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 模型选择 */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Brain className="w-4 h-4 text-indigo-500" />
                  模型选择
                </CardTitle>
                <CardDescription>
                  可多选对比不同模型的分析结果
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {AVAILABLE_MODELS.map(model => {
                  const isSelected = selectedModels.includes(model.id);
                  return (
                    <div
                      key={model.id}
                      className={`p-3 rounded-lg border-2 cursor-pointer transition-all ${
                        isSelected 
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20' 
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                      }`}
                      onClick={() => toggleModel(model.id)}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-sm flex items-center gap-1">
                          {model.name}
                          {model.recommended && <Star className="w-3 h-3 text-amber-500 fill-amber-500" />}
                        </span>
                        <Checkbox checked={isSelected} />
                      </div>
                      <div className="text-xs text-slate-500 mb-2">{model.description}</div>
                      <div className="flex gap-3 text-xs">
                        <span className="flex items-center gap-1">
                          <FileText className="w-3 h-3" /> {model.contextLength}
                        </span>
                        <span className="flex items-center gap-1">
                          <DollarSign className="w-3 h-3" /> {getCostLevelText(model.costLevel)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Zap className="w-3 h-3" /> {getSpeedLevelText(model.speedLevel)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* 开始分析按钮 */}
            <Button
              className="w-full h-12 text-lg"
              onClick={startAnalysis}
              disabled={analyzing || uploading || analyzingDocuments || selectedModels.length === 0}
            >
              {analyzingDocuments ? (
                <>
                  <Search className="w-5 h-5 mr-2 animate-pulse" />
                  智能识别中...
                </>
              ) : analyzing ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  分析中...
                </>
              ) : uploading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  上传中... {uploadProgress}%
                </>
              ) : (
                <>
                  <FileCheck className="w-5 h-5 mr-2" />
                  {smartMode && (documentFiles.length > 0 || imageFiles.length > 0) ? '开始分析（含智能识别）' : '开始分析'}
                </>
              )}
            </Button>

            {/* 测试模式显示 */}
            <div className="flex items-center justify-center gap-2 text-sm text-slate-500">
              <Badge variant="outline">{getTestMode()}</Badge>
              <span>·</span>
              <span>{selectedModels.length} 个模型</span>
              <span>·</span>
              <span>{selectedOutputs.length} 项输出</span>
            </div>
          </div>

          {/* 右侧：结果展示 */}
          <div className="lg:col-span-2">
            <Card className="h-full min-h-[600px]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>分析结果</CardTitle>
                  {modelResults.length > 0 && modelResults.some(r => r.status === 'completed') && (
                    <div className="flex gap-2">
                      {/* 评审按钮 */}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={runQualityCheck}
                        disabled={qualityChecking}
                        className="gap-1"
                      >
                        {qualityChecking ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardCheck className="w-4 h-4" />}
                        质量检查
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={runCaseReview}
                        disabled={caseReviewing}
                        className="gap-1"
                      >
                        {caseReviewing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Gavel className="w-4 h-4" />}
                        用例评审
                      </Button>
                      {/* 需求变更按钮 */}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowChangeInput(!showChangeInput)}
                        className={`gap-1 ${showChangeInput ? 'border-amber-500 text-amber-600' : ''}`}
                      >
                        <Zap className="w-4 h-4" />
                        需求变更
                      </Button>
                      {/* 导出按钮 */}
                      <Button variant="outline" size="sm" onClick={handleCopy} className="gap-1">
                        <Copy className="w-4 h-4" /> 复制
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleExportExcel} className="gap-1 text-green-600">
                        <FileSpreadsheet className="w-4 h-4" /> Excel
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleExportXMind} className="gap-1 text-orange-600">
                        <FileImage className="w-4 h-4" /> XMind
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleExportPDF} className="gap-1 text-red-600">
                        <FileDown className="w-4 h-4" /> PDF
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleExportMarkdown} className="gap-1">
                        <Download className="w-4 h-4" /> MD
                      </Button>
                      {modelResults.filter(r => r.status === 'completed').length > 1 && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => setShowBatchExport(true)} 
                          className="gap-1 text-purple-600 border-purple-300 hover:bg-purple-50"
                        >
                          <Package className="w-4 h-4" /> 批量导出
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {modelResults.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-96 text-slate-400">
                    <FileText className="w-16 h-16 mb-4" />
                    <p>上传文档或图片后开始分析</p>
                  </div>
                ) : (
                  <Tabs value={activeTab} onValueChange={setActiveTab}>
                    <TabsList className="mb-4">
                      {modelResults.map(result => (
                        <TabsTrigger key={result.modelId} value={result.modelId} className="gap-2">
                          {result.modelName}
                          {result.status === 'streaming' && <Loader2 className="w-4 h-4 animate-spin" />}
                          {result.status === 'completed' && <CheckCircle className="w-4 h-4 text-green-500" />}
                          {result.status === 'error' && <AlertCircle className="w-4 h-4 text-red-500" />}
                        </TabsTrigger>
                      ))}
                    </TabsList>

                    {modelResults.map(result => (
                      <TabsContent key={result.modelId} value={result.modelId}>
                        {result.status === 'error' ? (
                          <div className="text-red-500 p-4">{result.error}</div>
                        ) : (
                          <div className="space-y-4">
                            {/* 主报告 */}
                            <div className="prose dark:prose-invert max-w-none">
                              <ReactMarkdown>{result.content || '等待生成...'}</ReactMarkdown>
                            </div>

                            {/* 质量检查报告 */}
                            {result.qualityCheck && (
                              <div className="mt-8 pt-8 border-t">
                                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                                  <ClipboardCheck className="w-5 h-5 text-blue-500" />
                                  质量检查报告
                                </h3>
                                <div className="prose dark:prose-invert max-w-none">
                                  <ReactMarkdown>{result.qualityCheck}</ReactMarkdown>
                                </div>
                              </div>
                            )}

                            {/* 用例评审报告 */}
                            {result.caseReview && (
                              <div className="mt-8 pt-8 border-t">
                                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                                  <Gavel className="w-5 h-5 text-purple-500" />
                                  用例评审报告
                                </h3>
                                <div className="prose dark:prose-invert max-w-none">
                                  <ReactMarkdown>{result.caseReview}</ReactMarkdown>
                                </div>
                              </div>
                            )}

                            {/* 需求变更分析区域 */}
                            {showChangeInput && (
                              <div className="mt-8 pt-8 border-t">
                                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                                  <Zap className="w-5 h-5 text-amber-500" />
                                  需求变更分析
                                </h3>
                                
                                {/* 变更描述输入 */}
                                <div className="mb-4">
                                  <label className="text-sm font-medium text-slate-600 dark:text-slate-400 mb-2 block">
                                    请描述需求变更内容
                                  </label>
                                  <textarea
                                    className="w-full h-32 p-3 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-amber-500 dark:bg-slate-800 dark:border-slate-600"
                                    placeholder="例如：&#10;1. 下单页面新增了优惠券功能&#10;2. 删除了积分抵扣功能&#10;3. 支付方式增加了数字人民币"
                                    value={changeDescription}
                                    onChange={(e) => setChangeDescription(e.target.value)}
                                  />
                                </div>
                                
                                {/* 分析按钮 */}
                                <div className="flex gap-2 mb-4">
                                  <Button
                                    onClick={runChangeAnalysis}
                                    disabled={analyzingChange || !changeDescription.trim()}
                                    className="gap-1 bg-amber-500 hover:bg-amber-600"
                                  >
                                    {analyzingChange ? (
                                      <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        分析中...
                                      </>
                                    ) : (
                                      <>
                                        <Zap className="w-4 h-4" />
                                        开始分析变更
                                      </>
                                    )}
                                  </Button>
                                  <Button
                                    variant="outline"
                                    onClick={() => {
                                      setShowChangeInput(false);
                                      setChangeDescription('');
                                      setChangeReport(null);
                                    }}
                                  >
                                    取消
                                  </Button>
                                </div>
                                
                                {/* 变更报告显示 */}
                                {changeReport && (
                                  <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-800">
                                    <div className="prose dark:prose-invert max-w-none">
                                      <ReactMarkdown>{changeReport}</ReactMarkdown>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </TabsContent>
                    ))}
                  </Tabs>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* 优先级图例 */}
        <div className="mt-8 p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
          <div className="text-sm font-medium mb-2">用例优先级图例</div>
          <div className="flex flex-wrap gap-4 text-sm">
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-red-500"></span>
              P0 核心功能/阻塞性问题
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-orange-500"></span>
              P1 重要功能/影响用户体验
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-yellow-500"></span>
              P2 一般功能/边界场景
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-gray-400"></span>
              P3 低频场景/优化建议
            </span>
          </div>
        </div>

        {/* 批量导出对话框 */}
        <BatchExportDialog
          open={showBatchExport}
          onOpenChange={setShowBatchExport}
          reports={modelResults
            .filter(r => r.status === 'completed' && r.content)
            .map(r => ({
              modelId: r.modelId,
              modelName: r.modelName,
              content: r.content,
            }))}
          projectName={projectName}
        />
      </div>
    </div>
  );
}
