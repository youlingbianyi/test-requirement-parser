/**
 * 生成参考答案API - 用于训练模式
 */
import { NextRequest } from 'next/server';
import { LLMClient } from 'coze-coding-dev-sdk';

const llmClient = new LLMClient();

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { documentContent, imageUrls, trainingType, reportContent } = body;

    if (!documentContent && !imageUrls?.length) {
      return Response.json({ error: '请提供文档内容或图片' }, { status: 400 });
    }

    // 构建系统提示词
    let systemPrompt = '';
    let userPrompt = '';

    switch (trainingType) {
      case 'requirement_analysis':
        systemPrompt = `你是一位资深测试工程师，擅长需求分析。请根据提供的需求文档，生成一份标准的需求概述。
要求：
1. 提取核心业务逻辑
2. 明确功能范围
3. 梳理接口逻辑（如有）
4. 识别页面用途（如有UI）
5. 梳理业务流程

输出格式：
## 需求概述
### 核心业务
[描述核心业务逻辑]

### 功能范围
[列出主要功能点]

### 接口逻辑
[如有接口，描述接口逻辑]

### 页面用途
[如有UI，描述页面用途]

### 业务流程
[描述主要业务流程]`;
        userPrompt = `请根据以下需求文档内容，生成需求概述：\n\n${documentContent || '见图片'}`;
        break;

      case 'test_point':
        systemPrompt = `你是一位资深测试工程师，擅长测试点挖掘。请根据提供的需求文档，生成完整的测试点清单。
要求：
1. 覆盖功能测试点
2. 覆盖接口测试点（如有接口）
3. 覆盖边界值测试点
4. 覆盖异常场景测试点
5. 标注优先级（P0-P3）

输出格式：
## 测试点清单

### 功能测试点
| 优先级 | 测试点 | 说明 |
|--------|--------|------|
| P0 | ... | ... |

### 接口测试点
| 优先级 | 测试点 | 接口 | 说明 |
|--------|--------|------|------|
| P0 | ... | ... | ... |

### 边界值测试点
| 优先级 | 测试点 | 边界条件 |
|--------|--------|----------|

### 异常场景测试点
| 优先级 | 测试点 | 异常条件 |
|--------|--------|----------|`;
        userPrompt = `请根据以下需求文档内容，生成测试点清单：\n\n${documentContent || '见图片'}`;
        break;

      case 'test_case':
        systemPrompt = `你是一位资深测试工程师，擅长测试用例编写。请根据提供的需求文档和测试点，生成规范的测试用例。
要求：
1. 用例格式规范：用例ID | 模块 | 标题 | 前置条件 | 测试步骤 | 预期结果 | 优先级
2. 步骤可执行、无歧义
3. 预期结果明确、可验证
4. 覆盖正向、反向、边界场景

输出格式：
## 测试用例

### 功能测试用例
| 用例ID | 模块 | 标题 | 前置条件 | 测试步骤 | 预期结果 | 优先级 |
|--------|------|------|----------|----------|----------|--------|
| TC001 | ... | ... | ... | ... | ... | P0 |

### 接口测试用例
| 用例ID | 接口名 | 请求方式 | 标题 | 请求参数 | 预期响应 | 优先级 |
|--------|--------|----------|------|----------|----------|--------|`;
        userPrompt = `请根据以下内容，生成测试用例：\n\n${documentContent || '见图片'}`;
        break;

      case 'review':
        systemPrompt = `你是一位资深测试工程师，模拟评审会议场景。请根据提供的测试报告，生成评审问题和参考回答。
要求：
1. 模拟多个角色：产品经理、开发工程师、测试组长
2. 每个角色提出2-3个有针对性的问题
3. 给出专业的参考回答
4. 问题要真实、有深度

输出格式：
## 模拟评审问答

### 产品经理视角
**Q1: [问题]**
A1: [参考回答]

### 开发工程师视角
**Q1: [问题]**
A1: [参考回答]

### 测试组长视角
**Q1: [问题]**
A1: [参考回答]`;
        userPrompt = `请根据以下测试报告，模拟评审问答：\n\n${reportContent || documentContent}`;
        break;

      default:
        return Response.json({ error: '未知的训练类型' }, { status: 400 });
    }

    // 构建消息
    const messages: Array<{ role: 'system' | 'user'; content: string | Array<{ type: string; text?: string; image_url?: { url: string } }> }> = [
      { role: 'system', content: systemPrompt },
    ];

    // 用户消息
    if (imageUrls && imageUrls.length > 0) {
      const content: Array<{ type: string; text?: string; image_url?: { url: string } }> = [
        { type: 'text', text: userPrompt },
      ];
      imageUrls.forEach((url: string) => {
        content.push({
          type: 'image_url',
          image_url: { url },
        });
      });
      messages.push({ role: 'user', content });
    } else {
      messages.push({ role: 'user', content: userPrompt });
    }

    // 调用LLM
    const responseStream = llmClient.stream(messages as Array<{ role: 'system' | 'user'; content: string }>, {
      model: 'doubao-seed-2-0-pro-260215',
      temperature: 0.7,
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
    console.error('Generate reference error:', error);
    return Response.json(
      { error: '生成参考答案失败', details: error instanceof Error ? error.message : '未知错误' },
      { status: 500 }
    );
  }
}
