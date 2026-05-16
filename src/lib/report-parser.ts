/**
 * 报告解析工具
 * 用于从 Markdown 报告中提取结构化数据
 */

export interface TestCase {
  id: string;
  priority: string;
  module: string;
  title: string;
  precondition: string;
  steps: string;
  expected: string;
}

/**
 * 从报告中提取测试用例
 */
export function extractTestCasesFromReport(content: string): TestCase[] {
  const testCases: TestCase[] = [];
  
  // 匹配测试用例部分
  const testCaseSection = content.match(/## 七、测试用例[\s\S]*?(?=## 八|## 九|$)/);
  if (!testCaseSection) return testCases;
  
  const sectionText = testCaseSection[0];
  
  // 匹配优先级分组
  const priorityPattern = /### (P[0-3])[（(][^)）]+[)）]\s*([\s\S]*?)(?=### P[0-3]|$)/g;
  let priorityMatch;
  
  while ((priorityMatch = priorityPattern.exec(sectionText)) !== null) {
    const priority = priorityMatch[1];
    const casesText = priorityMatch[2];
    
    // 匹配单个用例
    const casePattern = /####\s*(\d+\.\s*[^\n]+)\n([\s\S]*?)(?=####|$)/g;
    let caseMatch;
    
    while ((caseMatch = casePattern.exec(casesText)) !== null) {
      const title = caseMatch[1].replace(/^\d+\.\s*/, '').trim();
      const caseContent = caseMatch[2];
      
      // 提取前置条件
      const preconditionMatch = caseContent.match(/\*\*前置条件[：:]\*\*\s*([^\n]+)/);
      const precondition = preconditionMatch ? preconditionMatch[1].trim() : '';
      
      // 提取测试步骤
      const stepsMatch = caseContent.match(/\*\*测试步骤[：:]\*\*\s*([\s\S]*?)(?=\*\*预期结果)/);
      let steps = '';
      if (stepsMatch) {
        steps = stepsMatch[1]
          .split('\n')
          .filter((line: string) => line.trim().match(/^\d+[.、]/))
          .map((line: string) => line.trim())
          .join('\n');
      }
      
      // 提取预期结果
      const expectedMatch = caseContent.match(/\*\*预期结果[：:]\*\*\s*([\s\S]*?)(?=####|$)/);
      const expected = expectedMatch ? expectedMatch[1].trim().split('\n')[0].trim() : '';
      
      // 提取模块（从标题或上下文推断）
      const moduleMatch = title.match(/【([^】]+)】/) || title.match(/\[([^\]]+)\]/);
      const moduleName = moduleMatch ? moduleMatch[1] : '功能模块';
      
      testCases.push({
        id: `TC-${testCases.length + 1}`,
        priority,
        module: moduleName,
        title,
        precondition,
        steps,
        expected
      });
    }
  }
  
  return testCases;
}

/**
 * 从报告中提取需求概述
 */
export function extractOverviewFromReport(content: string): string {
  const overviewMatch = content.match(/## 二、需求概述[\s\S]*?(?=## 三)/);
  return overviewMatch ? overviewMatch[0].replace(/## 二、需求概述\n/, '').trim() : '';
}

/**
 * 从报告中提取测试点清单
 */
export function extractTestPointsFromReport(content: string): {
  functional: string[];
  interface: string[];
} {
  const functional: string[] = [];
  const interface_: string[] = [];
  
  const testPointsSection = content.match(/## 四、测试点清单[\s\S]*?(?=## 五)/);
  if (!testPointsSection) return { functional, interface: interface_ };
  
  const sectionText = testPointsSection[0];
  
  // 提取功能测试点
  const functionalMatch = sectionText.match(/### 功能测试点[\s\S]*?(?=### 接口测试点|$)/);
  if (functionalMatch) {
    const points = functionalMatch[1].match(/[-*]\s*[^\n]+/g) || [];
    functional.push(...points.map(p => p.replace(/^[-*]\s*/, '').trim()));
  }
  
  // 提取接口测试点
  const interfaceMatch = sectionText.match(/### 接口测试点[\s\S]*?(?=###|$)/);
  if (interfaceMatch) {
    const points = interfaceMatch[1].match(/[-*]\s*[^\n]+/g) || [];
    interface_.push(...points.map(p => p.replace(/^[-*]\s*/, '').trim()));
  }
  
  return { functional, interface: interface_ };
}

/**
 * 从报告中提取风险总结
 */
export function extractRisksFromReport(content: string): string[] {
  const risks: string[] = [];
  
  const riskSection = content.match(/## 九、业务&测试风险总结[\s\S]*?(?=$)/);
  if (!riskSection) return risks;
  
  const points = riskSection[0].match(/[-*]\s*[^\n]+/g) || [];
  risks.push(...points.map(p => p.replace(/^[-*]\s*/, '').trim()));
  
  return risks;
}

/**
 * 从报告中提取待确认疑问
 */
export function extractQuestionsFromReport(content: string): string[] {
  const questions: string[] = [];
  
  const questionSection = content.match(/## 六、待确认疑问[\s\S]*?(?=## 七)/);
  if (!questionSection) return questions;
  
  const points = questionSection[0].match(/\d+\.\s*[^\n]+/g) || [];
  questions.push(...points.map(p => p.replace(/^\d+\.\s*/, '').trim()));
  
  return questions;
}
