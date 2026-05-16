import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, FetchClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';

// 定义消息内容类型（与analyze/route.ts保持一致）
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

// 文档分析结果接口
export interface DocumentAnalysisResult {
  // 文档类型识别
  documentTypes: {
    type: 'requirement' | 'api' | 'database' | 'workflow' | 'ui_spec' | 'mixed' | 'unknown';
    confidence: number;
    indicators: string[];
  }[];
  
  // 内容特征
  features: {
    hasApiDefinitions: boolean;
    apiCount: number;
    httpMethods: string[];
    hasBusinessRules: boolean;
    businessFlows: string[];
    hasUIDescription: boolean;
    uiElements: string[];
    hasDataModel: boolean;
    dataEntities: string[];
    hasImages: boolean;
    imageCount: number;
    imageTypes: string[];
  };
  
  // 推荐测试模式
  recommendedMode: {
    mode: 'ui_only' | 'api_only' | 'mixed' | 'general';
    reason: string;
  };
  
  // 检测到的测试规则
  detectedRules: {
    category: string;
    rule: string;
    source: string;
    testPoints: string[];
  }[];
  
  // 测试重点
  testFocus: {
    primaryAreas: string[];
    suggestedTestCount: number;
    riskPoints: string[];
  };
  
  // 提取的接口信息（如果有）
  extractedApis?: {
    name: string;
    method: string;
    path: string;
    parameters: string[];
    description: string;
  }[];
  
  // 提取的业务流程（如果有）
  extractedFlows?: {
    name: string;
    steps: string[];
    actors: string[];
  }[];
  
  // 图片内容摘要（如果有）
  imageSummaries?: {
    index: number;
    type: string;
    summary: string;
    keyElements: string[];
  }[];
}

