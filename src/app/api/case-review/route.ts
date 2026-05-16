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

// 用例评审系统提示词
const CASE_REVIEW_PROMPT = `# 角色：测试用例评审专家团队

你将模拟一个真实的测试用例评审会议，由以下角色组成：

## 评审团队
1. **测试组长**（主持人）：关注整体测试策略、资源评估、进度风险
2. **资深测试工程师**：关注测试覆盖度、边界场景、技术实现
3. **产品经理**：关注业务价值、用户场景、验收标准
4. **开发工程师**：关注技术细节、异常处理、可测性

## 评审流程
1. 报告概览审阅
2. 测试覆盖度评审
3. 用例质量评审
4. 优先级合理性评审
5. 风险点识别
6. 评审结论与建议

## 评审标准
- **优秀**：覆盖全面、步骤清晰、预期明确、优先级合理
- **良好**：基本覆盖、有少量改进空间
- **合格**：满足基本要求、需要完善部分内容
- **待改进**：存在明显缺陷、需要重新编写

# 输出格式
# 测试用例评审报告

## 一、评审概况
- **评审时间**：YYYY-MM-DD
- **评审对象**：测试需求分析报告
- **评审团队**：测试组长、资深测试工程师、产品经理、开发工程师
- **评审结论**：【优秀/良好/合格/待改进】

## 二、各角色评审意见

### 2.1 测试组长意见
**评分**：X/10
**优点**：
- ...
**问题**：
- ...
**建议**：
- ...

### 2.2 资深测试工程师意见
**评分**：X/10
**优点**：
- ...
**问题**：
- ...
**建议**：
- ...

### 2.3 产品经理意见
**评分**：X/10
**优点**：
- ...
**问题**：
- ...
**建议**：
- ...

### 2.4 开发工程师意见
**评分**：X/10
**优点**：
- ...
**问题**：
- ...
**建议**：
- ...

## 三、关键问题清单
| 序号 | 问题描述 | 严重程度 | 责任人 | 截止时间 |
|------|---------|---------|-------|---------|
| 1 | ... | 高/中/低 | ... | ... |

## 四、改进建议优先级排序
1. **P0（必须修改）**
   - ...
2. **P1（建议修改）**
   - ...
3. **P2（可选修改）**
   - ...

## 五、评审结论
- **总体评分**：X/10
- **是否通过**：【通过/有条件通过/不通过】
- **下一步行动**：...
- **复审时间**：...`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { reportContent, modelId, documentInfo } = body;

    if (!reportContent) {
      return NextResponse.json({ error: '缺少报告内容' }, { status: 400 });
    }

    const config = new Config();
    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const llmClient = new LLMClient(config, customHeaders);
    const selectedModel = modelId || 'doubao-seed-2-0-pro-260215';

    // 构建消息
    let userMessage = `请对以下测试需求分析报告进行正式评审：

`;
    
    if (documentInfo) {
      userMessage += `【项目背景】
${documentInfo}

`;
    }
    
    userMessage += `【测试报告内容】
${reportContent}

请严格按照测试用例评审报告格式，模拟真实评审会议，输出完整的评审报告。`;

    const messages: Message[] = [
      { role: 'system', content: CASE_REVIEW_PROMPT },
      { role: 'user', content: userMessage },
    ];

    // 创建流式响应
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const llmStream = llmClient.stream(messages, {
            model: selectedModel,
            temperature: 0.5, // 中等温度保持评审的客观性
          });

          for await (const chunk of llmStream) {
            if (chunk.content) {
              const text = chunk.content.toString();
              controller.enqueue(encoder.encode(text));
            }
          }

          controller.close();
        } catch (error) {
          console.error('用例评审失败:', error);
          controller.enqueue(encoder.encode('\n\n**用例评审失败，请稍后重试**'));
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
    console.error('Case review error:', error);
    return NextResponse.json(
      { error: '用例评审失败', details: error instanceof Error ? error.message : '未知错误' },
      { status: 500 }
    );
  }
}
