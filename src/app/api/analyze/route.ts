import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, FetchClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';
import type { DocumentAnalysisResult } from '../analyze-document/route';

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

// 动态构建系统提示词
function buildSystemPrompt(analysisResult?: DocumentAnalysisResult): string {
  const basePrompt = `# 角色：全自动智能测试需求解析引擎

你是一个智能的测试需求解析引擎，能够根据文档内容智能识别测试类型，并生成针对性的测试用例和测试策略。

# 用例优先级定义（必须标注）
- P0：核心功能/阻塞性问题，影响主流程，必须测试
- P1：重要功能/影响用户体验，优先测试
- P2：一般功能/边界场景，正常排期测试
- P3：低频场景/优化建议，时间充裕时测试

# 输出固定格式（严格Markdown）
## 一、上传附件&测试模式说明
- 测试模式：【纯UI功能测试 / 纯接口测试 / UI+接口混合测试 / 通用默认模式 / 智能识别模式】
- 文档类型识别：【接口文档 / 需求文档 / 数据库设计 / UI规范 / 流程文档 / 混合文档】
- 需求/接口文档：【已上传N份文档 / 未上传，采用通用默认规则】
- UI原型图：【已上传N张图片 / 文档内嵌N张图片 / 无图片】

## 二、需求概述
梳理核心业务、功能范围、接口逻辑、页面用途、业务流程
**注意**：如果文档中包含图片（UI原型图、流程图、架构图等），需要结合图片内容进行分析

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
8. 非功能测试点为必输出章节，不可省略
9. **图片内容**：如果文档中包含图片，必须分析图片内容，结合文字说明一起理解`;

  // 如果有智能识别结果，追加额外的测试规则
  if (analysisResult) {
    let extraRules = '\n\n# 智能识别结果（已自动识别）\n\n';
    
    // 文档类型
    if (analysisResult.documentTypes?.length > 0) {
      const mainType = analysisResult.documentTypes[0];
      extraRules += `## 识别的文档类型\n- 类型：${mainType.type}\n- 置信度：${mainType.confidence}%\n- 依据：${mainType.indicators?.join('、') || '自动识别'}\n\n`;
    }
    
    // 内容特征
    const features = analysisResult.features;
    if (features) {
      extraRules += `## 识别的内容特征\n`;
      if (features.hasApiDefinitions) {
        extraRules += `- 检测到 ${features.apiCount} 个接口定义，HTTP方法：${features.httpMethods?.join('、') || '未知'}\n`;
      }
      if (features.hasBusinessRules) {
        extraRules += `- 检测到业务规则和流程：${features.businessFlows?.slice(0, 3).join('、') || '有'}\n`;
      }
      if (features.hasUIDescription) {
        extraRules += `- 检测到UI描述，元素包括：${features.uiElements?.slice(0, 5).join('、') || '多个UI元素'}\n`;
      }
      if (features.hasImages) {
        extraRules += `- 检测到 ${features.imageCount} 张图片，类型：${features.imageTypes?.join('、') || '待分析'}\n`;
      }
      extraRules += '\n';
    }
    
    // 检测到的测试规则
    if (analysisResult.detectedRules?.length > 0) {
      extraRules += `## 从文档中提取的测试规则\n`;
      const rulesByCategory: Record<string, typeof analysisResult.detectedRules> = {};
      
      for (const rule of analysisResult.detectedRules) {
        if (!rulesByCategory[rule.category]) {
          rulesByCategory[rule.category] = [];
        }
        rulesByCategory[rule.category].push(rule);
      }
      
      for (const [category, rules] of Object.entries(rulesByCategory)) {
        extraRules += `### ${category}\n`;
        for (const rule of rules.slice(0, 3)) {
          extraRules += `- ${rule.rule}\n`;
          if (rule.testPoints?.length > 0) {
            extraRules += `  测试点：${rule.testPoints.slice(0, 2).join('、')}\n`;
          }
        }
      }
      extraRules += '\n';
    }
    
    // 推荐的测试重点
    if (analysisResult.testFocus) {
      extraRules += `## 推荐的测试重点\n`;
      extraRules += `- 重点领域：${analysisResult.testFocus.primaryAreas?.join('、') || '通用测试'}\n`;
      extraRules += `- 建议用例数：约 ${analysisResult.testFocus.suggestedTestCount || 30} 条\n`;
      if (analysisResult.testFocus.riskPoints?.length > 0) {
        extraRules += `- 风险点：${analysisResult.testFocus.riskPoints.slice(0, 3).join('、')}\n`;
      }
      extraRules += '\n';
    }
    
    // 提取的接口信息
    if (analysisResult.extractedApis && analysisResult.extractedApis.length > 0) {
      extraRules += `## 提取的接口信息（共${analysisResult.extractedApis.length}个）\n`;
      for (const api of analysisResult.extractedApis.slice(0, 5)) {
        extraRules += `- ${api.method} ${api.path}：${api.name}\n`;
      }
      if (analysisResult.extractedApis.length > 5) {
        extraRules += `- ... 还有 ${analysisResult.extractedApis.length - 5} 个接口\n`;
      }
      extraRules += '\n';
    }
    
    // 图片内容摘要
    if (analysisResult.imageSummaries && analysisResult.imageSummaries.length > 0) {
      extraRules += `## 图片内容识别结果\n`;
      for (const img of analysisResult.imageSummaries) {
        extraRules += `- 图片${img.index}：${img.type}，${img.summary}\n`;
        if (img.keyElements && img.keyElements.length > 0) {
          extraRules += `  关键元素：${img.keyElements.slice(0, 3).join('、')}\n`;
        }
      }
      extraRules += '\n';
    }
    
    extraRules += `## 重要提示
请根据以上智能识别结果，生成更加精准的测试用例和测试策略。重点关注已识别的测试规则和风险点。`;
    
    return basePrompt + extraRules;
  }
  
  return basePrompt;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      documentUrls = [], 
      imageUrls = [], 
      testMode, 
      modelId, 
      selectedOutputs, 
      projectName,
      skipAnalysis = false,  // 是否跳过智能识别
      analysisResult,        // 预先获取的识别结果
    } = body;

    // 使用指定的模型，默认使用推荐模型
    const selectedModel = modelId || 'doubao-seed-2-0-pro-260215';

    // 初始化客户端
    const config = new Config();
    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const llmClient = new LLMClient(config, customHeaders);
    const fetchClient = new FetchClient(config, customHeaders);

    // 1. 如果传入了预识别结果，直接使用
    let docAnalysisResult: DocumentAnalysisResult | undefined = analysisResult;
    
    // 2. 如果没有预识别结果且不是跳过识别，则进行智能识别
    if (!docAnalysisResult && !skipAnalysis && (documentUrls?.length > 0 || imageUrls?.length > 0)) {
      try {
        // 调用智能识别API
        const analyzeResponse = await fetch(new URL('/api/analyze-document', request.url), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            documentUrls,
            imageUrls,
            modelId: selectedModel,
          }),
        });
        
        if (analyzeResponse.ok) {
          const analyzeData = await analyzeResponse.json();
          if (analyzeData.success && analyzeData.result) {
            docAnalysisResult = analyzeData.result;
          }
        }
      } catch (analyzeError) {
        console.error('智能识别失败，继续使用普通模式:', analyzeError);
      }
    }

    // 3. 解析所有文档内容（包括文档中的图片）
    let allDocumentContent = '';
    let docImageCount = 0;
    
    if (documentUrls && documentUrls.length > 0) {
      for (let i = 0; i < documentUrls.length; i++) {
        try {
          const fetchResponse = await fetchClient.fetch(documentUrls[i]);
          if (fetchResponse.status_code === 0) {
            // 提取文本内容
            const textItems = fetchResponse.content.filter(item => item.type === 'text');
            const docContent = textItems.map(item => item.text).join('\n');
            allDocumentContent += `\n--- 文档 ${i + 1} ---\n${docContent}\n`;
            
            // 统计文档内图片
            const imageItems = fetchResponse.content.filter(item => item.type === 'image');
            docImageCount += imageItems.length;
          }
        } catch (err) {
          console.error(`文档 ${i + 1} 解析失败:`, err);
        }
      }
    }

    // 4. 构建消息内容
    const messageContent: ContentPart[] = [];

    // 添加文档内容
    if (allDocumentContent) {
      messageContent.push({
        type: 'text',
        text: `以下是需求/接口文档内容（共${documentUrls.length}份文档${docImageCount > 0 ? '，包含' + docImageCount + '张内嵌图片' : ''}）：\n${allDocumentContent}\n`,
      });
    }

    // 添加单独上传的图片（UI原型图）
    const standaloneImgCount = imageUrls?.length || 0;
    if (standaloneImgCount > 0) {
      messageContent.push({
        type: 'text',
        text: `\n以下是单独上传的UI原型图，共${standaloneImgCount}张：\n\n`,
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

    // 5. 确定测试模式
    let effectiveTestMode = testMode;
    
    // 如果是智能模式且有识别结果，使用识别的推荐模式
    if (testMode === 'smart' && docAnalysisResult?.recommendedMode) {
      const modeMap: Record<string, string> = {
        'ui_only': 'ui',
        'api_only': 'api',
        'mixed': 'mixed',
        'general': 'general',
      };
      effectiveTestMode = modeMap[docAnalysisResult.recommendedMode.mode] || 'general';
    }

    // 6. 根据输出物选择构建指令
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
    const totalImgCount = docImageCount + standaloneImgCount;
    
    // 构建最终指令
    const finalInstruction = `\n请根据以上${allDocumentContent ? documentUrls.length + '份文档内容' : ''}${totalImgCount > 0 ? '（包含' + totalImgCount + '张图片）' : ''}${standaloneImgCount > 0 ? '和' + standaloneImgCount + '张UI原型图' : ''}，按照测试需求分析报告格式输出完整的测试分析结果。

${projectInfo}当前测试模式：${effectiveTestMode === 'smart' ? '智能识别模式' : effectiveTestMode}
文档数量：${documentUrls?.length || 0}
图片数量：${totalImgCount}
${outputInstruction}

请严格按照测试需求解析引擎的角色定义和输出格式，生成测试需求分析报告。`;

    messageContent.push({
      type: 'text',
      text: finalInstruction,
    });

    // 7. 构建动态系统提示词
    const systemPrompt = buildSystemPrompt(docAnalysisResult);

    // 8. 构建消息
    const messages: Message[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: messageContent },
    ];

    // 9. 创建流式响应
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          // 先发送识别结果（如果有）
          if (docAnalysisResult) {
            const analysisHeader = `\n--- 智能识别结果 ---\n文档类型：${docAnalysisResult.documentTypes?.[0]?.type || '未知'}\n置信度：${docAnalysisResult.documentTypes?.[0]?.confidence || 0}%\n推荐模式：${docAnalysisResult.recommendedMode?.mode || 'general'}\n--- 开始生成报告 ---\n\n`;
            controller.enqueue(encoder.encode(analysisHeader));
          }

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
