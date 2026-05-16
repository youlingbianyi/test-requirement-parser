'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Download, FileSpreadsheet, FileImage, FileDown, FileText } from 'lucide-react';
import type { ExportReport, ExportFormat } from '@/lib/export-utils';
import { exportBatchToZip } from '@/lib/export-utils';

interface BatchExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reports: ExportReport[];
  projectName: string;
}

const FORMAT_OPTIONS = [
  { 
    id: 'excel' as ExportFormat, 
    name: 'Excel', 
    icon: FileSpreadsheet, 
    color: 'text-green-600',
    description: '分Sheet导出用例，适合执行'
  },
  { 
    id: 'xmind' as ExportFormat, 
    name: '思维导图', 
    icon: FileImage, 
    color: 'text-orange-600',
    description: 'Markdown格式，适合XMind导入'
  },
  { 
    id: 'pdf' as ExportFormat, 
    name: 'PDF', 
    icon: FileDown, 
    color: 'text-red-600',
    description: '适合评审汇报和归档'
  },
  { 
    id: 'markdown' as ExportFormat, 
    name: 'Markdown', 
    icon: FileText, 
    color: 'text-blue-600',
    description: '原始报告格式'
  },
];

export function BatchExportDialog({
  open,
  onOpenChange,
  reports,
  projectName,
}: BatchExportDialogProps) {
  const [selectedModels, setSelectedModels] = useState<Set<string>>(new Set());
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('excel');
  const [exporting, setExporting] = useState(false);

  const toggleModel = (modelId: string) => {
    const newSelected = new Set(selectedModels);
    if (newSelected.has(modelId)) {
      newSelected.delete(modelId);
    } else {
      newSelected.add(modelId);
    }
    setSelectedModels(newSelected);
  };

  const selectAll = () => {
    if (selectedModels.size === reports.length) {
      setSelectedModels(new Set());
    } else {
      setSelectedModels(new Set(reports.map(r => r.modelId)));
    }
  };

  const handleExport = async () => {
    if (selectedModels.size === 0) return;
    
    setExporting(true);
    try {
      const selectedReports = reports.filter(r => selectedModels.has(r.modelId));
      await exportBatchToZip(selectedReports, selectedFormat, projectName);
      onOpenChange(false);
      setSelectedModels(new Set());
    } catch (error) {
      console.error('Export error:', error);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            批量导出
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* 选择模型 */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>选择模型报告</Label>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={selectAll}
                className="text-xs"
              >
                {selectedModels.size === reports.length ? '取消全选' : '全选'}
              </Button>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto border rounded-lg p-3">
              {reports.map(report => (
                <div 
                  key={report.modelId}
                  className="flex items-center space-x-3 p-2 rounded hover:bg-gray-50 cursor-pointer"
                  onClick={() => toggleModel(report.modelId)}
                >
                  <Checkbox 
                    checked={selectedModels.has(report.modelId)}
                    onCheckedChange={() => toggleModel(report.modelId)}
                  />
                  <Label className="cursor-pointer flex-1">{report.modelName}</Label>
                  <Badge variant="outline" className="text-xs">
                    {report.content.length > 0 ? '已生成' : '空'}
                  </Badge>
                </div>
              ))}
            </div>
            {selectedModels.size > 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                已选择 {selectedModels.size} 个模型
              </p>
            )}
          </div>

          {/* 选择格式 */}
          <div>
            <Label className="mb-2 block">导出格式</Label>
            <Select value={selectedFormat} onValueChange={(v) => setSelectedFormat(v as ExportFormat)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FORMAT_OPTIONS.map(option => (
                  <SelectItem key={option.id} value={option.id}>
                    <div className="flex items-center gap-2">
                      <option.icon className={`h-4 w-4 ${option.color}`} />
                      <span>{option.name}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground mt-1">
              {FORMAT_OPTIONS.find(f => f.id === selectedFormat)?.description}
            </p>
          </div>

          {/* 提示 */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700">
            <p>💡 批量导出会将所有选中模型的报告打包成一个ZIP文件下载</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button 
            onClick={handleExport} 
            disabled={selectedModels.size === 0 || exporting}
          >
            {exporting ? '导出中...' : `导出 ${selectedModels.size} 个报告`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
