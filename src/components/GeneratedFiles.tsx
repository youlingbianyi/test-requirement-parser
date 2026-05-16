'use client';

import React, { useState } from 'react';
import {
  FileText,
  FileSpreadsheet,
  Download,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  Table,
  FileDown,
  FileImage,
  Copy,
  CheckCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import ReactMarkdown from 'react-markdown';
import { exportToExcel, exportToXMind, exportToPDF } from '@/lib/export-utils';
import { extractTestCasesFromReport } from '@/lib/report-parser';
import type { TestCase } from '@/lib/report-parser';

interface GeneratedFile {
  type: 'report' | 'testcase';
  name: string;
  content: string;
  testCases?: TestCase[];
}

interface GeneratedFilesProps {
  files: GeneratedFile[];
  projectName: string;
  modelName: string;
  testMode?: string;
  onCopy?: (content: string) => void;
}

/**
 * 下载 Markdown 文件
 */
function downloadMarkdown(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function GeneratedFiles({ 
  files, 
  projectName, 
  modelName, 
  testMode = '分析模式',
  onCopy 
}: GeneratedFilesProps) {
  const [expandedFile, setExpandedFile] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<GeneratedFile | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = (content: string) => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    onCopy?.(content);
  };

  const handleExportExcel = (file: GeneratedFile) => {
    exportToExcel(file.content, modelName, testMode);
  };

  const handleExportXMind = (file: GeneratedFile) => {
    exportToXMind(file.content, modelName, testMode);
  };

  const handleExportPDF = (file: GeneratedFile) => {
    exportToPDF(file.content, projectName || '测试报告');
  };

  const handleExportMD = (file: GeneratedFile) => {
    downloadMarkdown(file.content, file.name.endsWith('.md') ? file.name : `${file.name}.md`);
  };

  const getFileIcon = (type: string) => {
    return type === 'testcase' ? (
      <FileSpreadsheet className="w-5 h-5 text-green-600" />
    ) : (
      <FileText className="w-5 h-5 text-blue-600" />
    );
  };

  const getFileColor = (type: string) => {
    return type === 'testcase' ? 'bg-green-50 border-green-200' : 'bg-blue-50 border-blue-200';
  };

  const formatFileSize = (content: string) => {
    const bytes = new Blob([content]).size;
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-3">
      {/* 文件列表 */}
      <div className="space-y-2">
        {files.map((file, index) => (
          <div
            key={index}
            className={`border rounded-lg p-4 ${getFileColor(file.type)}`}
          >
            {/* 文件头部 */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {getFileIcon(file.type)}
                <div>
                  <div className="font-medium text-slate-800">{file.name}</div>
                  <div className="text-xs text-slate-500">
                    {formatFileSize(file.content)}
                    {file.testCases && file.testCases.length > 0 && (
                      <span className="ml-2">· {file.testCases.length} 条用例</span>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                {/* 展开/收起预览 */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setExpandedFile(expandedFile === file.name ? null : file.name)}
                >
                  {expandedFile === file.name ? (
                    <>
                      <EyeOff className="w-4 h-4 mr-1" />
                      收起
                    </>
                  ) : (
                    <>
                      <Eye className="w-4 h-4 mr-1" />
                      预览
                    </>
                  )}
                </Button>
                
                {/* 导出按钮 */}
                {file.type === 'report' && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleExportMD(file)}
                    >
                      <FileDown className="w-4 h-4 mr-1" />
                      MD
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleExportPDF(file)}
                    >
                      <FileImage className="w-4 h-4 mr-1" />
                      PDF
                    </Button>
                  </>
                )}
                
                {file.type === 'testcase' && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleExportExcel(file)}
                    >
                      <Table className="w-4 h-4 mr-1" />
                      Excel
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleExportXMind(file)}
                    >
                      <FileDown className="w-4 h-4 mr-1" />
                      XMind
                    </Button>
                  </>
                )}
              </div>
            </div>
            
            {/* 文件内容预览 */}
            {expandedFile === file.name && (
              <div className="mt-4 border-t pt-4">
                <div className="bg-white rounded-lg p-4 max-h-96 overflow-auto text-sm">
                  {file.type === 'report' ? (
                    <div className="prose prose-sm max-w-none">
                      <ReactMarkdown>{file.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <pre className="whitespace-pre-wrap text-slate-700">{file.content}</pre>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      
      {/* 批量导出 */}
      {files.length > 1 && (
        <div className="flex justify-end gap-2 pt-2 border-t">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const report = files.find(f => f.type === 'report');
              if (report) handleExportMD(report);
            }}
          >
            <Download className="w-4 h-4 mr-1" />
            导出全部 MD
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const testcase = files.find(f => f.type === 'testcase');
              if (testcase) handleExportExcel(testcase);
            }}
          >
            <Download className="w-4 h-4 mr-1" />
            导出全部 Excel
          </Button>
        </div>
      )}
    </div>
  );
}

/**
 * 从报告生成文件列表
 */
export function generateFilesFromReport(reportContent: string, projectName: string, modelName: string): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  
  // 1. 测试分析报告.md
  files.push({
    type: 'report',
    name: `${projectName || '测试'}_分析报告.md`,
    content: reportContent,
  });
  
  // 2. 测试用例.xlsx - 提取用例数据
  const testCases = extractTestCasesFromReport(reportContent);
  if (testCases.length > 0) {
    // 生成用例预览内容
    const testcaseContent = testCases.map(tc => 
      `${tc.id} [${tc.priority}] ${tc.title}\n前置: ${tc.precondition}\n步骤:\n${tc.steps}\n预期: ${tc.expected}`
    ).join('\n\n---\n\n');
    
    files.push({
      type: 'testcase',
      name: `${projectName || '测试'}_用例.xlsx`,
      content: testcaseContent,
      testCases,
    });
  }
  
  return files;
}
