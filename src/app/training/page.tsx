'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  BookOpen,
  Trophy,
  Target,
  FileText,
  Upload,
  History,
  ChevronRight,
  CheckCircle,
  XCircle,
  Lightbulb,
  TrendingUp,
  Award,
  Clock,
  Trash2,
  PlayCircle,
  BarChart3,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import {
  ReportRecord,
  TrainingRecord,
  UserProfile,
  TrainingScore,
  getAllReports,
  getAllTrainingRecords,
  getUserProfile,
  saveTrainingRecord,
  deleteTrainingRecord,
  updateProfileFromTraining,
  getTrainingStats,
} from '@/lib/db';

// 训练类型配置
type TrainingTypeId = 'requirement_analysis' | 'test_point' | 'test_case' | 'review';

const TRAINING_TYPES: Array<{
  id: TrainingTypeId;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}> = [
  {
    id: 'requirement_analysis',
    name: '需求分析训练',
    description: '提取核心业务、功能范围、接口逻辑',
    icon: FileText,
    color: 'text-blue-500',
  },
  {
    id: 'test_point',
    name: '测试点编写训练',
    description: '覆盖功能、边界、异常、非功能测试点',
    icon: Target,
    color: 'text-green-500',
  },
  {
    id: 'test_case',
    name: '用例编写训练',
    description: '编写规范的测试用例',
    icon: BookOpen,
    color: 'text-purple-500',
  },
  {
    id: 'review',
    name: '评审应对训练',
    description: '模拟评审会议，练习回答问题',
    icon: Trophy,
    color: 'text-orange-500',
  },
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
  
  // 训练状态
  const [selectedSource, setSelectedSource] = useState<'history' | 'upload'>('history');
  const [selectedReport, setSelectedReport] = useState<ReportRecord | null>(null);
  const [selectedTrainingType, setSelectedTrainingType] = useState<'requirement_analysis' | 'test_point' | 'test_case' | 'review' | ''>('');
  const [userAnswer, setUserAnswer] = useState('');
  const [referenceAnswer, setReferenceAnswer] = useState('');
  const [evaluation, setEvaluation] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [trainingPhase, setTrainingPhase] = useState<'select' | 'answer' | 'evaluate'>('select');

  // 加载数据
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [reports, trainings, profile, stats] = await Promise.all([
        getAllReports(),
        getAllTrainingRecords(),
        getUserProfile(),
        getTrainingStats(),
      ]);
      setHistoryReports(reports);
      setTrainingRecords(trainings);
      setUserProfile(profile);
      setTrainingStats(stats);
    } catch (error) {
      console.error('加载数据失败:', error);
    }
  };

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

      if (!response.ok) {
        throw new Error('生成失败');
      }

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
    if (!userAnswer.trim()) {
      alert('请先完成作答');
      return;
    }

    setIsEvaluating(true);
    setEvaluation('');
    
    try {
      const response = await fetch('/api/training/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userAnswer,
          referenceAnswer,
          trainingType: selectedTrainingType,
        }),
      });

      if (!response.ok) {
        throw new Error('评估失败');
      }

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

      // 构建评分维度
      const scores: TrainingScore[] = [
        { dimension: selectedTrainingType, dimensionName: '综合能力', score: totalScore, maxScore: 100, weight: 1 },
      ];

      // 保存训练记录
      await saveTrainingRecord({
        sourceType: selectedSource,
        sourceReportId: selectedReport?.id,
        projectName: selectedReport?.projectName,
        trainingType: selectedTrainingType as 'requirement_analysis' | 'test_point' | 'test_case' | 'review',
        trainingTypeName: TRAINING_TYPES.find(t => t.id === selectedTrainingType)?.name || '',
        documentNames: selectedReport?.documentNames || [],
        imageNames: selectedReport?.imageNames || [],
        documentUrls: selectedReport?.documentUrls,
        imageUrls: selectedReport?.imageUrls,
        referenceContent: referenceAnswer,
        userAnswer,
        aiEvaluation: fullEvaluation,
        scores,
        totalScore,
      });

      // 更新用户能力
      await updateProfileFromTraining(selectedTrainingType, scores);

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
  const resetTraining = () => {
    setSelectedReport(null);
    setSelectedTrainingType('');
    setUserAnswer('');
    setReferenceAnswer('');
    setEvaluation('');
    setTrainingPhase('select');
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
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="start">
              <PlayCircle className="h-4 w-4 mr-2" />
              开始训练
            </TabsTrigger>
            <TabsTrigger value="history">
              <History className="h-4 w-4 mr-2" />
              训练记录
            </TabsTrigger>
            <TabsTrigger value="profile">
              <BarChart3 className="h-4 w-4 mr-2" />
              能力档案
            </TabsTrigger>
          </TabsList>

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
                        <Badge variant="secondary" className="ml-auto">
                          {historyReports.length}
                        </Badge>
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
                                  selectedReport?.id === report.id
                                    ? 'border-blue-500 bg-blue-50'
                                    : 'hover:bg-gray-50'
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
                          selectedTrainingType === type.id
                            ? 'border-blue-500 bg-blue-50'
                            : 'hover:bg-gray-50'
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
                    <>
                      <span className="animate-spin mr-2">⏳</span>
                      准备中...
                    </>
                  ) : (
                    <>
                      <PlayCircle className="h-4 w-4 mr-2" />
                      开始训练
                    </>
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
                        <CardTitle>
                          {TRAINING_TYPES.find(t => t.id === selectedTrainingType)?.name}
                        </CardTitle>
                        <Badge variant="outline">
                          {selectedReport?.projectName || '新文档'}
                        </Badge>
                      </div>
                      <CardDescription>请根据需求文档完成作答，提交后将获得AI评估</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <h4 className="font-medium mb-2 flex items-center gap-2">
                          <FileText className="h-4 w-4" />
                          需求文档
                        </h4>
                        <ScrollArea className="h-[200px] border rounded-lg p-3 bg-gray-50">
                          <div className="text-sm whitespace-pre-wrap">
                            {selectedReport?.reportContent?.slice(0, 2000) || '无文档内容'}
                          </div>
                        </ScrollArea>
                      </div>
                      <Separator />
                      <div>
                        <h4 className="font-medium mb-2 flex items-center gap-2">
                          <Edit3 className="h-4 w-4" />
                          你的作答
                        </h4>
                        <Textarea
                          value={userAnswer}
                          onChange={(e) => setUserAnswer(e.target.value)}
                          placeholder="请在此输入你的答案..."
                          className="min-h-[200px]"
                        />
                      </div>
                      <div className="flex gap-3">
                        <Button
                          onClick={submitAndEvaluate}
                          disabled={isEvaluating || !userAnswer.trim()}
                        >
                          {isEvaluating ? (
                            <>
                              <span className="animate-spin mr-2">⏳</span>
                              评估中...
                            </>
                          ) : (
                            <>
                              <CheckCircle className="h-4 w-4 mr-2" />
                              提交并评估
                            </>
                          )}
                        </Button>
                        <Button variant="outline" onClick={resetTraining}>
                          重新选择
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {trainingPhase === 'evaluate' && (
                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle>AI评估报告</CardTitle>
                        <Button onClick={resetTraining}>
                          <ChevronRight className="h-4 w-4 mr-2" />
                          继续训练
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <Tabs defaultValue="evaluation">
                        <TabsList className="mb-4">
                          <TabsTrigger value="evaluation">
                            <Target className="h-4 w-4 mr-2" />
                            AI评估
                          </TabsTrigger>
                          <TabsTrigger value="reference">
                            <FileText className="h-4 w-4 mr-2" />
                            参考答案
                          </TabsTrigger>
                          <TabsTrigger value="myanswer">
                            <BookOpen className="h-4 w-4 mr-2" />
                            我的作答
                          </TabsTrigger>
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
                              {userAnswer}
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
                        <div
                          key={record.id}
                          className="p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                        >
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
                                  <AlertDialogDescription>
                                    确定要删除这条训练记录吗？此操作无法撤销。
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>取消</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleDeleteTraining(record.id)}>
                                    删除
                                  </AlertDialogAction>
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
              {/* 左侧：总览 */}
              <div className="space-y-4">
                <Card>
                  <CardHeader className="text-center">
                    <div className="h-20 w-20 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center mx-auto mb-4">
                      <Award className="h-10 w-10 text-white" />
                    </div>
                    <CardTitle className="text-2xl">
                      Lv.{userProfile?.level || 1} {getLevelName(userProfile?.level || 1)}
                    </CardTitle>
                    <CardDescription>
                      累计训练 {userProfile?.totalTrainings || 0} 次
                    </CardDescription>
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

              {/* 右侧：能力维度 */}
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
                          { key: 'nonFunctional', name: '非功能测试', icon: Shield, color: 'bg-orange-500' },
                          { key: 'riskIdentification', name: '风险识别', icon: AlertTriangle, color: 'bg-red-500' },
                        ].map((dim) => (
                          <div key={dim.key} className="space-y-2">
                            <div className="flex justify-between items-center">
                              <div className="flex items-center gap-2">
                                <dim.icon className="h-4 w-4 text-gray-600" />
                                <span className="font-medium">{dim.name}</span>
                              </div>
                              <span className="font-bold">{userProfile.dimensions[dim.key as keyof typeof userProfile.dimensions]}</span>
                            </div>
                            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${dim.color} transition-all`}
                                style={{ width: `${userProfile.dimensions[dim.key as keyof typeof userProfile.dimensions]}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-12 text-gray-500">
                        <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-30" />
                        <p>完成训练后即可查看能力档案</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

// 缺失的图标导入
function Edit3(props: React.ComponentProps<typeof FileText>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function Shield(props: React.ComponentProps<typeof FileText>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

function AlertTriangle(props: React.ComponentProps<typeof FileText>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}
