'use client';

import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// 解析Markdown表格数据
function parseMarkdownTable(markdown: string, tableHeader: string): string[][] {
  const lines = markdown.split('\n');
  const result: string[][] = [];
  let inTable = false;
  let headers: string[] = [];
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // 查找表格标题
    if (line.includes(tableHeader)) {
      inTable = true;
      continue;
    }
    
    // 遇到新标题，结束当前表格
    if (inTable && line.startsWith('##')) {
      break;
    }
    
    if (inTable && line.startsWith('|')) {
      const cells = line.split('|').filter(c => c.trim()).map(c => c.trim());
      
      // 跳过分隔行
      if (cells.every(c => /^[-:]+$/.test(c))) {
        continue;
      }
      
      if (headers.length === 0) {
        headers = cells;
      } else {
        result.push(cells);
      }
    }
  }
  
  return result;
}

// 提取测试用例数据
function extractTestCases(content: string, isFunctional: boolean): Array<{
  id: string;
  priority: string;
  module: string;
  title: string;
  precondition: string;
  steps: string;
  expected: string;
}> {
  const cases: Array<{
    id: string;
    priority: string;
    module: string;
    title: string;
    precondition: string;
    steps: string;
    expected: string;
  }> = [];
  
  const section = isFunctional 
    ? '### 7.1 功能测试用例' 
    : '### 7.2 接口测试用例';
  
  const sectionStart = content.indexOf(section);
  if (sectionStart === -1) return cases;
  
  const nextSection = content.indexOf('## ', sectionStart + 1);
  const sectionContent = content.slice(
    sectionStart, 
    nextSection === -1 ? content.length : nextSection
  );
  
  // 匹配表格行: | 用例ID | 优先级 | 模块 | ... |
  const lines = sectionContent.split('\n');
  
  for (const line of lines) {
    if (line.includes('|') && !line.includes('---')) {
      const cells = line.split('|').filter(c => c.trim()).map(c => c.trim());
      
      // 功能测试用例: 用例ID|优先级|模块|标题|前置条件|测试步骤|预期结果
      if (cells.length >= 7 && cells[0] !== '用例ID') {
        cases.push({
          id: cells[0],
          priority: cells[1],
          module: cells[2],
          title: cells[3],
          precondition: cells[4] || '',
          steps: cells[5] || '',
          expected: cells[6] || ''
        });
      }
    }
  }
  
  return cases;
}

