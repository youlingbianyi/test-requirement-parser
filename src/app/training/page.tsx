'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import {
  BookOpen, FileText, Target, Trophy, Upload, History, ChevronRight, CheckCircle,
  PlayCircle, Clock, Trash2, Award, BarChart3, AlertCircle, ChevronDown, ChevronUp,
  Lightbulb, RefreshCw, Star, X, Zap, Timer, Pause, Play, TrendingUp, Heart, GitCompare,
  Sparkles, Download, Save, RotateCcw, FileDown, FileUp, Bug, Filter, Search, Tag, Edit
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from '@/components/ui/alert-dialog';
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger
} from '@/components/ui/accordion';
import {
  ReportRecord, TrainingRecord, UserProfile, TrainingScore, WeakPoint,
  getAllReports, getAllTrainingRecords, getUserProfile, saveTrainingRecord,
  deleteTrainingRecord, updateProfileFromTraining, getTrainingStats,
  getAllWeakPoints, saveWeakPoint, TrainingDraft, getLatestDraft, 
  saveTrainingDraft, deleteDraft, exportAllData, importData, 
  generateExportFileName, ExportData, BugCase, BugType, DifficultyLevel,
  saveBugCase, getAllBugCases, deleteBugCase, importBugCases, exportBugCases,
  generateCaseExportFileName, updateBugCaseStats, updateBugCaseNotes, 
  toggleBugCaseFavorite
} from '@/lib/db';
import {
  TRAINING_STEPS, SCORING_CRITERIA, TrainingTypeId, getStepsForType, getCriteriaForType, ScoringCriterion,
  TIME_SUGGESTIONS, THINKING_TIPS, getTimeSuggestion, getThinkingTips
} from '@/lib/training-config';
import { BUILTIN_BUG_CASES, BUG_TYPE_CONFIG, DIFFICULTY_CONFIG } from '@/lib/bug-cases';

// 训练类型配置
const TRAINING_TYPES: Array<{
  id: TrainingTypeId;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}> = [
  { id: 'requirement_analysis', name: '需求分析训练', description: '提取核心业务、功能范围、接口逻辑', icon: FileText, color: 'text-blue-500' },
  { id: 'test_point', name: '测试点编写训练', description: '覆盖功能、边界、异常、非功能测试点', icon: Target, color: 'text-green-500' },
  { id: 'test_case', name: '用例编写训练', description: '编写规范的测试用例', icon: BookOpen, color: 'text-purple-500' },
  { id: 'review', name: '评审应对训练', description: '模拟评审会议，练习回答问题', icon: Trophy, color: 'text-orange-500' },
  { id: 'bug_diagnosis', name: '缺陷诊断训练', description: '分析问题、定位原因、设计排查思路', icon: Bug, color: 'text-red-500' },
];

