import { NextRequest } from 'next/server';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ChangeAnalysisRequest {
  currentReport: string;
  changeDescription: string;
  testMode: string;
  modelId: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: ChangeAnalysisRequest = await request.json();
    const { currentReport, changeDescription, testMode, modelId } = body;

    if (!changeDescription || !currentReport) {
      return new Response(
        JSON.stringify({ error: '请提供变更描述和当前报告' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const client = new LLMClient(config, customHeaders);

    const systemPrompt = `你是一位资深的测试工程师，擅长分析需求变更对测试用例的影响。

## 任务说明
用户会提供：
1. 当前的测试需求分析报告
2. 需求变更描述

你需要基于变更描述，分析对现有测试用例的影响，输出增量测试建议。

## 输出格式（严格Markdown）
# 需求变更影响分析报告

## 一、变更概述
简要总结变更的核心内容，判断变更范围和影响程度。

## 二、受影响的测试范围
### 2.1 新增测试点
列出因变更而新增的测试点（按优先级P0-P3标注）

### 2.2 需修改的测试点
列出需要调整的现有测试点，说明修改原因

### 2.3 可删除的测试点
列出因变更而不再适用的测试点（如有）

## 三、新增测试用例
### 3.1 功能测试用例（如有UI相关变更）
格式：用例ID|模块|标题|前置条件|测试步骤|预期结果|优先级

### 3.2 接口测试用例（如有接口相关变更）
格式：用例ID|接口名|请求方式|标题|请求参数|预期响应|优先级

## 四、回归测试建议
### 4.1 必须回归的范围
列出因变更必须重新测试的功能模块

### 4.2 建议回归的范围
列出可能受影响、建议回归验证的功能模块

## 五、风险评估
- 技术风险：是否有技术实现难点或潜在风险
- 业务风险：变更是否影响核心业务流程
- 测试风险：测试时间、资源、环境等方面的风险

## 六、待确认疑问
变更描述中模糊或遗漏的点，需要与产品/开发确认`;

    const userPrompt = `## 当前测试报告
${currentReport}

## 需求变更描述
${changeDescription}

## 测试模式
${testMode}

请基于以上信息，分析需求变更对测试用例的影响，输出增量测试建议。`;

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      { role: 'user' as const, content: userPrompt }
    ];

    // 使用流式输出
    const stream = client.stream(messages, {
      model: modelId || 'doubao-seed-2-0-pro-260215',
      temperature: 0.7,
    });

    // 创建可读流
    const readableStream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          for await (const chunk of stream) {
            if (chunk.content) {
              controller.enqueue(encoder.encode(chunk.content.toString()));
            }
          }
          controller.close();
        } catch (error) {
          console.error('Stream error:', error);
          controller.error(error);
        }
      }
    });

    return new Response(readableStream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      }
    });

  } catch (error) {
    console.error('Change analysis error:', error);
    return new Response(
      JSON.stringify({ error: '变更分析失败', details: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