// 导出Excel格式
export async function exportToExcel(
  content: string, 
  modelName: string,
  testMode: string
): Promise<void> {
  const workbook = XLSX.utils.book_new();
  
  // 1. 报告概览Sheet
  const overviewData = [
    ['测试需求分析报告'],
    ['生成模型', modelName],
    ['测试模式', testMode],
    ['生成时间', new Date().toLocaleString('zh-CN')],
    [],
    ['一、需求概述'],
    ...extractSection(content, '## 二、需求概述', '## 三').split('\n').map(l => [l]),
    [],
    ['九、业务&测试风险总结'],
    ...extractSection(content, '## 九、业务&测试风险总结', '').split('\n').map(l => [l]),
  ];
  const overviewSheet = XLSX.utils.aoa_to_sheet(overviewData);
  XLSX.utils.book_append_sheet(workbook, overviewSheet, '报告概览');
  
  // 2. 功能测试用例Sheet
  const functionalCases = extractTestCases(content, true);
  if (functionalCases.length > 0) {
    const functionalData = [
      ['用例ID', '优先级', '模块', '标题', '前置条件', '测试步骤', '预期结果'],
      ...functionalCases.map(c => [c.id, c.priority, c.module, c.title, c.precondition, c.steps, c.expected])
    ];
    const functionalSheet = XLSX.utils.aoa_to_sheet(functionalData);
    
    // 设置列宽
    functionalSheet['!cols'] = [
      { wch: 12 }, { wch: 8 }, { wch: 15 }, { wch: 30 }, 
      { wch: 25 }, { wch: 35 }, { wch: 30 }
    ];
    
    XLSX.utils.book_append_sheet(workbook, functionalSheet, '功能测试用例');
  }
  
  // 3. 接口测试用例Sheet
  const apiCases = extractTestCases(content, false);
  if (apiCases.length > 0) {
    const apiData = [
      ['用例ID', '优先级', '接口名', '请求方式', '标题', '请求参数', '预期响应'],
      ...apiCases.map(c => [c.id, c.priority, c.module, c.title, c.precondition, c.steps, c.expected])
    ];
    const apiSheet = XLSX.utils.aoa_to_sheet(apiData);
    
    apiSheet['!cols'] = [
      { wch: 12 }, { wch: 8 }, { wch: 20 }, { wch: 10 }, 
      { wch: 25 }, { wch: 35 }, { wch: 30 }
    ];
    
    XLSX.utils.book_append_sheet(workbook, apiSheet, '接口测试用例');
  }
  
  // 4. 待确认疑问Sheet
  const questionsSection = extractSection(content, '## 六、待确认疑问', '## 七');
  if (questionsSection.trim()) {
    const questionsData = questionsSection
      .split('\n')
      .filter(l => l.trim())
      .map(l => [l.replace(/^[-*]\s*/, '')]);
    const questionsSheet = XLSX.utils.aoa_to_sheet([
      ['待确认疑问'],
      ...questionsData
    ]);
    XLSX.utils.book_append_sheet(workbook, questionsSheet, '待确认疑问');
  }
  
  // 5. 非功能测试点Sheet
  const nonFunctionalSection = extractSection(content, '## 五、非功能测试点', '## 六');
  if (nonFunctionalSection.trim()) {
    const nonFunctionalData = nonFunctionalSection
      .split('\n')
      .filter(l => l.trim())
      .map(l => [l]);
    const nonFunctionalSheet = XLSX.utils.aoa_to_sheet([
      ['非功能测试点'],
      ...nonFunctionalData
    ]);
    XLSX.utils.book_append_sheet(workbook, nonFunctionalSheet, '非功能测试点');
  }
  
  // 导出文件
  const fileName = `测试需求分析报告_${modelName}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(workbook, fileName);
}

// 提取章节内容
function extractSection(content: string, startMarker: string, endMarker: string): string {
  const start = content.indexOf(startMarker);
  if (start === -1) return '';
  
  let end = content.length;
  if (endMarker) {
    const endIndex = content.indexOf(endMarker, start + startMarker.length);
    if (endIndex !== -1) {
      end = endIndex;
    }
  }
  
  return content.slice(start + startMarker.length, end).trim();
}

// 导出XMind格式（生成Markdown思维导图文件）
export async function exportToXMind(
  content: string, 
  modelName: string,
  testMode: string
): Promise<void> {
  // 生成思维导图格式的Markdown
  let xmindContent = `# 测试需求分析报告\n`;
  xmindContent += `\n## 基本信息\n`;
  xmindContent += `- 生成模型: ${modelName}\n`;
  xmindContent += `- 测试模式: ${testMode}\n`;
  xmindContent += `- 生成时间: ${new Date().toLocaleString('zh-CN')}\n`;
  
  // 需求概述
  const overview = extractSection(content, '## 二、需求概述', '## 三');
  if (overview) {
    xmindContent += `\n## 需求概述\n`;
    overview.split('\n').filter(l => l.trim()).forEach(line => {
      xmindContent += `- ${line.replace(/^[-*]\s*/, '')}\n`;
    });
  }
  
  // 测试点清单
  const testPoints = extractSection(content, '## 四、测试点清单', '## 五');
  if (testPoints) {
    xmindContent += `\n## 测试点清单\n`;
    testPoints.split('\n').filter(l => l.trim()).forEach(line => {
      if (line.startsWith('###')) {
        xmindContent += `\n### ${line.replace(/^###\s*/, '')}\n`;
      } else {
        xmindContent += `- ${line.replace(/^[-*]\s*/, '')}\n`;
      }
    });
  }
  
  // 非功能测试点
  const nonFunctional = extractSection(content, '## 五、非功能测试点', '## 六');
  if (nonFunctional) {
    xmindContent += `\n## 非功能测试点\n`;
    nonFunctional.split('\n').filter(l => l.trim()).forEach(line => {
      if (line.startsWith('###')) {
        xmindContent += `\n### ${line.replace(/^###\s*/, '')}\n`;
      } else {
        xmindContent += `- ${line.replace(/^[-*]\s*/, '')}\n`;
      }
    });
  }
  
  // 功能测试用例
  const functionalCases = extractTestCases(content, true);
  if (functionalCases.length > 0) {
    xmindContent += `\n## 功能测试用例\n`;
    
    // 按优先级分组
    const p0Cases = functionalCases.filter(c => c.priority === 'P0');
    const p1Cases = functionalCases.filter(c => c.priority === 'P1');
    const p2Cases = functionalCases.filter(c => c.priority === 'P2');
    const p3Cases = functionalCases.filter(c => c.priority === 'P3');
    
    if (p0Cases.length > 0) {
      xmindContent += `\n### P0 - 核心用例\n`;
      p0Cases.forEach(c => {
        xmindContent += `- ${c.id}: ${c.title}\n`;
      });
    }
    if (p1Cases.length > 0) {
      xmindContent += `\n### P1 - 重要用例\n`;
      p1Cases.forEach(c => {
        xmindContent += `- ${c.id}: ${c.title}\n`;
      });
    }
    if (p2Cases.length > 0) {
      xmindContent += `\n### P2 - 一般用例\n`;
      p2Cases.forEach(c => {
        xmindContent += `- ${c.id}: ${c.title}\n`;
      });
    }
    if (p3Cases.length > 0) {
      xmindContent += `\n### P3 - 低频用例\n`;
      p3Cases.forEach(c => {
        xmindContent += `- ${c.id}: ${c.title}\n`;
      });
    }
  }
  
  // 待确认疑问
  const questions = extractSection(content, '## 六、待确认疑问', '## 七');
  if (questions) {
    xmindContent += `\n## 待确认疑问\n`;
    questions.split('\n').filter(l => l.trim()).forEach(line => {
      xmindContent += `- ${line.replace(/^[-*]\s*/, '')}\n`;
    });
  }
  
  // 风险总结
  const risks = extractSection(content, '## 九、业务&测试风险总结', '');
  if (risks) {
    xmindContent += `\n## 风险总结\n`;
    risks.split('\n').filter(l => l.trim()).forEach(line => {
      xmindContent += `- ${line.replace(/^[-*]\s*/, '')}\n`;
    });
  }
  
  // 下载文件
  const blob = new Blob([xmindContent], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `测试需求分析_${modelName}_${new Date().toISOString().slice(0, 10)}.md`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// 导出PDF格式
export async function exportToPDF(
  content: string,
  modelName: string
): Promise<void> {
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });
  
  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 10;
  const contentWidth = pageWidth - 2 * margin;
  
  // 添加标题页
  pdf.setFontSize(20);
  pdf.text('测试需求分析报告', pageWidth / 2, 30, { align: 'center' });
  pdf.setFontSize(12);
  pdf.text(`生成模型: ${modelName}`, pageWidth / 2, 45, { align: 'center' });
  pdf.text(`生成时间: ${new Date().toLocaleString('zh-CN')}`, pageWidth / 2, 55, { align: 'center' });
  
  // 处理内容 - 简单的文本处理
  const lines = content.split('\n');
  let yPos = 20;
  
  pdf.addPage();
  pdf.setFontSize(10);
  
  for (const line of lines) {
    // 处理标题
    if (line.startsWith('# ')) {
      pdf.setFontSize(16);
      pdf.text(line.replace('# ', ''), margin, yPos);
      yPos += 8;
      pdf.setFontSize(10);
    } else if (line.startsWith('## ')) {
      pdf.setFontSize(14);
      pdf.text(line.replace('## ', ''), margin, yPos);
      yPos += 6;
      pdf.setFontSize(10);
    } else if (line.startsWith('### ')) {
      pdf.setFontSize(12);
      pdf.text(line.replace('### ', ''), margin, yPos);
      yPos += 5;
      pdf.setFontSize(10);
    } else if (line.trim()) {
      // 普通文本，处理自动换行
      const text = line.trim();
      const splitText = pdf.splitTextToSize(text, contentWidth);
      for (const part of splitText) {
        if (yPos > pageHeight - margin) {
          pdf.addPage();
          yPos = 20;
        }
        pdf.text(part, margin, yPos);
        yPos += 4;
      }
    } else {
      yPos += 2; // 空行
    }
    
    // 分页检查
    if (yPos > pageHeight - margin) {
      pdf.addPage();
      yPos = 20;
    }
  }
  
  // 保存PDF
  pdf.save(`测试需求分析报告_${modelName}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

// 复制到剪贴板
export async function copyToClipboard(content: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(content);
    return true;
  } catch {
    // 降级方案
    const textarea = document.createElement('textarea');
    textarea.value = content;
    document.body.appendChild(textarea);
    textarea.select();
    const success = document.execCommand('copy');
    document.body.removeChild(textarea);
    return success;
  }
}

// 批量导出相关类型
export interface ExportReport {
  modelId: string;
  modelName: string;
  content: string;
}

export type ExportFormat = 'excel' | 'xmind' | 'pdf' | 'markdown';

// 批量导出到ZIP
export async function exportBatchToZip(
  reports: ExportReport[],
  format: ExportFormat,
  projectName: string
): Promise<void> {
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  const testMode = '测试模式';
  const dateStr = new Date().toISOString().slice(0, 10);
  
  for (const report of reports) {
    const safeName = report.modelName.replace(/[/\\?%*:|"<>]/g, '-');
    
    switch (format) {
      case 'excel': {
        const workbook = XLSX.utils.book_new();
        
        // 报告概览
        const overviewData = [
          ['测试需求分析报告'],
          ['生成模型', report.modelName],
          ['生成时间', new Date().toLocaleString('zh-CN')],
          [''],
          ['需求概述'],
        ];
        const overviewSection = extractSection(report.content, '## 二、需求概述', '## 三');
        overviewSection.split('\n').filter(l => l.trim()).forEach(line => {
          overviewData.push([line.replace(/^[-*]\s*/, '')]);
        });
        const overviewSheet = XLSX.utils.aoa_to_sheet(overviewData);
        XLSX.utils.book_append_sheet(workbook, overviewSheet, '报告概览');
        
        // 功能测试用例
        const functionalCases = extractTestCases(report.content, true);
        if (functionalCases.length > 0) {
          const funcData = [
            ['用例ID', '优先级', '模块', '标题', '前置条件', '测试步骤', '预期结果'],
            ...functionalCases.map(c => [c.id, c.priority, c.module, c.title, c.precondition, c.steps, c.expected])
          ];
          const funcSheet = XLSX.utils.aoa_to_sheet(funcData);
          funcSheet['!cols'] = [
            { wch: 12 }, { wch: 8 }, { wch: 15 }, { wch: 25 }, 
            { wch: 20 }, { wch: 35 }, { wch: 30 }
          ];
          XLSX.utils.book_append_sheet(workbook, funcSheet, '功能测试用例');
        }
        
        // 接口测试用例
        const apiCases = extractTestCases(report.content, false);
        if (apiCases.length > 0) {
          const apiData = [
            ['用例ID', '优先级', '接口名', '请求方式', '标题', '请求参数', '预期响应'],
            ...apiCases.map(c => [c.id, c.priority, c.module, c.title, c.precondition, c.steps, c.expected])
          ];
          const apiSheet = XLSX.utils.aoa_to_sheet(apiData);
          XLSX.utils.book_append_sheet(workbook, apiSheet, '接口测试用例');
        }
        
        const excelBuffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
        zip.file(`${safeName}.xlsx`, excelBuffer);
        break;
      }
      
      case 'xmind': {
        let xmindContent = `# 测试需求分析报告 - ${report.modelName}\n`;
        xmindContent += `生成时间: ${new Date().toLocaleString('zh-CN')}\n\n`;
        
        // 按章节提取
        const sections = [
          { title: '需求概述', start: '## 二、需求概述', end: '## 三' },
          { title: '测试点清单', start: '## 四、测试点清单', end: '## 五' },
          { title: '非功能测试点', start: '## 五、非功能测试点', end: '## 六' },
          { title: '待确认疑问', start: '## 六、待确认疑问', end: '## 七' },
          { title: '风险总结', start: '## 九、业务&测试风险总结', end: '' },
        ];
        
        sections.forEach(section => {
          const content = extractSection(report.content, section.start, section.end);
          if (content) {
            xmindContent += `## ${section.title}\n${content}\n\n`;
          }
        });
        
        // 功能用例按优先级
        const functionalCases = extractTestCases(report.content, true);
        if (functionalCases.length > 0) {
          xmindContent += `## 功能测试用例\n`;
          ['P0', 'P1', 'P2', 'P3'].forEach(priority => {
            const cases = functionalCases.filter(c => c.priority === priority);
            if (cases.length > 0) {
              xmindContent += `### ${priority}级用例\n`;
              cases.forEach(c => {
                xmindContent += `- ${c.id}: ${c.title}\n`;
              });
            }
          });
        }
        
        zip.file(`${safeName}.md`, xmindContent);
        break;
      }
      
      case 'pdf': {
        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'a4'
        });
        
        const pageWidth = 210;
        const pageHeight = 297;
        const margin = 10;
        const contentWidth = pageWidth - 2 * margin;
        
        // 标题页
        pdf.setFontSize(20);
        pdf.text('测试需求分析报告', pageWidth / 2, 30, { align: 'center' });
        pdf.setFontSize(12);
        pdf.text(`生成模型: ${report.modelName}`, pageWidth / 2, 45, { align: 'center' });
        pdf.text(`生成时间: ${new Date().toLocaleString('zh-CN')}`, pageWidth / 2, 55, { align: 'center' });
        
        pdf.addPage();
        pdf.setFontSize(10);
        let yPos = 20;
        
        const lines = report.content.split('\n');
        for (const line of lines) {
          if (line.startsWith('# ')) {
            pdf.setFontSize(16);
            pdf.text(line.replace('# ', ''), margin, yPos);
            yPos += 8;
            pdf.setFontSize(10);
          } else if (line.startsWith('## ')) {
            pdf.setFontSize(14);
            pdf.text(line.replace('## ', ''), margin, yPos);
            yPos += 6;
            pdf.setFontSize(10);
          } else if (line.startsWith('### ')) {
            pdf.setFontSize(12);
            pdf.text(line.replace('### ', ''), margin, yPos);
            yPos += 5;
            pdf.setFontSize(10);
          } else if (line.trim()) {
            const text = line.trim();
            const splitText = pdf.splitTextToSize(text, contentWidth);
            for (const part of splitText) {
              if (yPos > pageHeight - margin) {
                pdf.addPage();
                yPos = 20;
              }
              pdf.text(part, margin, yPos);
              yPos += 4;
            }
          } else {
            yPos += 2;
          }
          if (yPos > pageHeight - margin) {
            pdf.addPage();
            yPos = 20;
          }
        }
        
        const pdfBlob = pdf.output('blob');
        zip.file(`${safeName}.pdf`, pdfBlob);
        break;
      }
      
      case 'markdown': {
        zip.file(`${safeName}.md`, report.content);
        break;
      }
    }
  }
  
  // 生成ZIP并下载
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(zipBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${projectName || '测试报告'}_${format}_${dateStr}.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
