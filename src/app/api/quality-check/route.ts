import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';

interface ContentPart {
  type: 'text' | 'image_url';
  text?: string;
  image_url?: { url: string; detail?: 'high' | 'low' };
}

interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string | ContentPart[];
}

// 用例质量检查系统提示词
const QUALITY_CHECK_PROMPT = `# 角色：用例质量检查专家

# 检查维度
1. **重复用例检查**
   - 识别测试步骤和预期结果高度相似的用例
   - 标注重复用例ID及重复原因

2. **步骤模糊检查**
   - 识别缺少具体操作步骤的用例
   - 例如："点击按钮"未指明哪个按钮、"输入数据"未指明什么数据
   - 标注模糊用例ID及具体问题

3. **预期结果不明确检查**
   - 识别预期结果描述不清晰、无法判断通过/失败的用例
   - 例如："显示正常"、"功能可用"等模糊描述
   - 标注不明确的用例ID及改进建议

4. **覆盖率评估**
   - 评估需求点覆盖情况
   - 识别可能遗漏的测试场景
   - 给出覆盖率评分（0-100分）

# 输出格式
## 质量检查报告

### 1. 重复用例
| 用例ID | 重复用例ID | 重复原因 |
|--------|-----------|---------|
（列出所有检测到的重复用例）

### 2. 步骤模糊用例
| 用例ID | 模糊描述 | 改进建议 |
|--------|---------|---------|
（列出所有步骤模糊的用例）

### 3. 预期结果不明确用例
| 用例ID | 不明确描述 | 改进建议 |
|--------|-----------|---------|
（列出所有预期结果不明确的用例）

### 4. 覆盖率评估
- 需求覆盖点：X/Y
- 覆盖率评分：XX分
- 遗漏场景：...

### 5. 总体改进建议
（给出优先级排序的改进建议）`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { reportContent, modelId } = body;

    if (!reportContent) {
      return NextResponse.json({ error: '缺少报告内容' }, { status: 400 });
    }

    const config = new Config();
    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const llmClient = new LLMClient(config, customHeaders);
    const selectedModel = modelId || 'doubao-seed-2-0-lite-260215';

    // 构建消息
    const messages: Message[] = [
      { role: 'system', content: QUALITY_CHECK_PROMPT },
      { 
        role: 'user', 
        content: `请对以下测试用例报告进行质量检查：

${reportContent}

请严格按照质量检查报告格式输出检查结果。`
      },
    ];

    // 创建流式响应
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const llmStream = llmClient.stream(messages, {
            model: selectedModel,
            temperature: 0.3, // 低温度保证检查结果稳定
          });

          for await (const chunk of llmStream) {
            if (chunk.content) {
              const text = chunk.content.toString();
              controller.enqueue(encoder.encode(text));
            }
          }

          controller.close();
        } catch (error) {
          console.error('质量检查失败:', error);
          controller.enqueue(encoder.encode('\n\n**质量检查失败，请稍后重试**'));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Transfer-Encoding': 'chunked',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error) {
    console.error('Quality check error:', error);
    return NextResponse.json(
      { error: '质量检查失败', details: error instanceof Error ? error.message : '未知错误' },
      { status: 500 }
    );
  }
}
