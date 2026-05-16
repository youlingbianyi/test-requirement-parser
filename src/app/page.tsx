'use client';

import { useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  FileDown
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { AVAILABLE_MODELS, getModelConfig, getCostLevelText, getSpeedLevelText, type ModelConfig } from '@/lib/models';
import { exportToExcel, exportToXMind, exportToPDF, copyToClipboard } from '@/lib/export-utils';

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
}

export default function Home() {
  const [documentFiles, setDocumentFiles] = useState<UploadedFile[]>([]);
  const [imageFiles, setImageFiles] = useState<UploadedFile[]>([]);
  const [selectedModels, setSelectedModels] = useState<string[]>(['doubao-seed-2-0-pro-260215']);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [modelResults, setModelResults] = useState<ModelResult[]>([]);
  const [error, setError] = useState<string>('');
  const [copied, setCopied] = useState<string | null>(null);

  // 处理文档上传（支持多文件）
  const handleDocumentUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validExtensions = /\.(pdf|doc|docx|txt|md|markdown|zip|rar|7z)$/i;
    const validFiles: UploadedFile[] = [];
    const invalidFiles: string[] = [];

    files.forEach(file => {
      if (validExtensions.test(file.name)) {
        const isArchive = /\.(zip|rar|7z)$/i.test(file.name);
        validFiles.push({ file, type: 'document', isArchive });
      } else {
        invalidFiles.push(file.name);
      }
    });

    if (invalidFiles.length > 0) {
      setError(`以下文件格式不支持: ${invalidFiles.join(', ')}`);
    } else {
      setError('');
    }

    setDocumentFiles(prev => [...prev, ...validFiles]);
    e.target.value = '';
  }, []);

  // 处理图片上传（支持多文件和压缩包）
  const handleImageUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validFiles: UploadedFile[] = [];
    const invalidFiles: string[] = [];

    files.forEach(file => {
      if (file.type.startsWith('image/')) {
        validFiles.push({
          file,
          preview: URL.createObjectURL(file),
          type: 'image'
        });
      } else if (/\.(zip|rar|7z)$/i.test(file.name)) {
        validFiles.push({
          file,
          type: 'image',
          isArchive: true
        });
      } else {
        invalidFiles.push(file.name);
      }
    });

    if (invalidFiles.length > 0) {
      setError(`以下文件格式不支持: ${invalidFiles.join(', ')}`);
    } else {
      setError('');
    }

    setImageFiles(prev => [...prev, ...validFiles]);
    e.target.value = '';
  }, []);

  // 移除文档
  const removeDocument = useCallback((index: number) => {
    setDocumentFiles(prev => {
      const newFiles = [...prev];
      newFiles.splice(index, 1);
      return newFiles;
    });
  }, []);

  // 移除图片
  const removeImage = useCallback((index: number) => {
    setImageFiles(prev => {
      const newFiles = [...prev];
      if (newFiles[index].preview) {
        URL.revokeObjectURL(newFiles[index].preview!);
      }
      newFiles.splice(index, 1);
      return newFiles;
    });
  }, []);

  // 清空所有文档
  const clearDocuments = useCallback(() => {
    setDocumentFiles([]);
  }, []);

  // 清空所有图片
  const clearImages = useCallback(() => {
    imageFiles.forEach(img => {
      if (img.preview) URL.revokeObjectURL(img.preview);
    });
    setImageFiles([]);
  }, [imageFiles]);

  // 切换模型选择
  const toggleModel = useCallback((modelId: string) => {
    setSelectedModels(prev => {
      if (prev.includes(modelId)) {
        return prev.filter(id => id !== modelId);
      } else {
        return [...prev, modelId];
      }
    });
  }, []);

  // 确定测试模式
  const getTestMode = useCallback(() => {
    const hasDocuments = documentFiles.length > 0;
    const hasImages = imageFiles.length > 0;
    
    if (hasDocuments && hasImages) return 'UI+接口混合测试';
    if (hasDocuments) return '纯接口测试';
    if (hasImages) return '纯UI功能测试';
    return '通用默认模式';
  }, [documentFiles, imageFiles]);

  // 开始分析
  const startAnalysis = useCallback(async () => {
    if (documentFiles.length === 0 && imageFiles.length === 0) {
      setError('请至少上传一个文件（文档或图片）');
      return;
    }

    if (selectedModels.length === 0) {
      setError('请至少选择一个模型');
      return;
    }

    setIsAnalyzing(true);
    setProgress(0);
    setProgressText('准备分析...');
    setError('');
    
    // 初始化所有模型的结果
    const initialResults: ModelResult[] = selectedModels.map(modelId => ({
      modelId,
      modelName: getModelConfig(modelId)?.name || modelId,
      content: '',
      status: 'pending'
    }));
    setModelResults(initialResults);

    try {
      const formData = new FormData();
      
      documentFiles.forEach((doc, index) => {
        formData.append(`document_${index}`, doc.file);
      });
      formData.append('documentCount', documentFiles.length.toString());
      
      imageFiles.forEach((img, index) => {
        formData.append(`image_${index}`, img.file);
      });
      formData.append('imageCount', imageFiles.length.toString());
      formData.append('models', JSON.stringify(selectedModels));

      setProgressText('上传文件中...');
      setProgress(5);

      const uploadResponse = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!uploadResponse.ok) {
        const errData = await uploadResponse.json();
        throw new Error(errData.details || '文件上传失败');
      }

      const uploadData = await uploadResponse.json();
      setProgress(20);
      setProgressText('解析文档内容...');

      // 并行调用多个模型分析
      setProgress(30);
      setProgressText('AI 正在生成测试用例...');

      // 为每个选中的模型发起并行请求
      const analysisPromises = selectedModels.map(async (modelId, index) => {
        // 更新状态为streaming
        setModelResults(prev => prev.map(r => 
          r.modelId === modelId ? { ...r, status: 'streaming' } : r
        ));

        try {
          const analyzeResponse = await fetch('/api/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              documentUrls: uploadData.documentUrls,
              imageUrls: uploadData.imageUrls,
              testMode: getTestMode(),
              modelId: modelId,
            }),
          });

          if (!analyzeResponse.ok) {
            throw new Error('分析失败');
          }

          // 流式读取
          const reader = analyzeResponse.body?.getReader();
          const decoder = new TextDecoder();
          let result = '';

          if (reader) {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              
              const chunk = decoder.decode(value, { stream: true });
              result += chunk;
              
              // 更新对应模型的结果
              setModelResults(prev => prev.map(r => 
                r.modelId === modelId ? { ...r, content: result } : r
              ));
              
              // 更新总进度
              setProgress(30 + (index + 1) / selectedModels.length * 65);
            }
          }

          // 标记完成
          setModelResults(prev => prev.map(r => 
            r.modelId === modelId ? { ...r, status: 'completed' } : r
          ));

        } catch (err) {
          setModelResults(prev => prev.map(r => 
            r.modelId === modelId ? { 
              ...r, 
              status: 'error', 
              error: err instanceof Error ? err.message : '分析失败' 
            } : r
          ));
        }
      });

      await Promise.all(analysisPromises);
      setProgress(100);
      setProgressText('分析完成！');

    } catch (err) {
      setError(err instanceof Error ? err.message : '分析过程中发生错误');
    } finally {
      setIsAnalyzing(false);
    }
  }, [documentFiles, imageFiles, selectedModels, getTestMode]);

  // 复制结果
  const copyResult = useCallback(async (modelId: string, content: string) => {
    const success = await copyToClipboard(content);
    if (success) {
      setCopied(modelId);
      setTimeout(() => setCopied(null), 2000);
    }
  }, []);

  // 导出Excel
  const handleExportExcel = useCallback((modelName: string, content: string) => {
    exportToExcel(content, modelName, getTestMode());
  }, [getTestMode]);

  // 导出XMind思维导图
  const handleExportXMind = useCallback((modelName: string, content: string) => {
    exportToXMind(content, modelName, getTestMode());
  }, [getTestMode]);

  // 导出PDF
  const handleExportPDF = useCallback(async (modelName: string, reportId: string) => {
    await exportToPDF(reportId, modelName);
  }, []);

  // 导出Markdown
  const handleExportMarkdown = useCallback((modelName: string, content: string) => {
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `测试需求分析报告_${modelName}_${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  // 格式化文件大小
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <div className="container mx-auto px-4 py-6 max-w-7xl">
        {/* 标题区域 */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">
            测试需求解析引擎
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm">
            上传需求文档或UI原型图，多模型AI对比生成完整测试用例
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {/* 左侧：上传区域 + 模型选择 */}
          <div className="xl:col-span-1 space-y-4">
            {/* 文档上传区 */}
            <Card className="border-2 border-dashed border-slate-200 dark:border-slate-700">
              <CardHeader className="py-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <FileText className="w-4 h-4 text-primary" />
                    需求/接口文档
                  </CardTitle>
                  {documentFiles.length > 0 && (
                    <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={clearDocuments}>
                      清空
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                {documentFiles.length > 0 && (
                  <div className="space-y-1 mb-2 max-h-24 overflow-auto">
                    {documentFiles.map((doc, index) => (
                      <div key={index} className="flex items-center justify-between p-1.5 bg-primary/5 rounded text-xs">
                        <div className="flex items-center gap-1 flex-1 min-w-0">
                          {doc.isArchive ? <FileArchive className="w-3 h-3 text-amber-600" /> : <FileCheck className="w-3 h-3 text-green-600" />}
                          <span className="truncate">{doc.file.name}</span>
                          <span className="text-slate-400">({formatFileSize(doc.file.size)})</span>
                        </div>
                        <Button variant="ghost" size="sm" className="h-5 w-5 p-0" onClick={() => removeDocument(index)}>
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
                <label className="flex flex-col items-center justify-center py-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg transition-colors">
                  <Upload className="w-6 h-6 text-slate-400 mb-1" />
                  <span className="text-xs text-slate-600">点击选择文档（支持多选/压缩包）</span>
                  <input type="file" className="hidden" accept=".pdf,.doc,.docx,.txt,.md,.markdown,.zip,.rar,.7z" multiple onChange={handleDocumentUpload} />
                </label>
              </CardContent>
            </Card>

            {/* 图片上传区 */}
            <Card className="border-2 border-dashed border-slate-200 dark:border-slate-700">
              <CardHeader className="py-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ImageIcon className="w-4 h-4 text-primary" />
                    UI原型图
                  </CardTitle>
                  {imageFiles.length > 0 && (
                    <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={clearImages}>清空</Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                {imageFiles.length > 0 && (
                  <div className="grid grid-cols-4 gap-1 mb-2 max-h-20 overflow-auto">
                    {imageFiles.map((img, index) => (
                      <div key={index} className="relative group">
                        {img.isArchive ? (
                          <div className="w-full h-12 bg-amber-50 dark:bg-amber-900/20 rounded flex items-center justify-center">
                            <FileArchive className="w-4 h-4 text-amber-600" />
                          </div>
                        ) : (
                          <img src={img.preview} alt="" className="w-full h-12 object-cover rounded" />
                        )}
                        <button onClick={() => removeImage(index)} className="absolute -top-0.5 -right-0.5 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <X className="w-2 h-2" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <label className="flex flex-col items-center justify-center py-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg transition-colors">
                  <Upload className="w-6 h-6 text-slate-400 mb-1" />
                  <span className="text-xs text-slate-600">点击添加图片（支持多选/压缩包）</span>
                  <input type="file" className="hidden" accept="image/*,.zip,.rar,.7z" multiple onChange={handleImageUpload} />
                </label>
              </CardContent>
            </Card>

            {/* 模型选择区 */}
            <Card>
              <CardHeader className="py-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Brain className="w-4 h-4 text-primary" />
                  选择分析模型
                  <Badge variant="secondary" className="text-xs">已选 {selectedModels.length} 个</Badge>
                </CardTitle>
                <CardDescription className="text-xs">勾选多个模型可对比生成不同风格的报告</CardDescription>
              </CardHeader>
              <CardContent className="pt-0 space-y-2 max-h-64 overflow-auto">
                {AVAILABLE_MODELS.map((model) => (
                  <div
                    key={model.id}
                    className={`p-2 rounded-lg border transition-all cursor-pointer ${
                      selectedModels.includes(model.id) 
                        ? 'border-primary bg-primary/5' 
                        : 'border-slate-200 dark:border-slate-700 hover:border-primary/50'
                    }`}
                    onClick={() => toggleModel(model.id)}
                  >
                    <div className="flex items-start gap-2">
                      <Checkbox 
                        checked={selectedModels.includes(model.id)} 
                        onCheckedChange={() => toggleModel(model.id)}
                        className="mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1 flex-wrap">
                          <span className="font-medium text-sm">{model.name}</span>
                          {model.recommended && (
                            <Badge variant="default" className="text-[10px] px-1 py-0 h-4">
                              <Star className="w-2 h-2 mr-0.5" />推荐
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500">
                          <span>{model.provider}</span>
                          <span>•</span>
                          <span>{model.contextWindow}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <Badge variant="outline" className="text-[10px] px-1 py-0 h-4">
                            <DollarSign className="w-2 h-2 mr-0.5" />{getCostLevelText(model.costLevel)}
                          </Badge>
                          <Badge variant="outline" className="text-[10px] px-1 py-0 h-4">
                            <Zap className="w-2 h-2 mr-0.5" />{getSpeedLevelText(model.speedLevel)}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap gap-0.5 mt-1">
                          {model.features.slice(0, 3).map((f, i) => (
                            <Badge key={i} variant="secondary" className="text-[10px] px-1 py-0 h-4">{f}</Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* 分析按钮 */}
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="text-xs text-slate-600">测试模式</p>
                    <div className="flex items-center gap-1">
                      <Badge variant="secondary" className="text-xs">{getTestMode()}</Badge>
                      <span className="text-[10px] text-slate-400">
                        ({documentFiles.length} 文档, {imageFiles.length} 图片)
                      </span>
                    </div>
                  </div>
                  <Button 
                    onClick={startAnalysis} 
                    disabled={isAnalyzing || (documentFiles.length === 0 && imageFiles.length === 0) || selectedModels.length === 0}
                    size="sm"
                  >
                    {isAnalyzing ? (
                      <><Loader2 className="w-3 h-3 mr-1 animate-spin" />分析中</>
                    ) : (
                      <><FileCheck className="w-3 h-3 mr-1" />开始分析</>
                    )}
                  </Button>
                </div>

                {isAnalyzing && (
                  <div>
                    <div className="flex justify-between text-[10px] text-slate-600 mb-1">
                      <span>{progressText}</span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-1.5" />
                  </div>
                )}

                {error && (
                  <div className="mt-2 p-2 bg-red-50 dark:bg-red-900/20 text-red-600 text-xs rounded flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {error}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* 右侧：结果展示 */}
          <div className="xl:col-span-2">
            <Card className="min-h-[600px]">
              <CardHeader className="py-3">
                <CardTitle className="text-base">测试需求分析报告</CardTitle>
                <CardDescription className="text-xs">
                  {modelResults.length > 0 
                    ? `${modelResults.filter(r => r.status === 'completed').length}/${modelResults.length} 个模型已完成`
                    : '上传文件并选择模型后，报告将在此处展示'
                  }
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                {modelResults.length > 0 ? (
                  <Tabs defaultValue={modelResults[0]?.modelId} className="w-full">
                    <TabsList className="w-full justify-start overflow-x-auto h-auto">
                      {modelResults.map((result) => (
                        <TabsTrigger key={result.modelId} value={result.modelId} className="flex items-center gap-1 text-xs">
                          {result.status === 'streaming' && <Loader2 className="w-3 h-3 animate-spin" />}
                          {result.status === 'completed' && <CheckCircle className="w-3 h-3 text-green-600" />}
                          {result.status === 'error' && <AlertCircle className="w-3 h-3 text-red-500" />}
                          {result.modelName}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                    {modelResults.map((result) => (
                      <TabsContent key={result.modelId} value={result.modelId} className="mt-2">
                        {result.status === 'pending' && (
                          <div className="flex items-center justify-center h-64 text-slate-400">
                            <Loader2 className="w-6 h-6 animate-spin mr-2" />
                            等待分析...
                          </div>
                        )}
                        {result.status === 'streaming' && !result.content && (
                          <div className="flex items-center justify-center h-64 text-slate-400">
                            <Loader2 className="w-6 h-6 animate-spin mr-2" />
                            正在生成...
                          </div>
                        )}
                        {result.status === 'error' && (
                          <div className="flex items-center justify-center h-64 text-red-500">
                            <AlertCircle className="w-6 h-6 mr-2" />
                            {result.error || '分析失败'}
                          </div>
                        )}
                        {(result.status === 'completed' || result.status === 'streaming') && result.content && (
                          <>
                            {/* 操作按钮区 */}
                            <div className="flex flex-wrap gap-1 mb-2">
                              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => copyResult(result.modelId, result.content)}>
                                {copied === result.modelId ? <CheckCircle className="w-3 h-3 mr-1 text-green-600" /> : <Copy className="w-3 h-3 mr-1" />}
                                {copied === result.modelId ? '已复制' : '复制'}
                              </Button>
                              <Button variant="outline" size="sm" className="h-7 text-xs bg-green-50 hover:bg-green-100 text-green-700 border-green-200" onClick={() => handleExportExcel(result.modelName, result.content)}>
                                <FileSpreadsheet className="w-3 h-3 mr-1" />Excel
                              </Button>
                              <Button variant="outline" size="sm" className="h-7 text-xs bg-orange-50 hover:bg-orange-100 text-orange-700 border-orange-200" onClick={() => handleExportXMind(result.modelName, result.content)}>
                                <FileImage className="w-3 h-3 mr-1" />思维导图
                              </Button>
                              <Button variant="outline" size="sm" className="h-7 text-xs bg-red-50 hover:bg-red-100 text-red-700 border-red-200" onClick={() => handleExportPDF(result.modelName, `report-${result.modelId}`)}>
                                <FileDown className="w-3 h-3 mr-1" />PDF
                              </Button>
                              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => handleExportMarkdown(result.modelName, result.content)}>
                                <Download className="w-3 h-3 mr-1" />MD
                              </Button>
                            </div>
                            
                            {/* 优先级图例 */}
                            <div className="flex items-center gap-2 mb-2 p-2 bg-slate-50 dark:bg-slate-800 rounded text-xs">
                              <span className="text-slate-500">用例优先级：</span>
                              <Badge className="bg-red-500 text-white text-[10px]">P0 核心</Badge>
                              <Badge className="bg-orange-500 text-white text-[10px]">P1 重要</Badge>
                              <Badge className="bg-yellow-500 text-white text-[10px]">P2 一般</Badge>
                              <Badge className="bg-slate-400 text-white text-[10px]">P3 低频</Badge>
                            </div>
                            
                            {/* 报告内容 */}
                            <div id={`report-${result.modelId}`} className="prose prose-slate dark:prose-invert max-w-none text-xs overflow-auto max-h-[420px] border rounded-lg p-3">
                              <ReactMarkdown
                                components={{
                                  // 为优先级标签添加样式
                                  code: ({ children, className }) => {
                                    const text = String(children);
                                    if (text === 'P0') return <Badge className="bg-red-500 text-white text-[10px] mx-0.5">P0</Badge>;
                                    if (text === 'P1') return <Badge className="bg-orange-500 text-white text-[10px] mx-0.5">P1</Badge>;
                                    if (text === 'P2') return <Badge className="bg-yellow-500 text-white text-[10px] mx-0.5">P2</Badge>;
                                    if (text === 'P3') return <Badge className="bg-slate-400 text-white text-[10px] mx-0.5">P3</Badge>;
                                    return <code className={className}>{children}</code>;
                                  }
                                }}
                              >
                                {result.content}
                              </ReactMarkdown>
                            </div>
                          </>
                        )}
                      </TabsContent>
                    ))}
                  </Tabs>
                ) : (
                  <div className="flex flex-col items-center justify-center h-[450px] text-slate-400">
                    <FileText className="w-12 h-12 mb-2 opacity-50" />
                    <p className="text-sm">上传文件并选择模型后</p>
                    <p className="text-sm">测试需求分析报告将在此处展示</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
