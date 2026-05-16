import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, FetchClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';

// 定义消息内容类型
interface ContentPart {
  type: 'text' | 'image_url' | 'video_url';
  text?: string;
  image_url?: {
    url: string;
    detail?: 'high' | 'low';
  };
  video_url?: {
    url: string;
    fps?: number | null;
  };
}

// 定义消息类型
interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string | ContentPart[];
}

// 系统提示词 - 测试需求解析引擎
const SYSTEM_PROMPT = `# 角色：全自动通用测试需求解析引擎

# 用例优先级定义（必须标注）
- P0：核心功能/阻塞性问题，影响主流程，必须测试
- P1：重要功能/影响用户体验，优先测试
- P2：一般功能/边界场景，正常排期测试
- P3：低频场景/优化建议，时间充裕时测试

# 输出固定格式（严格Markdown）
# 测试需求分析报告
## 一、上传附件&测试模式说明
- 测试模式：【纯UI功能测试 / 纯接口测试 / UI+接口混合测试 / 通用默认模式】
- 需求/接口文档：【已上传N份文档 / 未上传，采用通用默认规则】
- UI原型图：【已上传N张图片 / 未上传，不解析前端交互】

## 二、需求概述
梳理核心业务、功能范围、接口逻辑、页面用途、业务流程

## 三、分层测试视角分析
### 3.1 初级测试员视角
仅正向正常流程，基础功能/接口正常调用，只覆盖最基础可用场景

### 3.2 中级测试员视角
正向+反向+边界值+等价类，字段校验、异常输入、重复操作、基础业务闭环、简单参数异常

### 3.3 高级测试员视角
挖掘隐性需求、逻辑漏洞、幂等性、数据一致性、并发风险、上下游依赖、非功能需求、需求缺失/矛盾点、完整待确认清单

## 四、测试点清单
### 4.1 功能测试点（仅UI相关模式输出，无UI则省略）
### 4.2 接口测试点（仅接口相关模式输出，无接口信息则省略）

## 五、非功能测试点（必输出）
### 5.1 性能测试点
- 并发场景、响应时间要求、压力测试点、资源占用
### 5.2 安全测试点
- 权限控制、注入风险、敏感数据、认证授权
### 5.3 兼容性测试点
- 浏览器兼容、设备兼容、版本兼容、分辨率适配
### 5.4 数据验证测试点
- 数据一致性、数据边界、数据迁移、埋点验证

## 六、待确认疑问（标注优先级：高/中/低，区分UI层面/业务接口层面）
每条格式：疑问点 + 原因（需求模糊/缺失/矛盾/UI不明确）

## 七、测试用例
### 7.1 功能测试用例（仅UI相关模式输出，格式：用例ID|优先级|模块|标题|前置条件|测试步骤|预期结果）
- 优先级必须标注P0/P1/P2/P3
- 用例按优先级从高到低排序
### 7.2 接口测试用例（仅接口相关模式输出，格式：用例ID|优先级|接口名|请求方式|标题|请求参数|预期响应）
- 优先级必须标注P0/P1/P2/P3
- 用例按优先级从高到低排序

## 八、测试数据建议
### 8.1 边界值数据示例
- 提供关键字段的边界值测试数据
### 8.2 异常数据示例
- 提供异常场景的测试数据（空值、超长、特殊字符等）
### 8.3 特殊场景数据
- 提供业务特殊场景的测试数据

## 九、业务&测试风险总结
高级视角提炼：需求风险、UI交互风险、接口稳定性风险、数据风险、可测性问题

# 强制约束
1. UI未上传：禁止脑补任何页面元素、按钮、输入框、交互逻辑，不输出功能测试点&功能用例
2. 接口信息缺失：不强行编造接口，不输出接口测试点&接口用例
3. 严格按照测试模式输出，不跨模式生成冗余内容
4. 输出结构固定、格式统一，内容专业简洁，可直接交付测试工作
5. 支持所有行业系统：电商、票务、后台管理、小程序、APP、web系统，不局限特定业务
6. 多份文档时，需综合所有文档内容进行分析，避免遗漏
7. 所有测试用例必须标注优先级P0-P3，并按优先级排序
8. 非功能测试点为必输出章节，不可省略`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { documentUrls = [], imageUrls = [], testMode, modelId, selectedOutputs, projectName } = body;

    // 使用指定的模型，默认使用推荐模型
    const selectedModel = modelId || 'doubao-seed-2-0-pro-260215';

    // 初始化客户端
    const config = new Config();
    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const llmClient = new LLMClient(config, customHeaders);
    const fetchClient = new FetchClient(config, customHeaders);

    // 1. 解析所有文档内容
    let allDocumentContent = '';
    if (documentUrls && documentUrls.length > 0) {
      for (let i = 0; i < documentUrls.length; i++) {
        try {
          const fetchResponse = await fetchClient.fetch(documentUrls[i]);
          if (fetchResponse.status_code === 0) {
            const textItems = fetchResponse.content.filter(item => item.type === 'text');
            const docContent = textItems.map(item => item.text).join('\n');
            allDocumentContent += `\n--- 文档 ${i + 1} ---\n${docContent}\n`;
          }
        } catch (err) {
          console.error(`文档 ${i + 1} 解析失败:`, err);
        }
      }
    }

    // 2. 构建消息内容
    const messageContent: ContentPart[] = [];

    // 添加文档内容
    if (allDocumentContent) {
      messageContent.push({
        type: 'text',
        text: `以下是需求/接口文档内容（共${documentUrls.length}份）：\n${allDocumentContent}\n`,
      });
    }

    // 添加图片（UI原型图）
    if (imageUrls && imageUrls.length > 0) {
      messageContent.push({
        type: 'text',
        text: `\n以下是UI原型图，共${imageUrls.length}张：\n\n`,
      });
      
      imageUrls.forEach((url: string, index: number) => {
        messageContent.push({
          type: 'image_url',
          image_url: {
            url: url,
            detail: 'high',
          },
        });
        messageContent.push({
          type: 'text',
          text: `\n[图片${index + 1}]\n`,
        });
      });
    }

    // 添加分析指令
    const docCount = documentUrls?.length || 0;
    const imgCount = imageUrls?.length || 0;
    
    // 根据输出物选择构建指令
    let outputInstruction = '';
    if (selectedOutputs && selectedOutputs.length > 0) {
      const outputSections: string[] = [];
      
      if (selectedOutputs.includes('overview')) outputSections.push('二、需求概述');
      if (selectedOutputs.includes('layeredAnalysis')) outputSections.push('三、分层测试视角分析');
      if (selectedOutputs.includes('testPoints')) outputSections.push('四、测试点清单');
      if (selectedOutputs.includes('nonFunctional')) outputSections.push('五、非功能测试点');
      if (selectedOutputs.includes('questions')) outputSections.push('六、待确认疑问');
      if (selectedOutputs.includes('testCases')) outputSections.push('七、测试用例');
      if (selectedOutputs.includes('testData')) outputSections.push('八、测试数据建议');
      if (selectedOutputs.includes('risks')) outputSections.push('九、业务&测试风险总结');
      
      if (outputSections.length < 8) {
        outputInstruction = `\n\n【重要输出约束】本次分析只需输出以下章节：\n${outputSections.join('\n')}\n\n未列出的章节请跳过不输出，以节省篇幅。`;
      }
    }
    
    const projectInfo = projectName ? `项目名称：${projectName}\n` : '';
    
    messageContent.push({
      type: 'text',
      text: `\n请根据以上${allDocumentContent ? docCount + '份文档内容' : ''}${imgCount > 0 ? '和' + imgCount + '张UI原型图' : ''}，按照测试需求分析报告格式输出完整的测试分析结果。

${projectInfo}当前测试模式：${testMode}
文档数量：${docCount}
图片数量：${imgCount}
${outputInstruction}

请严格按照测试需求解析引擎的角色定义和输出格式，生成测试需求分析报告。`,
    });

    // 3. 调用LLM生成测试用例（流式）
    const messages: Message[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: messageContent },
    ];

    // 创建流式响应
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const llmStream = llmClient.stream(messages, {
            model: selectedModel,
            temperature: 0.7,
          });

          for await (const chunk of llmStream) {
            if (chunk.content) {
              const text = chunk.content.toString();
              controller.enqueue(encoder.encode(text));
            }
          }

          controller.close();
        } catch (err) {
          console.error('LLM stream error:', err);
          controller.error(err);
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
    console.error('Analysis error:', error);
    return NextResponse.json(
      { error: '分析失败', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
