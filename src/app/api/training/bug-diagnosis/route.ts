/**
 * 缺陷诊断训练评估API
 */
import { NextRequest } from 'next/server';
import { LLMClient } from 'coze-coding-dev-sdk';
import { BugCase } from '@/lib/db';

const llmClient = new LLMClient();

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { bugCase, userAnswers } = body as { 
      bugCase: BugCase; 
      userAnswers: {
        possibleCauses: string;
        investigateSteps: string;
        neededInfo: string;
      };
    };

    if (!bugCase || !userAnswers) {
      return Response.json({ error: '请提供案例和答案' }, { status: 400 });
    }

    const { symptom, reference, questions, scoringCriteria } = bugCase;

    const systemPrompt = `你是一位资深测试工程师和问题诊断专家，负责评估学员的缺陷诊断能力。

## 评估维度和标准（总分100分）

### 1. 原因覆盖（${scoringCriteria?.causeCoverage || 40}分）
- 是否识别到关键原因（最可能的根本原因）
- 是否想到多种可能性（至少3个）
- 是否区分主次原因
- 是否考虑不同层次的问题（前端/后端/数据/环境）

### 2. 排查思路（${scoringCriteria?.investigateLogic || 35}分）
- 排查方法是否合理（是否使用正确的工具和方法）
- 排查顺序是否高效（先简单后复杂，先常见后罕见）
- 是否有系统性（不遗漏关键检查点）
- 是否考虑验证步骤

### 3. 完整性（${scoringCriteria?.completeness || 25}分）
- 是否考虑工具选择
- 是否明确需要的信息
- 是否考虑边界情况
- 表达是否清晰完整

## 评估要求
1. 对每个评分维度给出具体分数
2. 指出学员答案的优点
3. 指出学员答案的不足和遗漏
4. 给出具体的改进建议
5. 对比学员原因和真实原因的差异

## 输出格式（严格遵守）

### 📊 总体评分：XX分/100分

### 📐 维度得分
| 维度 | 得分 | 满分 | 说明 |
|------|------|------|------|
| 原因覆盖 | XX | ${scoringCriteria?.causeCoverage || 40} | ... |
| 排查思路 | XX | ${scoringCriteria?.investigateLogic || 35} | ... |
| 完整性 | XX | ${scoringCriteria?.completeness || 25} | ... |

### 🎯 原因对比分析
| 学员想到的原因 | 是否命中真实原因 |
|------|------|
| ... | ✅/❌ |

**遗漏的关键原因：** ...

### ✅ 优点
1. ...
2. ...

### ⚠️ 不足与遗漏
1. ...
2. ...

### 💡 改进建议
1. ...
2. ...

### 🔍 专家排查过程（参考）
${reference.investigateProcess}

### 📝 关键学习点
${reference.keyPoints.map((p, i) => `${i + 1}. ${p}`).join('\n')}`;

    const userPrompt = `## 问题案例

### 问题标题
${bugCase.title}

### 问题类型
${bugCase.bugType} - 难度：${bugCase.difficulty}

### 问题现象
${symptom.description}

**环境信息：** ${symptom.environment || '未提供'}

**复现步骤：**
${symptom.reproduceSteps.map((s, i) => `${i + 1}. ${s}`).join('\n')}

**预期结果：** ${symptom.expectedResult}
**实际结果：** ${symptom.actualResult}
${symptom.errorInfo ? `**错误信息：** ${symptom.errorInfo}` : ''}

---

## 需要回答的问题

### 问题1：${questions.possibleCauses}

### 问题2：${questions.investigateSteps}

### 问题3：${questions.neededInfo}

---

## 学员答案

### 可能原因：
${userAnswers.possibleCauses || '（未作答）'}

### 排查思路：
${userAnswers.investigateSteps || '（未作答）'}

### 需要的工具/信息：
${userAnswers.neededInfo || '（未作答）'}

---

## 参考答案（仅供评估参考，不要直接展示给学员）

### 真实原因：
${reference.causes.map((c, i) => `${i + 1}. ${c}`).join('\n')}

### 排查过程：
${reference.investigateProcess}

### 解决方案：
${reference.solution}

---

请根据评分标准评估学员答案，注意：
1. 对比学员想到的原因和真实原因，评估覆盖程度
2. 评估排查思路的合理性和效率
3. 给出具体的改进建议`;

    // 调用LLM
    const messages: Array<{ role: 'system' | 'user'; content: string }> = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ];
    
    const responseStream = llmClient.stream(messages, {
      model: 'doubao-seed-2-0-pro-260215',
      temperature: 0.3,
    });

    // 返回SSE流
    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of responseStream) {
            const text = chunk.content || '';
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));
          }
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
          controller.close();
        } catch (error) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: '评估失败' })}\n\n`));
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error) {
    console.error('缺陷诊断评估失败:', error);
    return Response.json(
      { error: '评估失败，请重试' },
      { status: 500 }
    );
  }
}
