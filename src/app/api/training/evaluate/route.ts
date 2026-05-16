/**
 * 评估用户答案API - 用于训练模式（支持分步评估）
 */
import { NextRequest } from 'next/server';
import { LLMClient } from 'coze-coding-dev-sdk';
import { SCORING_CRITERIA } from '@/lib/training-config';

const llmClient = new LLMClient();

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userAnswer, referenceAnswer, trainingType, currentStep, stepAnswers } = body;

    if (!userAnswer && !stepAnswers) {
      return Response.json({ error: '请提供用户答案' }, { status: 400 });
    }

    const criteria = SCORING_CRITERIA[trainingType as keyof typeof SCORING_CRITERIA] || 
      SCORING_CRITERIA.requirement_analysis;

    // 构建评分标准说明
    const criteriaDescription = criteria.map(c => 
      `- ${c.name}（${c.maxScore}分，权重${Math.round(c.weight * 100)}%）：${c.description}`
    ).join('\n');

    const systemPrompt = `你是一位资深测试工程师培训师，负责评估学员的测试能力。

## 评分标准（必须严格遵守）
${criteriaDescription}

## 评估要求
1. 对每个评分维度给出具体分数（0-满分）
2. 计算加权总分（总分 = 各维度得分 × 权重之和）
3. 指出学员答案的优点（至少2条）
4. 指出学员答案的不足和遗漏（具体、可操作）
5. 给出具体的改进建议（针对每个不足给出建议）

## 输出格式（严格遵守）

### 📊 总体评分：XX分/100分

### 📐 维度得分
| 维度 | 得分 | 满分 | 说明 |
|------|------|------|------|
| 核心业务识别 | 20 | 25 | 准确识别了主要业务，但遗漏了XXX |
| ... | ... | ... | ... |

### ✅ 优点
1. ...
2. ...

### ⚠️ 不足与遗漏
1. ...
2. ...

### 💡 改进建议
1. ...
2. ...

### 🎯 下次练习建议
建议重点练习：XXX（当前得分最低的维度）`;

    // 构建用户提示
    let userPrompt = '';
    
    if (stepAnswers && Object.keys(stepAnswers).length > 0) {
      // 分步训练模式
      userPrompt = `【参考答案】
${referenceAnswer || '（无参考答案，请根据专业知识评估）'}

【学员分步答案】
${Object.entries(stepAnswers).map(([step, answer]) => 
  `步骤${step}：\n${answer}`
).join('\n\n')}

请按照评分标准评估学员答案。`;
    } else {
      // 单步模式
      userPrompt = `【参考答案】
${referenceAnswer || '（无参考答案，请根据专业知识评估）'}

【学员答案】
${userAnswer}

请按照评分标准评估学员答案。`;
    }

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
