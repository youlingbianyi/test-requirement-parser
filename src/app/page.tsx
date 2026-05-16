'use client';

import { useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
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
  FileArchive
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface UploadedFile {
  file: File;
  preview?: string;
  type: 'document' | 'image';
  isArchive?: boolean; // 是否是压缩包
}

export default function Home() {
  const [documentFiles, setDocumentFiles] = useState<UploadedFile[]>([]);
  const [imageFiles, setImageFiles] = useState<UploadedFile[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [analysisResult, setAnalysisResult] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [copied, setCopied] = useState(false);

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
    // 重置 input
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
    // 重置 input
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

    setIsAnalyzing(true);
    setProgress(0);
    setProgressText('准备分析...');
    setError('');
    setAnalysisResult('');

    try {
      const formData = new FormData();
      
      // 上传多个文档
      documentFiles.forEach((doc, index) => {
        formData.append(`document_${index}`, doc.file);
      });
      formData.append('documentCount', documentFiles.length.toString());
      
      // 上传多个图片/压缩包
      imageFiles.forEach((img, index) => {
        formData.append(`image_${index}`, img.file);
      });
      formData.append('imageCount', imageFiles.length.toString());

      // 模拟进度更新
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) return prev;
          return prev + Math.random() * 8;
        });
      }, 500);

      // 第一步：上传文件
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
      setProgress(30);
      setProgressText('解析文档内容...');

      // 第二步：分析
      const analyzeResponse = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          documentUrls: uploadData.documentUrls,
          imageUrls: uploadData.imageUrls,
          testMode: getTestMode(),
        }),
      });

      clearInterval(progressInterval);

      if (!analyzeResponse.ok) {
        throw new Error('分析失败');
      }

      // 流式读取分析结果
      setProgress(50);
      setProgressText('AI 正在生成测试用例...');

      const reader = analyzeResponse.body?.getReader();
      const decoder = new TextDecoder();
      let result = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const chunk = decoder.decode(value, { stream: true });
          result += chunk;
          setAnalysisResult(result);
          setProgress(50 + Math.min(result.length / 50, 48));
        }
      }

      setProgress(100);
      setProgressText('分析完成！');

    } catch (err) {
      setError(err instanceof Error ? err.message : '分析过程中发生错误');
    } finally {
      setIsAnalyzing(false);
    }
  }, [documentFiles, imageFiles, getTestMode]);

  // 复制结果
  const copyResult = useCallback(async () => {
    await navigator.clipboard.writeText(analysisResult);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [analysisResult]);

  // 导出结果
  const exportResult = useCallback(() => {
    const blob = new Blob([analysisResult], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `测试需求分析报告_${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }, [analysisResult]);

  // 格式化文件大小
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* 标题区域 */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
            测试需求解析引擎
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            上传需求文档或UI原型图，AI自动生成完整测试用例
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 左侧：上传区域 */}
          <div className="space-y-6">
            {/* 文档上传区 - 支持多文件 */}
            <Card className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-primary/50 transition-colors">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-primary" />
                      需求/接口文档
                    </CardTitle>
                    <CardDescription>
                      支持 PDF、Word、TXT、Markdown，可上传多个文件或压缩包
                    </CardDescription>
                  </div>
                  {documentFiles.length > 0 && (
                    <Button variant="ghost" size="sm" onClick={clearDocuments}>
                      清空
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {documentFiles.length > 0 && (
                  <div className="space-y-2 mb-4">
                    {documentFiles.map((doc, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-primary/5 rounded-lg">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          {doc.isArchive ? (
                            <FileArchive className="w-4 h-4 text-amber-600 flex-shrink-0" />
                          ) : (
                            <FileCheck className="w-4 h-4 text-green-600 flex-shrink-0" />
                          )}
                          <span className="text-sm font-medium truncate">{doc.file.name}</span>
                          <span className="text-xs text-slate-400 flex-shrink-0">
                            ({formatFileSize(doc.file.size)})
                          </span>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => removeDocument(index)}>
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
                <label className="flex flex-col items-center justify-center py-6 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg transition-colors">
                  <Upload className="w-8 h-8 text-slate-400 mb-2" />
                  <span className="text-sm text-slate-600 dark:text-slate-400">
                    点击选择文档（支持多选）
                  </span>
                  <span className="text-xs text-slate-400 mt-1">
                    PDF、Word、TXT、Markdown、ZIP压缩包
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    accept=".pdf,.doc,.docx,.txt,.md,.markdown,.zip,.rar,.7z"
                    multiple
                    onChange={handleDocumentUpload}
                  />
                </label>
              </CardContent>
            </Card>

            {/* 图片上传区 - 支持多文件和压缩包 */}
            <Card className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-primary/50 transition-colors">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <ImageIcon className="w-5 h-5 text-primary" />
                      UI原型图
                    </CardTitle>
                    <CardDescription>
                      支持 PNG、JPG、JPEG，可上传多张图片或压缩包
                    </CardDescription>
                  </div>
                  {imageFiles.length > 0 && (
                    <Button variant="ghost" size="sm" onClick={clearImages}>
                      清空
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {imageFiles.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {imageFiles.map((img, index) => (
                      <div key={index} className="relative group">
                        {img.isArchive ? (
                          <div className="w-full h-24 bg-amber-50 dark:bg-amber-900/20 rounded-lg flex flex-col items-center justify-center">
                            <FileArchive className="w-8 h-8 text-amber-600" />
                            <span className="text-xs text-amber-600 mt-1 truncate w-full text-center px-1">
                              {img.file.name}
                            </span>
                          </div>
                        ) : (
                          <img
                            src={img.preview}
                            alt={`原型图 ${index + 1}`}
                            className="w-full h-24 object-cover rounded-lg"
                          />
                        )}
                        <button
                          onClick={() => removeImage(index)}
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <label className="flex flex-col items-center justify-center py-6 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg transition-colors">
                  <Upload className="w-8 h-8 text-slate-400 mb-2" />
                  <span className="text-sm text-slate-600 dark:text-slate-400">
                    点击添加原型图（支持多选）
                  </span>
                  <span className="text-xs text-slate-400 mt-1">
                    PNG、JPG、JPEG、ZIP压缩包
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*,.zip,.rar,.7z"
                    multiple
                    onChange={handleImageUpload}
                  />
                </label>
              </CardContent>
            </Card>

            {/* 测试模式显示 */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">当前测试模式</p>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-base px-4 py-1">
                        {getTestMode()}
                      </Badge>
                      <span className="text-xs text-slate-500">
                        ({documentFiles.length} 文档, {imageFiles.length} 图片)
                      </span>
                    </div>
                  </div>
                  <Button 
                    onClick={startAnalysis} 
                    disabled={isAnalyzing || (documentFiles.length === 0 && imageFiles.length === 0)}
                    className="min-w-[120px]"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        分析中
                      </>
                    ) : (
                      <>
                        <FileCheck className="w-4 h-4 mr-2" />
                        开始分析
                      </>
                    )}
                  </Button>
                </div>

                {/* 进度条 */}
                {isAnalyzing && (
                  <div className="mt-4">
                    <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400 mb-1">
                      <span>{progressText}</span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>
                )}

                {/* 错误提示 */}
                {error && (
                  <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span className="text-sm">{error}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* 右侧：结果展示 */}
          <div className="lg:sticky lg:top-8 lg:self-start">
            <Card className="h-full min-h-[600px]">
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <CardTitle>测试需求分析报告</CardTitle>
                {analysisResult && (
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={copyResult}>
                      {copied ? (
                        <CheckCircle className="w-4 h-4 mr-1 text-green-600" />
                      ) : (
                        <Copy className="w-4 h-4 mr-1" />
                      )}
                      {copied ? '已复制' : '复制'}
                    </Button>
                    <Button variant="outline" size="sm" onClick={exportResult}>
                      <Download className="w-4 h-4 mr-1" />
                      导出
                    </Button>
                  </div>
                )}
              </CardHeader>
              <CardContent>
                {analysisResult ? (
                  <div className="prose prose-slate dark:prose-invert max-w-none text-sm overflow-auto max-h-[500px]">
                    <ReactMarkdown>{analysisResult}</ReactMarkdown>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-[400px] text-slate-400">
                    <FileText className="w-16 h-16 mb-4 opacity-50" />
                    <p>上传文件并点击"开始分析"后</p>
                    <p>测试需求分析报告将在此处展示</p>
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