// 系统提示词 - 智能文档分析
const DOCUMENT_ANALYSIS_PROMPT = `# 角色：智能文档分析引擎

你是一个专业的测试文档分析引擎，能够智能识别文档类型、提取测试相关信息，并生成针对性的测试策略。

# 分析任务

## 1. 文档类型识别
根据文档内容判断文档类型：
- **api**：接口文档，包含API定义、请求参数、响应格式等
- **requirement**：需求文档，包含业务需求、功能描述、用户场景等
- **database**：数据库设计文档，包含表结构、字段定义、约束等
- **ui_spec**：UI规范文档，包含页面布局、交互设计、视觉规范等
- **workflow**：流程文档，包含业务流程、审批流程、数据流转等
- **mixed**：混合文档，包含多种类型内容
- **unknown**：无法识别的类型

## 2. 内容特征提取
分析文档中的关键特征：
- 接口定义：API数量、HTTP方法、参数结构
- 业务规则：条件判断、状态转换、数据校验规则
- UI描述：页面元素、交互逻辑、布局结构
- 数据模型：实体关系、字段约束、索引设计
- 图片内容：UI原型、流程图、架构图、数据模型图

## 3. 测试规则检测
从文档内容中提取测试规则，分类为：
- **基础校验**：参数必填、类型校验、格式校验、长度限制
- **异常场景**：边界值、空值、非法输入、并发冲突
- **逻辑合规**：业务规则、状态流转、权限控制、数据一致性
- **安全校验**：认证授权、注入防护、敏感数据、越权访问
- **性能测试**：响应时间、并发量、资源占用

## 4. 测试策略生成
根据文档内容生成针对性测试策略，包括：
- 测试重点领域
- 建议测试用例数量
- 风险点识别
- 推荐测试模式

# 输出格式

严格按照以下JSON格式输出，不要有任何额外的文字：

\`\`\`json
{
  "documentTypes": [
    {
      "type": "文档类型",
      "confidence": 置信度(0-100的整数),
      "indicators": ["识别依据1", "识别依据2"]
    }
  ],
  "features": {
    "hasApiDefinitions": 是否包含接口定义,
    "apiCount": 接口数量,
    "httpMethods": ["GET", "POST"],
    "hasBusinessRules": 是否包含业务规则,
    "businessFlows": ["流程1", "流程2"],
    "hasUIDescription": 是否包含UI描述,
    "uiElements": ["元素1", "元素2"],
    "hasDataModel": 是否包含数据模型,
    "dataEntities": ["实体1", "实体2"],
    "hasImages": 是否包含图片,
    "imageCount": 图片数量,
    "imageTypes": ["UI原型", "流程图"]
  },
  "recommendedMode": {
    "mode": "推荐测试模式(ui_only/api_only/mixed/general)",
    "reason": "推荐原因"
  },
  "detectedRules": [
    {
      "category": "规则类别",
      "rule": "具体规则",
      "source": "来源文档片段",
      "testPoints": ["测试点1", "测试点2"]
    }
  ],
  "testFocus": {
    "primaryAreas": ["重点领域1", "重点领域2"],
    "suggestedTestCount": 建议用例数(整数),
    "riskPoints": ["风险点1", "风险点2"]
  },
  "extractedApis": [
    {
      "name": "接口名称",
      "method": "HTTP方法",
      "path": "接口路径",
      "parameters": ["参数1", "参数2"],
      "description": "接口描述"
    }
  ],
  "extractedFlows": [
    {
      "name": "流程名称",
      "steps": ["步骤1", "步骤2"],
      "actors": ["参与者1"]
    }
  ],
  "imageSummaries": [
    {
      "index": 图片索引,
      "type": "图片类型(UI原型/流程图/架构图/数据模型图/其他)",
      "summary": "图片内容摘要",
      "keyElements": ["关键元素1", "关键元素2"]
    }
  ]
}
\`\`\`

# 重要提示
1. 仔细分析文档中的每一个细节，不要遗漏重要信息
2. 对于图片内容，要结合图片和周围的文字一起理解
3. 测试规则要具体、可执行，不要泛泛而谈
4. 风险点要针对文档内容的具体问题，不要空泛
5. 输出必须是有效的JSON格式，不要有任何额外文字`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { documentUrls = [], imageUrls = [], modelId } = body;

    console.log('[analyze-document] 请求参数:', { 
      documentUrls: documentUrls?.length || 0, 
      imageUrls: imageUrls?.length || 0, 
      modelId 
    });

    if (!documentUrls?.length && !imageUrls?.length) {
      return NextResponse.json(
        { error: '请提供文档或图片', success: false },
        { status: 400 }
      );
    }

    // 初始化客户端
    const config = new Config();
    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const llmClient = new LLMClient(config, customHeaders);
    const fetchClient = new FetchClient(config, customHeaders);

    // 选择模型
    const selectedModel = modelId || 'doubao-seed-2-0-pro-260215';

    // 构建消息内容
    const messageContent: ContentPart[] = [];

    // 1. 解析所有文档内容（包括文档中的图片）
    let totalImageCount = 0;
    const imageTypeSet = new Set<string>();

    if (documentUrls && documentUrls.length > 0) {
      messageContent.push({
        type: 'text',
        text: `# 待分析文档内容（共${documentUrls.length}份文档）\n\n`,
      });

      for (let i = 0; i < documentUrls.length; i++) {
        try {
          console.log(`[analyze-document] 解析文档 ${i + 1}:`, documentUrls[i]);
          const fetchResponse = await fetchClient.fetch(documentUrls[i]);
          
          console.log(`[analyze-document] 文档 ${i + 1} 解析结果:`, fetchResponse.status_code, 
            `内容数量: ${fetchResponse.content?.length || 0}`);
          
          if (fetchResponse.status_code === 0 && fetchResponse.content?.length) {
            messageContent.push({
              type: 'text',
              text: `## --- 文档 ${i + 1} ---\n\n`,
            });

            // 处理文档中的所有内容
            for (const item of fetchResponse.content) {
              if (item.type === 'text' && item.text) {
                messageContent.push({
                  type: 'text',
                  text: item.text + '\n',
                });
              } else if (item.type === 'image') {
                // 文档中嵌入的图片 - 打印调试信息
                console.log('[analyze-document] 发现图片:', JSON.stringify(item, null, 2));
                // 尝试多种可能的 URL 字段名
                const imgItem = item as unknown as Record<string, unknown>;
                const imgUrl = (imgItem.url as string) || (imgItem.image_url as string) || (imgItem.src as string) || '';
                
                if (imgUrl) {
                  totalImageCount++;
                  messageContent.push({
                    type: 'text',
                    text: `\n[文档内嵌图片 ${totalImageCount}]\n`,
                  });
                  messageContent.push({
                    type: 'image_url',
                    image_url: {
                      url: imgUrl,
                      detail: 'high',
                    },
                  });
                  imageTypeSet.add('文档内嵌图片');
                } else {
                  // 图片URL无效，跳过
                  messageContent.push({
                    type: 'text',
                    text: `\n[文档内嵌图片 - 无法获取URL，已跳过]\n`,
                  });
                }
              } else if (item.type === 'link') {
                // 链接类型
                const linkItem = item as { type: 'link'; url?: string; title?: string };
                if (linkItem.url) {
                  messageContent.push({
                    type: 'text',
                    text: `\n[链接: ${linkItem.title || linkItem.url}](${linkItem.url})\n`,
                  });
                }
              }
            }

            messageContent.push({
              type: 'text',
              text: '\n',
            });
          } else {
            console.log(`[analyze-document] 文档 ${i + 1} 无内容或解析失败`);
          }
        } catch (err) {
          console.error(`文档 ${i + 1} 解析失败:`, err);
        }
      }
    }

    // 2. 处理单独上传的图片（UI原型图等）
    if (imageUrls && imageUrls.length > 0) {
      const validImageUrls = imageUrls.filter((url: string) => url && typeof url === 'string' && url.trim() !== '');
      if (validImageUrls.length > 0) {
        messageContent.push({
          type: 'text',
          text: `\n# 单独上传的图片（共${validImageUrls.length}张）\n\n`,
        });

        for (let i = 0; i < validImageUrls.length; i++) {
          totalImageCount++;
          messageContent.push({
            type: 'text',
            text: `\n[图片 ${i + 1}]\n`,
          });
          messageContent.push({
            type: 'image_url',
            image_url: {
              url: validImageUrls[i],
              detail: 'high',
            },
          });
          imageTypeSet.add('独立图片');
        }
      }
    }

    // 3. 添加分析指令
    messageContent.push({
      type: 'text',
      text: `

# 分析要求

请对以上${documentUrls?.length || 0}份文档${imageUrls?.length ? '和' + imageUrls.length + '张图片' : ''}进行智能分析：

1. 识别文档类型（接口文档/需求文档/UI规范/数据库设计/流程文档/混合文档）
2. 提取关键内容特征（接口定义、业务规则、UI元素、数据模型等）
3. 分析图片内容（UI原型图、流程图、架构图等），结合文字说明理解
4. 检测文档中蕴含的测试规则和测试点
5. 生成针对性的测试策略建议

请严格按照指定的JSON格式输出分析结果。`,
    });

    // 验证并清理消息内容 - 移除无效的图片URL
    const validMessageContent: ContentPart[] = [];
    for (let i = 0; i < messageContent.length; i++) {
      const item = messageContent[i];
      if (item.type === 'image_url') {
        // 检查图片URL是否有效
        const imgUrl = item.image_url?.url;
        if (imgUrl && typeof imgUrl === 'string' && imgUrl.trim() !== '') {
          validMessageContent.push(item);
        } else {
          console.log(`[analyze-document] 跳过无效的图片URL，位置: ${i}`);
        }
      } else {
        validMessageContent.push(item);
      }
    }

    console.log(`[analyze-document] 有效消息内容数量: ${validMessageContent.length}`);

    // 检查是否有足够的内容进行分析
    const hasTextContent = validMessageContent.some((item: ContentPart) => item.type === 'text' && item.text?.trim() !== '');
    if (!hasTextContent) {
      console.error('[analyze-document] 没有有效的文本内容');
      return NextResponse.json(
        { error: '文档内容为空或解析失败，请检查上传的文件' },
        { status: 400 }
      );
    }

    // 4. 调用LLM进行分析
    const messages: Message[] = [
      { role: 'system', content: DOCUMENT_ANALYSIS_PROMPT },
      { role: 'user', content: validMessageContent },
    ];

    // 收集完整响应
    let fullResponse = '';
    const llmStream = llmClient.stream(messages, {
      model: selectedModel,
      temperature: 0.3, // 较低温度保证输出稳定
    });

    for await (const chunk of llmStream) {
      if (chunk.content) {
        fullResponse += chunk.content.toString();
      }
    }

    // 5. 解析JSON结果
    let analysisResult: DocumentAnalysisResult;
    
    try {
      // 尝试提取JSON部分
      const jsonMatch = fullResponse.match(/```json\s*([\s\S]*?)\s*```/);
      const jsonStr = jsonMatch ? jsonMatch[1] : fullResponse;
      analysisResult = JSON.parse(jsonStr);
      
      // 补充图片统计信息
      if (analysisResult.features) {
        analysisResult.features.hasImages = totalImageCount > 0;
        analysisResult.features.imageCount = totalImageCount;
        analysisResult.features.imageTypes = Array.from(imageTypeSet);
      }
    } catch (parseError) {
      console.error('JSON解析失败:', parseError);
      console.error('原始响应:', fullResponse);
      
      // 返回默认结果
      analysisResult = {
        documentTypes: [{
          type: 'unknown',
          confidence: 50,
          indicators: ['文档内容解析异常'],
        }],
        features: {
          hasApiDefinitions: false,
          apiCount: 0,
          httpMethods: [],
          hasBusinessRules: false,
          businessFlows: [],
          hasUIDescription: false,
          uiElements: [],
          hasDataModel: false,
          dataEntities: [],
          hasImages: totalImageCount > 0,
          imageCount: totalImageCount,
          imageTypes: Array.from(imageTypeSet),
        },
        recommendedMode: {
          mode: 'general',
          reason: '文档内容解析异常，使用通用测试模式',
        },
        detectedRules: [],
        testFocus: {
          primaryAreas: ['通用功能测试'],
          suggestedTestCount: 20,
          riskPoints: ['文档解析异常，建议人工审核'],
        },
      };
    }

    return NextResponse.json({
      success: true,
      result: analysisResult,
      rawContent: process.env.NODE_ENV === 'development' ? fullResponse : undefined,
    });

  } catch (error) {
    console.error('文档分析错误:', error);
    return NextResponse.json(
      { 
        error: '文档分析失败', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}