export default function TrainingPage() {
  // 状态
  const [activeTab, setActiveTab] = useState('start');
  const [historyReports, setHistoryReports] = useState<ReportRecord[]>([]);
  const [trainingRecords, setTrainingRecords] = useState<TrainingRecord[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [trainingStats, setTrainingStats] = useState<{
    totalTrainings: number;
    avgScore: number;
    typeDistribution: Record<string, number>;
    recentTrend: { date: string; score: number }[];
  } | null>(null);
  const [weakPoints, setWeakPoints] = useState<WeakPoint[]>([]);

  // 训练状态
  const [selectedSource, setSelectedSource] = useState<'history' | 'upload'>('history');
  const [selectedReport, setSelectedReport] = useState<ReportRecord | null>(null);
  const [selectedTrainingType, setSelectedTrainingType] = useState<TrainingTypeId | ''>('');
  const [userAnswer, setUserAnswer] = useState('');
  const [stepAnswers, setStepAnswers] = useState<Record<string, string>>({});
  const [referenceAnswer, setReferenceAnswer] = useState('');
  const [evaluation, setEvaluation] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [trainingPhase, setTrainingPhase] = useState<'select' | 'answer' | 'evaluate'>('select');
  const [currentStep, setCurrentStep] = useState(0);
  const [showCriteria, setShowCriteria] = useState(false);
  const [showTips, setShowTips] = useState(false);
  
  // P1: 计时器状态
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerLimit, setTimerLimit] = useState<number | null>(null); // 时间限制（分钟）
  const [showTimerWarning, setShowTimerWarning] = useState(false);
  
  // P1: 思路提示
  const [showThinkingTips, setShowThinkingTips] = useState(false);
  const [idleTime, setIdleTime] = useState(0); // 用户空闲时间（秒）
  
  // P2: 收藏功能
  const [favoriteRecords, setFavoriteRecords] = useState<TrainingRecord[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const [compareRecords, setCompareRecords] = useState<TrainingRecord[]>([]);
  const [viewingFavorite, setViewingFavorite] = useState<TrainingRecord | null>(null);

  // 草稿相关状态
  const [currentDraft, setCurrentDraft] = useState<TrainingDraft | null>(null);
  const [showDraftRecovery, setShowDraftRecovery] = useState(false);
  const [lastSaveTime, setLastSaveTime] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // 导出/导入状态
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [importing, setImporting] = useState(false);

  // 缺陷诊断训练状态
  const [bugCases, setBugCases] = useState<BugCase[]>([]);
  const [selectedBugCase, setSelectedBugCase] = useState<BugCase | null>(null);
  const [bugDiagnosisAnswers, setBugDiagnosisAnswers] = useState({
    possibleCauses: '',
    investigateSteps: '',
    neededInfo: '',
  });
  const [bugDiagnosisEvaluation, setBugDiagnosisEvaluation] = useState('');
  const [isBugDiagnosisEvaluating, setIsBugDiagnosisEvaluating] = useState(false);
  const [bugCaseFilter, setBugCaseFilter] = useState<{
    type: BugType | 'all';
    difficulty: DifficultyLevel | 'all';
  }>({ type: 'all', difficulty: 'all' });
  const [showBugCaseImport, setShowBugCaseImport] = useState(false);
  const [userNotes, setUserNotes] = useState('');
  const [showReferenceAnswer, setShowReferenceAnswer] = useState(false);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [editingAnswer, setEditingAnswer] = useState({
    possibleCauses: '',
    investigateSteps: '',
    rootCause: '',
    solution: '',
  });

  // 加载数据
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [reports, trainings, profile, stats, weak, cases] = await Promise.all([
        getAllReports(),
        getAllTrainingRecords(),
        getUserProfile(),
        getTrainingStats(),
        getAllWeakPoints(),
        getAllBugCases(),
      ]);
      setHistoryReports(reports);
      setTrainingRecords(trainings);
      setUserProfile(profile);
      setTrainingStats(stats);
      setWeakPoints(weak);
      
      // 如果没有案例，初始化内置案例
      if (cases.length === 0) {
        for (const caseData of BUILTIN_BUG_CASES) {
          await saveBugCase(caseData);
        }
        const newCases = await getAllBugCases();
        setBugCases(newCases);
      } else {
        setBugCases(cases);
      }
      
      // 检查是否有未完成的草稿
      await checkDraft();
    } catch (error) {
      console.error('加载数据失败:', error);
    }
  };
  
  // P1: 计时器逻辑
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    
    if (timerRunning) {
      interval = setInterval(() => {
        setTimerSeconds(prev => {
          const newSeconds = prev + 1;
          
          // 检查是否接近时间限制
          if (timerLimit) {
            const limitSeconds = timerLimit * 60;
            const remaining = limitSeconds - newSeconds;
            
            // 剩余1分钟时警告
            if (remaining <= 60 && remaining > 59) {
              setShowTimerWarning(true);
            }
            
            // 超时
            if (remaining <= 0) {
              setTimerRunning(false);
              setShowTimerWarning(true);
            }
          }
          
          return newSeconds;
        });
      }, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timerRunning, timerLimit]);
  
  // P1: 空闲检测（用于显示思路提示）
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    
    if (trainingPhase === 'answer' && !showThinkingTips) {
      interval = setInterval(() => {
        setIdleTime(prev => {
          const newIdle = prev + 1;
          // 空闲30秒后显示提示
          if (newIdle >= 30) {
            setShowThinkingTips(true);
          }
          return newIdle;
        });
      }, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [trainingPhase, showThinkingTips]);

  // 草稿自动保存（每30秒）
  useEffect(() => {
    if (trainingPhase !== 'answer' || !selectedTrainingType || !selectedReport) return;

    const saveDraft = async () => {
      if (Object.keys(stepAnswers).length === 0 && timerSeconds === 0) return;
      
      setIsSaving(true);
      try {
        const draftId = await saveTrainingDraft({
          trainingType: selectedTrainingType,
          sourceType: selectedSource,
          sourceReportId: selectedReport?.id,
          projectName: selectedReport?.projectName,
          documentNames: selectedReport?.documentNames || [],
          imageNames: selectedReport?.imageNames || [],
          documentUrls: selectedReport?.documentUrls,
          imageUrls: selectedReport?.imageUrls,
          stepAnswers,
          currentStep,
          timerSeconds,
          referenceContent: referenceAnswer,
        });
        
        setLastSaveTime(Date.now());
        console.log('草稿已自动保存:', draftId);
      } catch (error) {
        console.error('保存草稿失败:', error);
      } finally {
        setIsSaving(false);
      }
    };

    const interval = setInterval(saveDraft, 30000); // 每30秒保存一次
    
    return () => {
      clearInterval(interval);
    };
  }, [trainingPhase, selectedTrainingType, selectedReport, selectedSource, stepAnswers, currentStep, timerSeconds, referenceAnswer]);

  // 检查是否有未完成的草稿
  const checkDraft = async () => {
    try {
      const draft = await getLatestDraft();
      if (draft && draft.stepAnswers && Object.keys(draft.stepAnswers).length > 0) {
        setCurrentDraft(draft);
        setShowDraftRecovery(true);
      }
    } catch (error) {
      console.error('检查草稿失败:', error);
    }
  };

  // 恢复草稿
  const recoverDraft = async () => {
    if (!currentDraft) return;
    
    setSelectedTrainingType(currentDraft.trainingType);
    setSelectedSource(currentDraft.sourceType);
    setStepAnswers(currentDraft.stepAnswers);
    setCurrentStep(currentDraft.currentStep);
    setTimerSeconds(currentDraft.timerSeconds);
    if (currentDraft.referenceContent) {
      setReferenceAnswer(currentDraft.referenceContent);
    }
    
    // 查找对应的历史报告
    if (currentDraft.sourceReportId) {
      const report = historyReports.find(r => r.id === currentDraft!.sourceReportId);
      if (report) {
        setSelectedReport(report);
      }
    }
    
    setTrainingPhase('answer');
    setShowDraftRecovery(false);
  };

  // 放弃草稿
  const discardDraft = async () => {
    if (currentDraft) {
      await deleteDraft(currentDraft.id);
    }
    setCurrentDraft(null);
    setShowDraftRecovery(false);
  };
  
  // 用户输入时重置空闲时间
  const handleAnswerChange = (value: string) => {
    setStepAnswers(prev => ({ ...prev, [currentStep]: value }));
    setIdleTime(0);
    setShowThinkingTips(false);
  };
  
  // P2: 收藏功能
  const toggleFavorite = async (record: TrainingRecord) => {
    try {
      const isFav = favoriteRecords.some(f => f.id === record.id);
      if (isFav) {
        setFavoriteRecords(prev => prev.filter(f => f.id !== record.id));
      } else {
        setFavoriteRecords(prev => [...prev, record]);
      }
    } catch (error) {
      console.error('收藏操作失败:', error);
    }
  };
  
  // P2: 格式化时间
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };
  
  // P2: 获取训练建议
  const getTrainingRecommendation = () => {
    if (weakPoints.length === 0) {
      return {
        type: 'requirement_analysis' as TrainingTypeId,
        reason: '开始你的第一次训练吧！建议从需求分析开始。',
        difficulty: 'easy' as const
      };
    }
    
    // 找出最弱的维度
    const weakest = weakPoints.sort((a, b) => a.score - b.score)[0];
    const typeMap: Record<string, TrainingTypeId> = {
      'core_business': 'requirement_analysis',
      'scope_coverage': 'requirement_analysis',
      'role_identification': 'requirement_analysis',
      'interface_logic': 'test_point',
      'expression': 'test_case',
      'function_coverage': 'test_point',
      'interface_coverage': 'test_point',
      'boundary_coverage': 'test_point',
      'exception_coverage': 'test_point',
    };
    
    return {
      type: typeMap[weakest.dimension] || 'requirement_analysis',
      reason: `你的「${weakest.dimensionName}」维度得分较低（${weakest.score}分），建议加强练习`,
      difficulty: weakest.score < 50 ? 'easy' : 'medium' as const
    };
  };

  // 导出数据
  const handleExport = async () => {
    try {
      const data = await exportAllData();
      const fileName = generateExportFileName(data);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      setShowExportDialog(false);
    } catch (error) {
      console.error('导出失败:', error);
      alert('导出失败，请重试');
    }
  };

  // 导入数据
  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      const text = await file.text();
      const data: ExportData = JSON.parse(text);
      
      const confirmOverwrite = confirm(
        `检测到备份文件：\n` +
        `- 训练次数：${data.exportInfo?.totalTrainings || 0} 次\n` +
        `- 平均得分：${data.exportInfo?.avgScore || 0} 分\n` +
        `- 等级：Lv.${data.exportInfo?.level || 1}\n\n` +
        `选择"确定"合并数据，选择"取消"覆盖当前数据`
      );
      
      const mode = confirmOverwrite ? 'merge' : 'overwrite';
      const result = await importData(data, mode);
      
      alert(
        `导入成功！\n` +
        `- 训练记录：${result.imported.trainings} 条\n` +
        `- 历史报告：${result.imported.reports} 条\n` +
        `- 弱项记录：${result.imported.weakPoints} 条\n` +
        `- 收藏记录：${result.imported.favorites} 条`
      );
      
      // 重新加载数据
      await loadData();
    } catch (error) {
      console.error('导入失败:', error);
      alert('导入失败，请检查文件格式是否正确');
    } finally {
      setImporting(false);
      // 清空文件选择
      event.target.value = '';
    }
  };

  // ==================== 缺陷诊断训练相关函数 ====================

  // 筛选案例
  const getFilteredBugCases = useCallback(() => {
    return bugCases.filter(c => {
      if (bugCaseFilter.type !== 'all' && c.bugType !== bugCaseFilter.type) return false;
      if (bugCaseFilter.difficulty !== 'all' && c.difficulty !== bugCaseFilter.difficulty) return false;
      return true;
    });
  }, [bugCases, bugCaseFilter]);

  // 选择案例
  const handleSelectBugCase = (bugCase: BugCase) => {
    setSelectedBugCase(bugCase);
    setBugDiagnosisAnswers({
      possibleCauses: '',
      investigateSteps: '',
      neededInfo: '',
    });
    setBugDiagnosisEvaluation('');
    setUserNotes(bugCase.userNotes || '');
    setShowReferenceAnswer(false);
    setIsAdminMode(false);
  };

  // 开始缺陷诊断训练
  const startBugDiagnosisTraining = (bugCase: BugCase) => {
    setSelectedBugCase(bugCase);
    setBugDiagnosisAnswers({
      possibleCauses: '',
      investigateSteps: '',
      neededInfo: '',
    });
    setBugDiagnosisEvaluation('');
    // 可以切换到分析标签页
  };

  // 缺陷诊断评估
  const handleBugDiagnosisEvaluate = async () => {
    if (!selectedBugCase) return;

    setIsBugDiagnosisEvaluating(true);
    setBugDiagnosisEvaluation('');

    try {
      const response = await fetch('/api/training/bug-diagnosis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bugCase: selectedBugCase,
          userAnswers: bugDiagnosisAnswers,
        }),
      });

      if (!response.ok) {
        throw new Error('评估失败');
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('无法读取响应');
      }

      const decoder = new TextDecoder();
      let fullEvaluation = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.text) {
                fullEvaluation += data.text;
                setBugDiagnosisEvaluation(fullEvaluation);
              }
              if (data.error) {
                throw new Error(data.error);
              }
            } catch (e) {
              // 忽略解析错误
            }
          }
        }
      }

      // 提取总分并更新案例统计
      const scoreMatch = fullEvaluation.match(/总体评分[：:]\s*(\d+)/);
      if (scoreMatch) {
        const score = parseInt(scoreMatch[1]);
        await updateBugCaseStats(selectedBugCase.id, score);
        
        // 重新加载案例列表
        const updatedCases = await getAllBugCases();
        setBugCases(updatedCases);

        // 保存训练记录
        await saveTrainingRecord({
          sourceType: 'system',
          sourceReportId: selectedBugCase.id,
          trainingType: 'bug_diagnosis',
          trainingTypeName: '缺陷诊断训练',
          documentNames: [],
          imageNames: [],
          referenceContent: JSON.stringify(selectedBugCase.reference),
          userAnswer: JSON.stringify(bugDiagnosisAnswers),
          aiEvaluation: fullEvaluation,
          totalScore: score,
          scores: [
            { dimension: 'cause_coverage', dimensionName: '原因覆盖', score: 0, maxScore: selectedBugCase.scoringCriteria?.causeCoverage || 40, weight: 0.4 },
            { dimension: 'investigate_logic', dimensionName: '排查思路', score: 0, maxScore: selectedBugCase.scoringCriteria?.investigateLogic || 35, weight: 0.35 },
            { dimension: 'completeness', dimensionName: '完整性', score: 0, maxScore: selectedBugCase.scoringCriteria?.completeness || 25, weight: 0.25 },
          ],
        });

        // 更新训练统计
        const stats = await getTrainingStats();
        setTrainingStats(stats);
      }

    } catch (error) {
      console.error('评估失败:', error);
      alert('评估失败，请重试');
    } finally {
      setIsBugDiagnosisEvaluating(false);
    }
  };

  // 导出案例
  const handleExportBugCases = async () => {
    try {
      const data = await exportBugCases();
      const fileName = generateCaseExportFileName(bugCases);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('导出案例失败:', error);
      alert('导出失败，请重试');
    }
  };

  // 导入案例
  const handleImportBugCases = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      const result = await importBugCases(data);
      
      alert(`导入成功！共导入 ${result.imported} 个案例`);
      
      // 重新加载案例列表
      const updatedCases = await getAllBugCases();
      setBugCases(updatedCases);
    } catch (error) {
      console.error('导入案例失败:', error);
      alert('导入失败，请检查文件格式是否正确');
    } finally {
      event.target.value = '';
      setShowBugCaseImport(false);
    }
  };

  // 保存用户笔记
  const handleSaveNotes = async () => {
    if (!selectedBugCase) return;
    try {
      await updateBugCaseNotes(selectedBugCase.id, userNotes);
      const updatedCases = await getAllBugCases();
      setBugCases(updatedCases);
      const updated = updatedCases.find(c => c.id === selectedBugCase.id);
      if (updated) setSelectedBugCase(updated);
      alert('笔记已保存');
    } catch (error) {
      console.error('保存笔记失败:', error);
      alert('保存失败，请重试');
    }
  };

  // 切换收藏状态
  const handleToggleFavorite = async () => {
    if (!selectedBugCase) return;
    try {
      const newStatus = await toggleBugCaseFavorite(selectedBugCase.id);
      const updatedCases = await getAllBugCases();
      setBugCases(updatedCases);
      const updated = updatedCases.find(c => c.id === selectedBugCase.id);
      if (updated) setSelectedBugCase(updated);
    } catch (error) {
      console.error('切换收藏失败:', error);
    }
  };

  // 更新参考答案（管理员功能）
  const handleUpdateAnswer = async () => {
    if (!selectedBugCase) return;
    try {
      // 更新参考答案需要保存整个案例
      const updatedCase: BugCase = {
        ...selectedBugCase,
        reference: {
          ...selectedBugCase.reference,
          causes: editingAnswer.possibleCauses.split('\n').filter(s => s.trim()),
          investigateProcess: editingAnswer.investigateSteps,
          solution: editingAnswer.solution,
          keyPoints: selectedBugCase.reference.keyPoints,
        },
        updatedAt: Date.now(),
      };
      
      await saveBugCase(updatedCase);
      const updatedCases = await getAllBugCases();
      setBugCases(updatedCases);
      const updated = updatedCases.find(c => c.id === selectedBugCase.id);
      if (updated) setSelectedBugCase(updated);
      setIsAdminMode(false);
      alert('参考答案已更新');
    } catch (error) {
      console.error('更新参考答案失败:', error);
      alert('更新失败，请重试');
    }
  };

  // 开始编辑参考答案
  const startEditAnswer = () => {
    if (!selectedBugCase) return;
    setEditingAnswer({
      possibleCauses: selectedBugCase.reference.causes.join('\n'),
      investigateSteps: selectedBugCase.reference.investigateProcess,
      rootCause: '',
      solution: selectedBugCase.reference.solution,
    });
    setIsAdminMode(true);
  };
  
  // P2: 计算成长曲线数据
  const getGrowthData = () => {
    const last30Days = trainingRecords
      .filter(r => {
        const daysDiff = (Date.now() - r.createdAt) / (1000 * 60 * 60 * 24);
        return daysDiff <= 30;
      })
      .sort((a, b) => a.createdAt - b.createdAt);
    
    // 按日期分组计算平均分
    const dailyScores: Record<string, { total: number; count: number }> = {};
    last30Days.forEach(r => {
      const date = new Date(r.createdAt).toLocaleDateString();
      if (!dailyScores[date]) {
        dailyScores[date] = { total: 0, count: 0 };
      }
      dailyScores[date].total += r.totalScore;
      dailyScores[date].count += 1;
    });
    
    return Object.entries(dailyScores).map(([date, data]) => ({
      date,
      avgScore: Math.round(data.total / data.count)
    }));
  };

  // 获取当前训练的步骤
  const currentSteps = selectedTrainingType ? getStepsForType(selectedTrainingType) : [];
  const currentCriteria = selectedTrainingType ? getCriteriaForType(selectedTrainingType) : [];

  // 生成参考答案
  const generateReference = async () => {
    if (!selectedReport && selectedSource === 'history') {
      alert('请选择一个历史项目');
      return;
    }
    if (!selectedTrainingType) {
      alert('请选择训练类型');
      return;
    }

    setIsGenerating(true);
    setReferenceAnswer('');
    setCurrentStep(0);
    setStepAnswers({});

    try {
      const response = await fetch('/api/training/generate-reference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentContent: selectedReport?.reportContent || '',
          imageUrls: selectedReport?.imageUrls || [],
          trainingType: selectedTrainingType,
          reportContent: selectedReport?.reportContent,
        }),
      });

      if (!response.ok) throw new Error('生成失败');

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          setReferenceAnswer((prev) => prev + chunk);
        }
      }

      setTrainingPhase('answer');
    } catch (error) {
      console.error('生成参考答案失败:', error);
      alert('生成参考答案失败');
    } finally {
      setIsGenerating(false);
    }
  };

  // 提交答案并评估
  const submitAndEvaluate = async () => {
    if (!userAnswer.trim() && Object.keys(stepAnswers).length === 0) {
      alert('请先完成作答');
      return;
    }

    setIsEvaluating(true);
    setEvaluation('');

    // 合并分步答案
    const fullAnswer = currentSteps.length > 0
      ? currentSteps.map((step, idx) => `【${step.title}】\n${stepAnswers[idx] || '未作答'}`).join('\n\n')
      : userAnswer;

    try {
      const response = await fetch('/api/training/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userAnswer: fullAnswer,
          referenceAnswer,
          trainingType: selectedTrainingType,
          steps: currentSteps.map(s => s.title),
        }),
      });

      if (!response.ok) throw new Error('评估失败');

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullEvaluation = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          fullEvaluation += chunk;
          setEvaluation((prev) => prev + chunk);
        }
      }

      // 从评估结果中提取分数
      const scoreMatch = fullEvaluation.match(/总体评分[：:]\s*(\d+)/);
      const totalScore = scoreMatch ? parseInt(scoreMatch[1]) : 75;

      // 提取各维度分数
      const scores: TrainingScore[] = currentCriteria.map((c: ScoringCriterion) => {
        const regex = new RegExp(`${c.name}[：:]\\s*(\\d+)`, 'i');
        const match = fullEvaluation.match(regex);
        return {
          dimension: c.dimension,
          dimensionName: c.name,
          score: match ? parseInt(match[1]) : Math.floor(totalScore * 0.8),
          maxScore: c.maxScore,
          weight: c.weight,
        };
      });

      // 保存训练记录
      const recordId = await saveTrainingRecord({
        sourceType: selectedSource,
        sourceReportId: selectedReport?.id,
        projectName: selectedReport?.projectName,
        trainingType: selectedTrainingType as TrainingTypeId,
        trainingTypeName: TRAINING_TYPES.find(t => t.id === selectedTrainingType)?.name || '',
        documentNames: selectedReport?.documentNames || [],
        imageNames: selectedReport?.imageNames || [],
        documentUrls: selectedReport?.documentUrls,
        imageUrls: selectedReport?.imageUrls,
        referenceContent: referenceAnswer,
        userAnswer: fullAnswer,
        aiEvaluation: fullEvaluation,
        scores,
        totalScore,
      });

      // 更新用户能力
      await updateProfileFromTraining(selectedTrainingType, scores);

      // 检测弱项并保存
      for (const score of scores) {
        if (score.score < 60) {
          await saveWeakPoint({
            trainingRecordId: recordId,
            trainingType: selectedTrainingType as TrainingTypeId,
            dimension: score.dimension,
            dimensionName: score.dimensionName,
            weaknessPoint: score.dimensionName + '得分较低',
            userAnswer: fullAnswer,
            referenceAnswer,
            suggestion: '建议多练习此维度',
            score: score.score,
            maxScore: 100,
            practiceCount: 0,
          });
        }
      }

      // 清除草稿
      if (currentDraft) {
        await deleteDraft(currentDraft.id);
        setCurrentDraft(null);
      }

      // 重新加载数据
      await loadData();
      setTrainingPhase('evaluate');
    } catch (error) {
      console.error('评估失败:', error);
      alert('评估失败');
    } finally {
      setIsEvaluating(false);
    }
  };

  // 删除训练记录
  const handleDeleteTraining = async (id: string) => {
    try {
      await deleteTrainingRecord(id);
      await loadData();
    } catch (error) {
      console.error('删除失败:', error);
    }
  };

  // 重新开始
  const resetTraining = async () => {
    // 清除草稿
    if (currentDraft) {
      await deleteDraft(currentDraft.id);
      setCurrentDraft(null);
    }
    
    setSelectedReport(null);
    setSelectedTrainingType('');
    setUserAnswer('');
    setStepAnswers({});
    setReferenceAnswer('');
    setEvaluation('');
    setTrainingPhase('select');
    setCurrentStep(0);
    setTimerSeconds(0);
    setTimerRunning(false);
    setLastSaveTime(null);
    setShowThinkingTips(false);
    setIdleTime(0);
  };

  // 开始弱项专项训练
  const startWeakPointTraining = async (weak: WeakPoint) => {
    setSelectedTrainingType(weak.trainingType);
    // 设置训练类型后，用户需要重新选择数据来源
    setSelectedSource('history');
  };

  // 获取等级名称
  const getLevelName = (level: number) => {
    const names = ['测试学徒', '测试新人', '测试工程师', '资深测试', '测试专家'];
    return names[level - 1] || '测试学徒';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <h1 className="text-xl font-bold text-gray-900">测试工程师训练中心</h1>
            <nav className="flex gap-4">
              <Link href="/" className="text-gray-600 hover:text-gray-900 flex items-center gap-1">
                <FileText className="h-4 w-4" />
                分析模式
              </Link>
              <span className="text-blue-600 font-medium flex items-center gap-1">
                <BookOpen className="h-4 w-4" />
                训练模式
              </span>
            </nav>
          </div>
          {userProfile && (
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-sm text-gray-500">Lv.{userProfile.level} {getLevelName(userProfile.level)}</div>
                <div className="text-xs text-gray-400">累计训练 {userProfile.totalTrainings} 次</div>
              </div>
              <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                <Award className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          {/* 顶部操作栏 */}
          <div className="flex items-center justify-between mb-4">
            <TabsList className="grid grid-cols-5">
              <TabsTrigger value="start"><PlayCircle className="h-4 w-4 mr-2" />开始训练</TabsTrigger>
              <TabsTrigger value="bug-diagnosis"><Bug className="h-4 w-4 mr-2" />缺陷诊断</TabsTrigger>
              <TabsTrigger value="weak"><AlertCircle className="h-4 w-4 mr-2" />我的弱项</TabsTrigger>
              <TabsTrigger value="history"><History className="h-4 w-4 mr-2" />训练记录</TabsTrigger>
              <TabsTrigger value="profile"><BarChart3 className="h-4 w-4 mr-2" />能力档案</TabsTrigger>
            </TabsList>
            
            {/* 导出/导入按钮 */}
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => handleExport()}>
                <Download className="h-4 w-4 mr-2" />
                导出数据
              </Button>
              <label className="cursor-pointer">
                <Button variant="outline" size="sm" asChild>
                  <span>
                    <Upload className="h-4 w-4 mr-2" />
                    导入数据
                  </span>
                </Button>
                <input
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={handleImport}
                  disabled={importing}
                />
              </label>
            </div>
          </div>

          {/* 草稿恢复对话框 */}
          {showDraftRecovery && currentDraft && (
            <Card className="mb-4 border-blue-200 bg-blue-50/50">
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <Save className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium">发现未完成的训练</p>
                      <p className="text-sm text-gray-600">
                        {TRAINING_TYPES.find(t => t.id === currentDraft.trainingType)?.name} · 
                        已完成 {Object.keys(currentDraft.stepAnswers).length} 步 · 
                        保存于 {new Date(currentDraft.savedAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" onClick={discardDraft}>
                      <Trash2 className="h-4 w-4 mr-2" />
                      放弃
                    </Button>
                    <Button onClick={recoverDraft}>
                      <RotateCcw className="h-4 w-4 mr-2" />
                      继续训练
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 自动保存状态提示 */}
          {trainingPhase === 'answer' && lastSaveTime && (
            <div className="fixed bottom-4 right-4 bg-white shadow-lg rounded-lg px-4 py-2 flex items-center gap-2 text-sm text-gray-600 z-50">
              {isSaving ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  正在保存...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  已自动保存 · {new Date(lastSaveTime).toLocaleTimeString()}
                </>
              )}
            </div>
          )}

          {/* 开始训练 */}
          <TabsContent value="start">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* 左侧：选择区 */}
              <div className="lg:col-span-1 space-y-4">
                {/* 来源选择 */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">选择训练来源</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button
                      variant={selectedSource === 'history' ? 'default' : 'outline'}
                      className="w-full justify-start"
                      onClick={() => setSelectedSource('history')}
                    >
                      <History className="h-4 w-4 mr-2" />
                      选择历史项目
                      {historyReports.length > 0 && (
                        <Badge variant="secondary" className="ml-auto">{historyReports.length}</Badge>
                      )}
                    </Button>
                    <Button
                      variant={selectedSource === 'upload' ? 'default' : 'outline'}
                      className="w-full justify-start"
                      onClick={() => setSelectedSource('upload')}
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      上传新文档
                    </Button>
                  </CardContent>
                </Card>

                {/* 训练建议 */}
                {weakPoints.length > 0 && (
                  <Card className="border-orange-200 bg-orange-50/50">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-orange-500" />
                        今日训练建议
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {weakPoints.slice(0, 2).map((w, idx) => (
                          <div key={w.id} className="flex items-center justify-between p-2 bg-white rounded-lg">
                            <div>
                              <div className="text-sm font-medium">{w.dimensionName}</div>
                              <div className="text-xs text-gray-500">得分率 {Math.round((w.score / 100) * 100)}%</div>
                            </div>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => {
                                setSelectedTrainingType(w.trainingType);
                                setSelectedSource('history');
                              }}
                            >
                              去训练
                            </Button>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* 历史项目列表 */}
                {selectedSource === 'history' && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">历史项目</CardTitle>
                      <CardDescription>选择一个已分析过的项目进行训练</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-[200px]">
                        {historyReports.length === 0 ? (
                          <div className="text-center py-8 text-gray-500">
                            <History className="h-8 w-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">暂无历史项目</p>
                            <p className="text-xs mt-1">请先在分析模式中分析文档</p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {historyReports.slice(0, 20).map((report) => (
                              <div
                                key={report.id}
                                className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                                  selectedReport?.id === report.id ? 'border-blue-500 bg-blue-50' : 'hover:bg-gray-50'
                                }`}
                                onClick={() => setSelectedReport(report)}
                              >
                                <div className="font-medium text-sm truncate">{report.projectName || '未命名项目'}</div>
                                <div className="text-xs text-gray-500 mt-1">
                                  {report.documentNames.length} 个文档 · {report.imageNames.length} 张图片
                                </div>
                                <div className="text-xs text-gray-400 mt-1">
                                  {new Date(report.createdAt).toLocaleDateString()}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </ScrollArea>
                    </CardContent>
                  </Card>
                )}

                {/* 训练类型选择 */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">选择训练类型</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {TRAINING_TYPES.map((type) => (
                      <div
                        key={type.id}
                        className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                          selectedTrainingType === type.id ? 'border-blue-500 bg-blue-50' : 'hover:bg-gray-50'
                        }`}
                        onClick={() => setSelectedTrainingType(type.id)}
                      >
                        <div className="flex items-center gap-2">
                          <type.icon className={`h-4 w-4 ${type.color}`} />
                          <span className="font-medium text-sm">{type.name}</span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">{type.description}</div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {/* 开始按钮 */}
                <Button
                  className="w-full"
                  size="lg"
                  onClick={generateReference}
                  disabled={isGenerating || !selectedTrainingType || (selectedSource === 'history' && !selectedReport)}
                >
                  {isGenerating ? (
                    <><span className="animate-spin mr-2">⏳</span>准备中...</>
                  ) : (
                    <><PlayCircle className="h-4 w-4 mr-2" />开始训练</>
                  )}
                </Button>
              </div>

              {/* 右侧：训练区 */}
              <div className="lg:col-span-2 space-y-4">
                {trainingPhase === 'select' && (
                  <Card className="h-[600px] flex items-center justify-center">
                    <div className="text-center text-gray-500">
                      <BookOpen className="h-16 w-16 mx-auto mb-4 opacity-30" />
                      <h3 className="text-lg font-medium mb-2">选择项目和训练类型</h3>
                      <p className="text-sm">从左侧选择一个历史项目或上传新文档，然后选择训练类型开始训练</p>
                    </div>
                  </Card>
                )}

                {trainingPhase === 'answer' && (
                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle>{TRAINING_TYPES.find(t => t.id === selectedTrainingType)?.name}</CardTitle>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => setShowCriteria(!showCriteria)}>
                            <Star className="h-4 w-4 mr-1" />评分标准
                          </Button>
                          <Badge variant="outline">{selectedReport?.projectName || '新文档'}</Badge>
                        </div>
                      </div>
                      <CardDescription>请根据需求文档完成作答，提交后将获得AI评估</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* 评分标准 */}
                      {showCriteria && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                          <h4 className="font-medium mb-3 flex items-center gap-2">
                            <Star className="h-4 w-4 text-yellow-500" />
                            评分标准（展开查看）
                          </h4>
                          <div className="space-y-2 text-sm">
                            {currentCriteria.map((c, idx) => (
                              <div key={idx} className="flex items-center gap-3">
                                <Badge variant="outline" className="w-16 justify-center">{c.maxScore}分</Badge>
                                <span className="font-medium">{c.name}</span>
                                <span className="text-gray-500">({(c.weight * 100).toFixed(0)}%权重)</span>
                              </div>
                            ))}
                          </div>
                          <p className="text-xs text-gray-500 mt-3">{currentCriteria[0]?.description}</p>
                        </div>
                      )}

                      {/* 需求文档 */}
                      <div>
                        <h4 className="font-medium mb-2 flex items-center gap-2">
                          <FileText className="h-4 w-4" />需求文档
                        </h4>
                        <ScrollArea className="h-[150px] border rounded-lg p-3 bg-gray-50">
                          <div className="text-sm whitespace-pre-wrap">
                            {selectedReport?.reportContent?.slice(0, 2000) || '无文档内容'}
                          </div>
                        </ScrollArea>
                      </div>
                      <Separator />

                      {/* 分步训练 */}
                      {currentSteps.length > 0 ? (
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <h4 className="font-medium flex items-center gap-2">
                              <Target className="h-4 w-4" />分步作答
                            </h4>
                            <div className="flex items-center gap-3">
                              {/* 计时器 */}
                              <div className={`flex items-center gap-1 text-sm ${timerSeconds > 300 ? 'text-red-500 font-medium' : 'text-gray-500'}`}>
                                <Timer className="h-4 w-4" />
                                <span>
                                  {`${Math.floor(timerSeconds / 60)}:${(timerSeconds % 60).toString().padStart(2, '0')}`}
                                </span>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowTips(!showTips)}
                              >
                                <Lightbulb className="h-4 w-4 mr-1" />提示
                              </Button>
                              <span className="text-sm text-gray-500">
                                步骤 {currentStep + 1}/{currentSteps.length}
                              </span>
                            </div>
                          </div>

                          {/* 提示 */}
                          {showTips && currentSteps[currentStep] && (
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3">
                              <p className="text-sm text-blue-700">
                                <Lightbulb className="h-4 w-4 inline mr-1" />
                                {currentSteps[currentStep].hint}
                              </p>
                            </div>
                          )}

                          {/* 步骤进度条 */}
                          <div className="flex gap-1 mb-4">
                            {currentSteps.map((_, idx) => (
                              <div
                                key={idx}
                                className={`h-2 flex-1 rounded-full cursor-pointer transition-colors ${
                                  idx === currentStep ? 'bg-blue-500' :
                                  stepAnswers[idx] ? 'bg-green-400' : 'bg-gray-200'
                                }`}
                                onClick={() => setCurrentStep(idx)}
                              />
                            ))}
                          </div>

                          {/* 当前步骤 */}
                          {currentSteps[currentStep] && (
                            <div className="space-y-3">
                              <div className="bg-gray-50 rounded-lg p-4">
                                <h5 className="font-medium mb-1">{currentSteps[currentStep].title}</h5>
                                <p className="text-sm text-gray-600 mb-2">{currentSteps[currentStep].description}</p>
                                <Textarea
                                  value={stepAnswers[currentStep] || ''}
                                  onChange={(e) => setStepAnswers(prev => ({ ...prev, [currentStep]: e.target.value }))}
                                  placeholder={currentSteps[currentStep].placeholder}
                                  className="min-h-[100px]"
                                />
                              </div>
                              <div className="flex justify-between">
                                <Button
                                  variant="outline"
                                  onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                                  disabled={currentStep === 0}
                                >
                                  上一步
                                </Button>
                                {currentStep < currentSteps.length - 1 ? (
                                  <Button onClick={() => setCurrentStep(currentStep + 1)}>
                                    下一步
                                  </Button>
                                ) : (
                                  <Button onClick={submitAndEvaluate} disabled={isEvaluating}>
                                    {isEvaluating ? <><span className="animate-spin mr-2">⏳</span>评估中...</> : <><CheckCircle className="h-4 w-4 mr-2" />提交并评估</>}
                                  </Button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        /* 单一作答区 */
                        <div>
                          <h4 className="font-medium mb-2 flex items-center gap-2">
                            <Target className="h-4 w-4" />你的作答
                          </h4>
                          <Textarea
                            value={userAnswer}
                            onChange={(e) => setUserAnswer(e.target.value)}
                            placeholder="请在此输入你的答案..."
                            className="min-h-[200px]"
                          />
                          <div className="flex gap-3 mt-3">
                            <Button onClick={submitAndEvaluate} disabled={isEvaluating || !userAnswer.trim()}>
                              {isEvaluating ? <><span className="animate-spin mr-2">⏳</span>评估中...</> : <><CheckCircle className="h-4 w-4 mr-2" />提交并评估</>}
                            </Button>
                            <Button variant="outline" onClick={resetTraining}>重新选择</Button>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {trainingPhase === 'evaluate' && (
                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle>AI评估报告</CardTitle>
                        <Button onClick={resetTraining}>
                          <RefreshCw className="h-4 w-4 mr-2" />继续训练
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <Tabs defaultValue="evaluation">
                        <TabsList className="mb-4">
                          <TabsTrigger value="evaluation"><Target className="h-4 w-4 mr-2" />AI评估</TabsTrigger>
                          <TabsTrigger value="reference"><FileText className="h-4 w-4 mr-2" />参考答案</TabsTrigger>
                          <TabsTrigger value="myanswer"><BookOpen className="h-4 w-4 mr-2" />我的作答</TabsTrigger>
                        </TabsList>
                        <TabsContent value="evaluation">
                          <ScrollArea className="h-[500px] border rounded-lg p-4">
                            <div className="prose prose-sm max-w-none">
                              <ReactMarkdown>{evaluation}</ReactMarkdown>
                            </div>
                          </ScrollArea>
                        </TabsContent>
                        <TabsContent value="reference">
                          <ScrollArea className="h-[500px] border rounded-lg p-4 bg-gray-50">
                            <div className="prose prose-sm max-w-none">
                              <ReactMarkdown>{referenceAnswer}</ReactMarkdown>
                            </div>
                          </ScrollArea>
                        </TabsContent>
                        <TabsContent value="myanswer">
                          <ScrollArea className="h-[500px] border rounded-lg p-4">
                            <div className="prose prose-sm max-w-none whitespace-pre-wrap">
                              {currentSteps.length > 0
                                ? currentSteps.map((step, idx) => `【${step.title}】\n${stepAnswers[idx] || '未作答'}`).join('\n\n')
                                : userAnswer
                              }
                            </div>
                          </ScrollArea>
                        </TabsContent>
                      </Tabs>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          {/* 缺陷诊断训练 */}
          <TabsContent value="bug-diagnosis">
            <div className="space-y-6">
              {/* 案例筛选 */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bug className="h-5 w-5 text-red-500" />
                    缺陷诊断训练
                  </CardTitle>
                  <CardDescription>
                    通过真实案例训练问题定位和排查能力，积累测试经验
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {/* 筛选条件 */}
                  <div className="flex flex-wrap items-center gap-4 mb-6">
                    <div className="flex items-center gap-2">
                      <Filter className="h-4 w-4 text-gray-500" />
                      <span className="text-sm text-gray-600">筛选：</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm">类型：</span>
                      <select
                        className="border rounded px-2 py-1 text-sm"
                        value={bugCaseFilter.type}
                        onChange={(e) => setBugCaseFilter(prev => ({ ...prev, type: e.target.value as BugType | 'all' }))}
                      >
                        <option value="all">全部</option>
                        {Object.entries(BUG_TYPE_CONFIG).map(([key, config]) => (
                          <option key={key} value={key}>{config.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm">难度：</span>
                      <select
                        className="border rounded px-2 py-1 text-sm"
                        value={bugCaseFilter.difficulty}
                        onChange={(e) => setBugCaseFilter(prev => ({ ...prev, difficulty: e.target.value as DifficultyLevel | 'all' }))}
                      >
                        <option value="all">全部</option>
                        {Object.entries(DIFFICULTY_CONFIG).map(([key, config]) => (
                          <option key={key} value={key}>{config.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="ml-auto flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowBugCaseImport(true)}
                      >
                        <FileUp className="h-4 w-4 mr-2" />
                        导入案例
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleExportBugCases}
                      >
                        <FileDown className="h-4 w-4 mr-2" />
                        导出案例
                      </Button>
                    </div>
                  </div>

                  {/* 案例列表 */}
                  <div className="grid gap-4">
                    {getFilteredBugCases().map((bugCase) => (
                      <Card 
                        key={bugCase.id} 
                        className={`cursor-pointer transition-all hover:shadow-md ${
                          selectedBugCase?.id === bugCase.id ? 'ring-2 ring-red-500' : ''
                        }`}
                        onClick={() => handleSelectBugCase(bugCase)}
                      >
                        <CardContent className="pt-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h3 className="font-medium">{bugCase.title}</h3>
                                <Badge variant="outline" className={BUG_TYPE_CONFIG[bugCase.bugType].color}>
                                  {BUG_TYPE_CONFIG[bugCase.bugType].name}
                                </Badge>
                                <Badge variant="secondary">
                                  {'⭐'.repeat(DIFFICULTY_CONFIG[bugCase.difficulty].stars)}
                                </Badge>
                              </div>
                              <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                                {bugCase.symptom.description}
                              </p>
                              <div className="flex items-center gap-4 text-xs text-gray-500">
                                <span className="flex items-center gap-1">
                                  <Tag className="h-3 w-3" />
                                  {bugCase.tags?.join(', ')}
                                </span>
                                {bugCase.practiceCount > 0 && (
                                  <span className="flex items-center gap-1">
                                    <History className="h-3 w-3" />
                                    练习{bugCase.practiceCount}次
                                    {bugCase.avgScore && ` · 平均${bugCase.avgScore}分`}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 ml-4">
                              <Button
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectBugCase(bugCase);
                                  startBugDiagnosisTraining(bugCase);
                                }}
                              >
                                <PlayCircle className="h-4 w-4 mr-1" />
                                开始训练
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {getFilteredBugCases().length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                      <Search className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>没有找到符合条件的案例</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* 缺陷诊断训练界面 */}
              {selectedBugCase && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Bug className="h-5 w-5 text-red-500" />
                      {selectedBugCase.title}
                    </CardTitle>
                    <CardDescription>
                      请根据问题现象分析可能原因并设计排查思路
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Tabs defaultValue="symptom">
                      <TabsList className="mb-4">
                        <TabsTrigger value="symptom"><AlertCircle className="h-4 w-4 mr-2" />问题现象</TabsTrigger>
                        <TabsTrigger value="answer"><Edit className="h-4 w-4 mr-2" />我的分析</TabsTrigger>
                        <TabsTrigger value="evaluation"><Target className="h-4 w-4 mr-2" />评估结果</TabsTrigger>
                      </TabsList>

                      {/* 问题现象 */}
                      <TabsContent value="symptom">
                        <div className="space-y-4">
                          <div className="bg-gray-50 rounded-lg p-4">
                            <h4 className="font-medium mb-2 flex items-center gap-2">
                              <AlertCircle className="h-4 w-4 text-red-500" />
                              问题描述
                            </h4>
                            <p className="text-gray-700">{selectedBugCase.symptom.description}</p>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div className="bg-blue-50 rounded-lg p-4">
                              <h4 className="font-medium mb-2 text-blue-700">环境信息</h4>
                              <p className="text-sm text-gray-600">{selectedBugCase.symptom.environment || '未提供'}</p>
                            </div>
                            <div className="bg-orange-50 rounded-lg p-4">
                              <h4 className="font-medium mb-2 text-orange-700">错误信息</h4>
                              <p className="text-sm text-gray-600 font-mono">{selectedBugCase.symptom.errorInfo || '未提供'}</p>
                            </div>
                          </div>

                          <div className="bg-gray-50 rounded-lg p-4">
                            <h4 className="font-medium mb-2">复现步骤</h4>
                            <ol className="list-decimal list-inside space-y-1 text-sm text-gray-600">
                              {selectedBugCase.symptom.reproduceSteps.map((step, i) => (
                                <li key={i}>{step}</li>
                              ))}
                            </ol>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div className="bg-green-50 rounded-lg p-4">
                              <h4 className="font-medium mb-2 text-green-700">预期结果</h4>
                              <p className="text-sm text-gray-600">{selectedBugCase.symptom.expectedResult}</p>
                            </div>
                            <div className="bg-red-50 rounded-lg p-4">
                              <h4 className="font-medium mb-2 text-red-700">实际结果</h4>
                              <p className="text-sm text-gray-600">{selectedBugCase.symptom.actualResult}</p>
                            </div>
                          </div>
                        </div>
                      </TabsContent>

                      {/* 我的分析 */}
                      <TabsContent value="answer">
                        <div className="space-y-6">
                          <div>
                            <label className="block text-sm font-medium mb-2">
                              1. {selectedBugCase.questions.possibleCauses}
                            </label>
                            <Textarea
                              placeholder="请列举可能导致这个问题的原因（至少3个）..."
                              value={bugDiagnosisAnswers.possibleCauses}
                              onChange={(e) => setBugDiagnosisAnswers(prev => ({ ...prev, possibleCauses: e.target.value }))}
                              rows={5}
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium mb-2">
                              2. {selectedBugCase.questions.investigateSteps}
                            </label>
                            <Textarea
                              placeholder="请描述你的排查步骤和顺序..."
                              value={bugDiagnosisAnswers.investigateSteps}
                              onChange={(e) => setBugDiagnosisAnswers(prev => ({ ...prev, investigateSteps: e.target.value }))}
                              rows={5}
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium mb-2">
                              3. {selectedBugCase.questions.neededInfo}
                            </label>
                            <Textarea
                              placeholder="你需要什么工具或信息来辅助定位？..."
                              value={bugDiagnosisAnswers.neededInfo}
                              onChange={(e) => setBugDiagnosisAnswers(prev => ({ ...prev, neededInfo: e.target.value }))}
                              rows={3}
                            />
                          </div>

                          <div className="flex justify-end gap-4">
                            <Button
                              variant="outline"
                              onClick={() => {
                                setBugDiagnosisAnswers({
                                  possibleCauses: '',
                                  investigateSteps: '',
                                  neededInfo: '',
                                });
                              }}
                            >
                              <RotateCcw className="h-4 w-4 mr-2" />
                              重置
                            </Button>
                            <Button
                              onClick={handleBugDiagnosisEvaluate}
                              disabled={isBugDiagnosisEvaluating || !bugDiagnosisAnswers.possibleCauses || !bugDiagnosisAnswers.investigateSteps}
                            >
                              {isBugDiagnosisEvaluating ? (
                                <>
                                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                  评估中...
                                </>
                              ) : (
                                <>
                                  <Target className="h-4 w-4 mr-2" />
                                  提交评估
                                </>
                              )}
                            </Button>
                          </div>

                          {/* 思路提示 */}
                          <Accordion type="single" collapsible>
                            <AccordionItem value="tips">
                              <AccordionTrigger className="text-sm text-gray-600">
                                <Lightbulb className="h-4 w-4 mr-2 text-yellow-500" />
                                查看思路提示
                              </AccordionTrigger>
                              <AccordionContent>
                                <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
                                  {THINKING_TIPS.bug_diagnosis.map((tip, i) => (
                                    <li key={i}>{tip}</li>
                                  ))}
                                </ul>
                              </AccordionContent>
                            </AccordionItem>
                          </Accordion>
                        </div>
                      </TabsContent>

                      {/* 评估结果 */}
                      <TabsContent value="evaluation">
                        <div className="space-y-6">
                          {/* 操作按钮 */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setShowReferenceAnswer(!showReferenceAnswer)}
                              >
                                <BookOpen className="h-4 w-4 mr-2" />
                                {showReferenceAnswer ? '隐藏参考答案' : '查看参考答案'}
                              </Button>
                              <Button
                                variant={selectedBugCase?.isFavorite ? 'default' : 'outline'}
                                size="sm"
                                onClick={handleToggleFavorite}
                              >
                                <Heart className={`h-4 w-4 mr-2 ${selectedBugCase?.isFavorite ? 'fill-current' : ''}`} />
                                {selectedBugCase?.isFavorite ? '已收藏' : '收藏案例'}
                              </Button>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={startEditAnswer}
                              className="text-gray-500"
                            >
                              <Edit className="h-4 w-4 mr-2" />
                              编辑答案
                            </Button>
                          </div>

                          {/* AI评估结果 */}
                          {bugDiagnosisEvaluation ? (
                            <Card>
                              <CardHeader className="pb-2">
                                <CardTitle className="text-base flex items-center gap-2">
                                  <Target className="h-4 w-4 text-green-500" />
                                  AI评估结果
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <ScrollArea className="h-[300px]">
                                  <div className="prose prose-sm max-w-none">
                                    <ReactMarkdown>{bugDiagnosisEvaluation}</ReactMarkdown>
                                  </div>
                                </ScrollArea>
                              </CardContent>
                            </Card>
                          ) : (
                            <div className="text-center py-8 text-gray-500 border rounded-lg">
                              <Target className="h-10 w-10 mx-auto mb-3 text-gray-300" />
                              <p>请先提交你的分析，等待AI评估</p>
                            </div>
                          )}

                          {/* 参考答案 */}
                          {showReferenceAnswer && selectedBugCase && (
                            <Card className="border-blue-200 bg-blue-50/50">
                              <CardHeader className="pb-2">
                                <CardTitle className="text-base flex items-center gap-2">
                                  <BookOpen className="h-4 w-4 text-blue-500" />
                                  参考答案
                                  {selectedBugCase.isEdited && (
                                    <Badge variant="outline" className="text-xs">已编辑</Badge>
                                  )}
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                {isAdminMode ? (
                                  <div className="space-y-4">
                                    <div>
                                      <label className="block text-sm font-medium mb-1">可能原因（每行一个）</label>
                                      <Textarea
                                        value={editingAnswer.possibleCauses}
                                        onChange={(e) => setEditingAnswer(prev => ({ ...prev, possibleCauses: e.target.value }))}
                                        rows={4}
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-sm font-medium mb-1">排查步骤（每行一个）</label>
                                      <Textarea
                                        value={editingAnswer.investigateSteps}
                                        onChange={(e) => setEditingAnswer(prev => ({ ...prev, investigateSteps: e.target.value }))}
                                        rows={4}
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-sm font-medium mb-1">根因分析</label>
                                      <Textarea
                                        value={editingAnswer.rootCause}
                                        onChange={(e) => setEditingAnswer(prev => ({ ...prev, rootCause: e.target.value }))}
                                        rows={2}
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-sm font-medium mb-1">解决方案</label>
                                      <Textarea
                                        value={editingAnswer.solution}
                                        onChange={(e) => setEditingAnswer(prev => ({ ...prev, solution: e.target.value }))}
                                        rows={2}
                                      />
                                    </div>
                                    <div className="flex justify-end gap-2">
                                      <Button variant="outline" onClick={() => setIsAdminMode(false)}>取消</Button>
                                      <Button onClick={handleUpdateAnswer}>保存修改</Button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="space-y-4 text-sm">
                                    <div>
                                      <h4 className="font-medium text-gray-700 mb-1">可能原因：</h4>
                                      <ul className="list-disc list-inside text-gray-600">
                                        {selectedBugCase.reference.causes.map((cause: string, i: number) => (
                                          <li key={i}>{cause}</li>
                                        ))}
                                      </ul>
                                    </div>
                                    <div>
                                      <h4 className="font-medium text-gray-700 mb-1">排查过程：</h4>
                                      <p className="text-gray-600 whitespace-pre-wrap">{selectedBugCase.reference.investigateProcess}</p>
                                    </div>
                                    {selectedBugCase.reference.solution && (
                                      <div>
                                        <h4 className="font-medium text-gray-700 mb-1">解决方案：</h4>
                                        <p className="text-gray-600 whitespace-pre-wrap">{selectedBugCase.reference.solution}</p>
                                      </div>
                                    )}
                                    {selectedBugCase.reference.keyPoints && selectedBugCase.reference.keyPoints.length > 0 && (
                                      <div>
                                        <h4 className="font-medium text-gray-700 mb-1">关键学习点：</h4>
                                        <ul className="list-disc list-inside text-gray-600">
                                          {selectedBugCase.reference.keyPoints.map((point: string, i: number) => (
                                            <li key={i}>{point}</li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </CardContent>
                            </Card>
                          )}

                          {/* 用户笔记 */}
                          <Card>
                            <CardHeader className="pb-2">
                              <CardTitle className="text-base flex items-center gap-2">
                                <Edit className="h-4 w-4 text-purple-500" />
                                我的笔记
                              </CardTitle>
                              <CardDescription>记录你的学习心得和总结</CardDescription>
                            </CardHeader>
                            <CardContent>
                              <Textarea
                                placeholder="记录你对这个案例的学习心得、排查经验、注意事项..."
                                value={userNotes}
                                onChange={(e) => setUserNotes(e.target.value)}
                                rows={4}
                              />
                              <div className="flex justify-end mt-2">
                                <Button size="sm" onClick={handleSaveNotes}>
                                  <Save className="h-4 w-4 mr-2" />
                                  保存笔记
                                </Button>
                              </div>
                              {selectedBugCase?.userNotes && (
                                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                                  <p className="text-xs text-gray-500 mb-1">已保存的笔记：</p>
                                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{selectedBugCase.userNotes}</p>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        </div>
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* 我的弱项 */}
          <TabsContent value="weak">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-orange-500" />
                  我的弱项
                </CardTitle>
                <CardDescription>根据训练记录分析，以下是需要重点提升的能力维度</CardDescription>
              </CardHeader>
              <CardContent>
                {weakPoints.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <Trophy className="h-12 w-12 mx-auto mb-4 text-yellow-400" />
                    <p className="font-medium">太棒了！暂无明显弱项</p>
                    <p className="text-sm mt-1">继续保持训练，提升各项能力</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {weakPoints.map((weak, idx) => (
                      <div key={idx} className="p-4 border rounded-lg bg-orange-50 border-orange-200">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="destructive">{weak.dimensionName}</Badge>
                              <Badge variant="outline">{TRAINING_TYPES.find(t => t.id === weak.trainingType)?.name || weak.trainingType}</Badge>
                            </div>
                            <div className="flex items-center gap-4 text-sm">
                              <span className="text-orange-600 font-medium">得分: {weak.score}/{weak.maxScore}</span>
                            </div>
                            <p className="text-xs text-gray-500 mt-2">
                              记录时间: {new Date(weak.createdAt).toLocaleString()}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            onClick={() => startWeakPointTraining(weak)}
                          >
                            <Zap className="h-4 w-4 mr-1" />专项训练
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* 训练记录 */}
          <TabsContent value="history">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>训练记录</CardTitle>
                    <CardDescription>共 {trainingRecords.length} 次训练</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {trainingRecords.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <History className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p>暂无训练记录</p>
                    <p className="text-sm mt-1">完成训练后记录将显示在这里</p>
                  </div>
                ) : (
                  <ScrollArea className="h-[600px]">
                    <div className="space-y-3">
                      {trainingRecords.map((record) => (
                        <div key={record.id} className="p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <Badge variant="outline">{record.trainingTypeName}</Badge>
                                {record.projectName && (
                                  <span className="text-sm text-gray-600">{record.projectName}</span>
                                )}
                              </div>
                              <div className="flex items-center gap-4 text-sm text-gray-500">
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {new Date(record.createdAt).toLocaleString()}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Trophy className="h-3 w-3 text-yellow-500" />
                                  得分: {record.totalScore}
                                </span>
                              </div>
                            </div>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <Trash2 className="h-4 w-4 text-gray-400" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>删除训练记录</AlertDialogTitle>
                                  <AlertDialogDescription>确定要删除这条训练记录吗？此操作无法撤销。</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>取消</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleDeleteTraining(record.id)}>删除</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* 能力档案 */}
          <TabsContent value="profile">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="space-y-4">
                <Card>
                  <CardHeader className="text-center">
                    <div className="h-20 w-20 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center mx-auto mb-4">
                      <Award className="h-10 w-10 text-white" />
                    </div>
                    <CardTitle className="text-2xl">
                      Lv.{userProfile?.level || 1} {getLevelName(userProfile?.level || 1)}
                    </CardTitle>
                    <CardDescription>累计训练 {userProfile?.totalTrainings || 0} 次</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-500">升级进度</span>
                        <span>{Math.min(100, ((userProfile?.totalTrainings || 0) % 10) * 10)}%</span>
                      </div>
                      <Progress value={Math.min(100, ((userProfile?.totalTrainings || 0) % 10) * 10)} />
                    </div>
                  </CardContent>
                </Card>

                {trainingStats && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">训练统计</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">平均得分</span>
                        <span className="font-bold text-lg">{trainingStats.avgScore}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">训练次数</span>
                        <span className="font-bold text-lg">{trainingStats.totalTrainings}</span>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle>能力维度</CardTitle>
                    <CardDescription>各维度能力评分（满分100分）</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {userProfile ? (
                      <div className="space-y-4">
                        {[
                          { key: 'requirementAnalysis', name: '需求分析', icon: FileText, color: 'bg-blue-500' },
                          { key: 'testPointMining', name: '测试点挖掘', icon: Target, color: 'bg-green-500' },
                          { key: 'testCaseWriting', name: '用例编写', icon: BookOpen, color: 'bg-purple-500' },
                          { key: 'nonFunctional', name: '非功能测试', icon: AlertCircle, color: 'bg-orange-500' },
                          { key: 'riskIdentification', name: '风险识别', icon: BarChart3, color: 'bg-red-500' },
                        ].map(({ key, name, icon: Icon, color }) => (
                          <div key={key} className="space-y-1">
                            <div className="flex items-center justify-between text-sm">
                              <div className="flex items-center gap-2">
                                <Icon className="h-4 w-4 text-gray-500" />
                                <span>{name}</span>
                              </div>
                              <span className="font-medium">{userProfile.dimensions[key as keyof typeof userProfile.dimensions] || 0}</span>
                            </div>
                            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${color} rounded-full transition-all duration-500`}
                                style={{ width: `${userProfile.dimensions[key as keyof typeof userProfile.dimensions] || 0}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-30" />
                        <p>暂无能力数据</p>
                        <p className="text-sm mt-1">完成训练后将生成能力档案</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* 成长曲线 */}
                {trainingRecords.length > 1 && (
                  <Card className="lg:col-span-2">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="h-5 w-5" />
                        成长曲线
                      </CardTitle>
                      <CardDescription>最近{Math.min(10, trainingRecords.length)}次训练得分趋势</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="h-40 relative">
                        <svg viewBox="0 0 400 120" className="w-full h-full">
                          <line x1="40" y1="10" x2="40" y2="110" stroke="#e5e7eb" strokeWidth="1" />
                          <line x1="40" y1="110" x2="390" y2="110" stroke="#e5e7eb" strokeWidth="1" />
                          <line x1="40" y1="10" x2="390" y2="10" stroke="#e5e7eb" strokeWidth="1" strokeDasharray="4" />
                          <line x1="40" y1="60" x2="390" y2="60" stroke="#e5e7eb" strokeWidth="1" strokeDasharray="4" />
                          <text x="10" y="15" fontSize="10" fill="#9ca3af">100</text>
                          <text x="15" y="65" fontSize="10" fill="#9ca3af">50</text>
                          <text x="20" y="115" fontSize="10" fill="#9ca3af">0</text>
                          {(() => {
                            const records = trainingRecords.slice(-10);
                            if (records.length < 2) return null;
                            const points = records.map((r, i) => {
                              const x = 50 + (i * 340 / Math.max(records.length - 1, 1));
                              const y = 110 - (r.totalScore / 100) * 100;
                              return `${x},${y}`;
                            }).join(' ');
                            return (
                              <polyline
                                points={points}
                                fill="none"
                                stroke="#3b82f6"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            );
                          })()}
                        </svg>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* 收藏的参考答案 */}
                {favoriteRecords.length > 0 && (
                  <Card className="lg:col-span-2">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Star className="h-5 w-5" />
                        收藏的参考答案
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {favoriteRecords.slice(0, 5).map((fav) => (
                          <div key={fav.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{fav.projectName || '未命名项目'}</p>
                              <p className="text-xs text-gray-500">
                                {TRAINING_TYPES.find(t => t.id === fav.trainingType)?.name || fav.trainingType}
                              </p>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setViewingFavorite(fav);
                                setActiveTab('view');
                              }}
                            >
                              查看
                            </Button>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
        </main>
      </div>
    );
  }
