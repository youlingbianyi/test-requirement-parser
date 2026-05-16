/**
 * 评估用户答案API - 用于训练模式
 */
import { NextRequest } from 'next/server';
import { LLMClient } from 'coze-coding-dev-sdk';

const llmClient = new LLMClient();

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 评分维度配置
const SCORING_DIMENSIONS = {
  requirement_analysis: [
    { dimension: 'requirement_analysis', dimensionName: '需求理解', weight: 0.4, maxScore: 100 },
    { dimension: 'risk_identification', dimensionName: '风险识别', weight: 0.3, maxScore: 100 },
    { dimension: 'test_point', dimensionName: '测试点挖掘', weight: 0.3, maxScore: 100 },
  ],
  test_point: [
    { dimension: 'test_point', dimensionName: '覆盖完整性', weight: 0.35, maxScore: 100 },
    { dimension: 'test_point', dimensionName: '边界场景', weight: 0.25, maxScore: 100 },
    { dimension: 'test_point', dimensionName: '异常场景', weight: 0.25, maxScore: 100 },
    { dimension: 'non_functional', dimensionName: '非功能考虑', weight: 0.15, maxScore: 100 },
  ],
  test_case: [
    { dimension: 'test_case', dimensionName: '格式规范', weight: 0.2, maxScore: 100 },
    { dimension: 'test_case', dimensionName: '步骤清晰', weight: 0.25, maxScore: 100 },
    { dimension: 'test_case', dimensionName: '预期明确', weight: 0.25, maxScore: 100 },
    { dimension: 'test_point', dimensionName: '覆盖完整', weight: 0.3, maxScore: 100 },
  ],
  review: [
    { dimension: 'requirement_analysis', dimensionName: '需求理解', weight: 0.3, maxScore: 100 },
    { dimension: 'risk_identification', dimensionName: '风险意识', weight: 0.3, maxScore: 100 },
    { dimension: 'test_case', dimensionName: '用例质量', weight: 0.4, maxScore: 100 },
  ],
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userAnswer, referenceAnswer, trainingType } = body;

    if (!userAnswer) {
      return Response.json({ error: '请提供用户答案' }, { status: 400 });
    }

    const dimensions = SCORING_DIMENSIONS[trainingType as keyof typeof SCORING_DIMENSIONS] || 
      SCORING_DIMENSIONS.requirement_analysis;

    const systemPrompt = `你是一位资深测试工程师培训师，负责评估学员的测试能力。

请对比学员答案和参考答案，给出专业的评估。

评估要求：
1. 指出学员答案的优点
2. 指出学员答案的不足和遗漏
3. 给出具体的改进建议
4. 对每个维度打分（0-100分）

输出格式：
## 评估报告

### 📊 总体评分：XX分

### ✅ 优点
- ...
- ...

### ⚠️ 不足与遗漏
- ...
- ...

### 💡 改进建议
- ...
- ...

### 📐 维度得分
| 维度 | 得分 | 满分 | 权重 |
|------|------|------|------|
| ${dimensions.map(d => `${d.dimensionName} | - | ${d.maxScore} | ${Math.round(d.weight * 100)}%`).join('\n| ')} |

请确保评分客观公正，建议具体可行。`;

    const userPrompt = `【参考答案】
${referenceAnswer || '（无参考答案，请根据专业知识评估）'}

【学员答案】
${userAnswer}

请评估学员答案的质量。`;

    // 调用LLM
    const messages: Array<{ role: 'system' | 'user'; content: string }> = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ];
    
    const responseStream = llmClient.stream(messages, {
      model: 'doubao-seed-2-0-pro-260215',
      temperature: 0.3,
    });

    // 流式响应
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of responseStream) {
            const text = chunk.content?.toString() || '';
            if (text) {
              controller.enqueue(encoder.encode(text));
            }
          }
          controller.close();
        } catch (error) {
          console.error('Stream error:', error);
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Evaluate error:', error);
    return Response.json(
      { error: '评估失败', details: error instanceof Error ? error.message : '未知错误' },
      { status: 500 }
    );
  }
}
