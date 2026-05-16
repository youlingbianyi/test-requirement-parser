/**
 * 内置缺陷诊断案例库
 * 包含50+个各种类型、各种难度的经典测试场景案例
 */

import { BugCase, BugType, DifficultyLevel } from './db';

// 问题类型配置
export const BUG_TYPE_CONFIG: Record<BugType, { name: string; color: string; icon: string }> = {
  function_error: { name: '功能异常', color: 'text-red-500', icon: 'AlertCircle' },
  data_issue: { name: '数据问题', color: 'text-orange-500', icon: 'Database' },
  performance: { name: '性能问题', color: 'text-yellow-500', icon: 'Gauge' },
  compatibility: { name: '兼容问题', color: 'text-purple-500', icon: 'Layers' },
  security: { name: '安全问题', color: 'text-pink-500', icon: 'Shield' },
  environment: { name: '环境问题', color: 'text-blue-500', icon: 'Server' },
};

// 难度配置
export const DIFFICULTY_CONFIG: Record<DifficultyLevel, { name: string; stars: number; description: string }> = {
  junior: { name: '初级', stars: 2, description: '适合0-2年测试经验' },
  intermediate: { name: '中级', stars: 3, description: '适合2-5年测试经验' },
  senior: { name: '高级', stars: 4, description: '适合5年以上测试经验' },
};

// 辅助函数：创建案例
function createCase(
  title: string,
  bugType: BugType,
  difficulty: DifficultyLevel,
  tags: string[],
  symptom: {
    description: string;
    environment: string;
    reproduceSteps: string[];
    expectedResult: string;
    actualResult: string;
    errorInfo?: string;
  },
  questions: {
    possibleCauses: string;
    investigateSteps: string;
    neededInfo: string;
  },
  reference: {
    causes: string[];
    investigateProcess: string;
    solution: string;
    keyPoints: string[];
  }
): Omit<BugCase, 'id' | 'createdAt' | 'updatedAt' | 'practiceCount'> {
  return {
    title,
    bugType,
    difficulty,
    tags,
    source: 'builtin',
    symptom,
    questions,
    reference,
    scoringCriteria: {
      causeCoverage: 40,
      investigateLogic: 35,
      completeness: 25,
    },
  };
}

// ==================== 初级案例 (20个) ====================
const juniorCases: Omit<BugCase, 'id' | 'createdAt' | 'updatedAt' | 'practiceCount'>[] = [
  // 功能异常类
  createCase(
    '登录按钮点击无反应',
    'function_error',
    'junior',
    ['登录', '前端', '事件'],
    {
      description: '用户输入正确的用户名和密码后，点击"登录"按钮，页面无任何反应，也无错误提示。',
      environment: 'Chrome浏览器，Windows系统',
      reproduceSteps: ['打开登录页面', '输入正确的用户名和密码', '点击"登录"按钮'],
      expectedResult: '跳转到首页',
      actualResult: '无任何反应',
    },
    {
      possibleCauses: '请列举可能导致这个问题的原因（至少3个）',
      investigateSteps: '你会如何排查这个问题？请描述排查步骤和顺序',
      neededInfo: '你需要什么工具或信息来辅助定位问题？',
    },
    {
      causes: [
        '前端JS报错导致事件未绑定成功',
        '表单校验未通过但未显示错误提示',
        '按钮被禁用状态但样式未更新',
        '接口请求超时未处理',
        '浏览器缓存了旧版本JS文件',
      ],
      investigateProcess: `1. 打开浏览器开发者工具（F12）→ Console面板查看是否有JS错误
2. Network面板 → 检查点击时是否有接口请求发出
3. Elements面板 → 检查按钮是否有disabled属性
4. Sources面板 → 检查点击事件是否正确绑定
5. 清除浏览器缓存后重试`,
      solution: `1. 修复JS错误，添加try-catch错误处理
2. 完善表单校验的错误提示展示
3. 添加按钮loading状态和超时提示
4. 添加前端版本号控制缓存`,
      keyPoints: ['前端调试优先使用开发者工具', '先排除JS错误，再检查网络请求', '注意浏览器缓存问题'],
    }
  ),

  createCase(
    '搜索结果为空',
    'function_error',
    'junior',
    ['搜索', '接口', '参数'],
    {
      description: '用户输入关键词搜索时，明明有匹配的数据，但搜索结果却显示为空。',
      environment: '生产环境，所有浏览器',
      reproduceSteps: ['进入商品列表页', '在搜索框输入已存在的商品名称', '点击搜索按钮'],
      expectedResult: '显示匹配的商品列表',
      actualResult: '显示"暂无数据"',
    },
    {
      possibleCauses: '请分析可能导致搜索无结果的原因',
      investigateSteps: '你会如何定位是前端问题还是后端问题？',
      neededInfo: '你需要查看哪些信息来确认问题原因？',
    },
    {
      causes: [
        '搜索关键词被转义或编码错误',
        '接口参数传递错误',
        '数据库查询条件有误',
        '搜索索引未更新',
        '前后端字符编码不一致',
      ],
      investigateProcess: `1. 打开开发者工具Network面板，检查搜索接口请求
2. 查看请求参数是否正确传递
3. 查看接口返回的数据结构
4. 检查后端日志，确认查询条件
5. 对比数据库实际数据`,
      solution: `1. 修正参数传递逻辑
2. 统一前后端字符编码
3. 添加搜索日志便于排查
4. 优化搜索索引更新机制`,
      keyPoints: ['先看Network确认请求是否正常', '对比请求参数和预期是否一致', '检查编码问题'],
    }
  ),

  createCase(
    '文件上传失败',
    'function_error',
    'junior',
    ['上传', '文件', '接口'],
    {
      description: '用户上传图片时，选择文件后点击上传按钮，页面提示"上传失败"，但文件大小和格式都符合要求。',
      environment: 'Chrome浏览器，文件大小2MB以内，jpg格式',
      reproduceSteps: ['进入个人中心', '点击修改头像', '选择一张2MB以内的jpg图片', '点击上传'],
      expectedResult: '上传成功，显示新头像',
      actualResult: '提示"上传失败"',
    },
    {
      possibleCauses: '请分析文件上传失败的可能原因',
      investigateSteps: '你会如何排查上传失败的问题？',
      neededInfo: '需要检查哪些地方来定位问题？',
    },
    {
      causes: [
        '文件大小超出服务器限制',
        '文件格式不在允许列表中',
        '服务器存储空间不足',
        '上传接口权限问题',
        '网络超时',
      ],
      investigateProcess: `1. 检查Network面板上传接口的响应状态码和错误信息
2. 确认服务器上传目录权限
3. 检查服务器存储空间
4. 查看后端错误日志
5. 尝试不同大小和格式的文件`,
      solution: `1. 调整服务器上传大小限制配置
2. 完善错误提示信息
3. 增加上传进度显示
4. 添加文件类型校验`,
      keyPoints: ['上传问题首先看接口响应', '服务器配置是常见原因', '错误提示要具体'],
    }
  ),

  createCase(
    '下拉选项为空',
    'function_error',
    'junior',
    ['下拉框', '数据加载', '接口'],
    {
      description: '用户在填写表单时，某个下拉选择框没有显示任何选项，应该是从接口获取数据。',
      environment: 'Chrome浏览器',
      reproduceSteps: ['打开新建订单页面', '点击"选择客户"下拉框', '观察下拉选项'],
      expectedResult: '显示客户列表供选择',
      actualResult: '下拉框为空',
    },
    {
      possibleCauses: '请分析下拉选项为空的原因',
      investigateSteps: '如何定位是接口问题还是前端问题？',
      neededInfo: '需要检查哪些地方？',
    },
    {
      causes: [
        '接口返回数据为空',
        '接口数据格式与前端解析不匹配',
        '接口调用失败未处理',
        '数据加载时机不对（组件未挂载）',
        '权限问题导致数据过滤',
      ],
      investigateProcess: `1. 检查Network面板，确认接口是否调用
2. 查看接口返回的数据和格式
3. 检查前端数据绑定逻辑
4. 确认数据加载时机
5. 检查是否有权限过滤`,
      solution: `1. 修复接口数据返回
2. 调整前端数据解析逻辑
3. 添加加载状态和空数据提示
4. 完善错误处理`,
      keyPoints: ['先确认接口是否正常返回', '数据格式匹配是常见问题', '添加空数据友好提示'],
    }
  ),

  createCase(
    '弹窗无法关闭',
    'function_error',
    'junior',
    ['弹窗', '事件', '遮罩'],
    {
      description: '用户打开一个弹窗后，点击关闭按钮或遮罩层都无法关闭弹窗，只能刷新页面。',
      environment: 'Chrome浏览器',
      reproduceSteps: ['点击"新建"按钮打开弹窗', '点击关闭按钮或点击遮罩层'],
      expectedResult: '弹窗关闭',
      actualResult: '弹窗无法关闭',
    },
    {
      possibleCauses: '请分析弹窗无法关闭的原因',
      investigateSteps: '如何定位和排查这个问题？',
      neededInfo: '需要检查哪些代码逻辑？',
    },
    {
      causes: [
        '关闭事件未正确绑定',
        '事件冒泡被阻止',
        '遮罩层z-index高于弹窗',
        '弹窗状态管理错误',
        '点击事件被其他元素拦截',
      ],
      investigateProcess: `1. 打开开发者工具Elements面板，检查关闭按钮和遮罩层
2. 检查事件绑定情况
3. 检查CSS层级关系
4. 查看弹窗状态管理代码
5. 使用事件监听断点调试`,
      solution: `1. 正确绑定关闭事件
2. 修复事件冒泡问题
3. 调整z-index层级
4. 检查状态更新逻辑`,
      keyPoints: ['弹窗问题优先检查事件绑定', 'CSS层级也影响点击', '状态管理要正确'],
    }
  ),

  createCase(
    '分页数据重复',
    'function_error',
    'junior',
    ['分页', '数据', '列表'],
    {
      description: '用户浏览列表翻页时，发现第2页和第1页有部分数据重复出现。',
      environment: 'Chrome浏览器',
      reproduceSteps: ['打开商品列表', '查看第1页数据', '点击第2页', '对比两页数据'],
      expectedResult: '两页数据不重复',
      actualResult: '部分数据在两页都出现了',
    },
    {
      possibleCauses: '请分析分页数据重复的原因',
      investigateSteps: '如何验证和定位分页问题？',
      neededInfo: '需要检查哪些地方？',
    },
    {
      causes: [
        '数据库排序字段有重复值导致排序不稳定',
        '分页参数传递错误',
        '数据在翻页过程中被修改',
        '缓存问题导致数据不一致',
        '前端分页逻辑错误',
      ],
      investigateProcess: `1. 检查接口请求的分页参数
2. 查看接口返回的数据是否有重复ID
3. 检查数据库查询语句的排序条件
4. 验证是否有缓存
5. 对比前后端分页逻辑`,
      solution: `1. 数据库查询添加唯一排序字段
2. 检查并修复分页参数
3. 根据业务场景决定是否使用缓存
4. 添加分页数据一致性校验`,
      keyPoints: ['分页问题先检查排序字段', '数据ID是判断重复的依据', '缓存可能导致数据不一致'],
    }
  ),

  createCase(
    '复制功能失效',
    'function_error',
    'junior',
    ['复制', '剪贴板', '兼容性'],
    {
      description: '用户点击"复制"按钮后，内容没有被复制到剪贴板，也没有任何提示。',
      environment: 'Chrome浏览器',
      reproduceSteps: ['打开订单详情页', '点击订单号旁边的"复制"按钮', '尝试粘贴'],
      expectedResult: '提示"复制成功"，粘贴可得到订单号',
      actualResult: '无提示，粘贴无内容',
    },
    {
      possibleCauses: '请分析复制功能失效的原因',
      investigateSteps: '如何排查剪贴板相关问题？',
      neededInfo: '需要了解哪些浏览器安全策略？',
    },
    {
      causes: [
        '剪贴板API调用失败',
        '浏览器安全策略限制（非HTTPS或非用户触发）',
        '异步调用导致上下文丢失',
        '目标内容为空',
        '浏览器兼容性问题',
      ],
      investigateProcess: `1. 打开开发者工具Console，查看是否有错误
2. 检查页面是否为HTTPS
3. 确认复制操作是否由用户直接触发
4. 检查复制的内容是否正确获取
5. 尝试不同的复制方案`,
      solution: `1. 使用navigator.clipboard API（HTTPS环境）
2. 添加fallback方案（document.execCommand）
3. 添加复制成功/失败提示
4. 确保由用户操作触发`,
      keyPoints: ['剪贴板API需要HTTPS', '必须由用户操作触发', '添加fallback方案提高兼容性'],
    }
  ),

  createCase(
    '图片加载失败',
    'function_error',
    'junior',
    ['图片', '加载', '资源'],
    {
      description: '页面上的商品图片显示为破损图标，无法正常显示。',
      environment: 'Chrome浏览器',
      reproduceSteps: ['打开商品列表页', '观察商品图片显示情况'],
      expectedResult: '图片正常显示',
      actualResult: '部分图片显示为破损图标',
    },
    {
      possibleCauses: '请分析图片加载失败的原因',
      investigateSteps: '如何排查图片加载问题？',
      neededInfo: '需要检查哪些信息？',
    },
    {
      causes: [
        '图片URL错误或已失效',
        '图片服务器不可访问',
        '图片被删除或移动',
        '跨域问题',
        '网络问题',
      ],
      investigateProcess: `1. 右键破损图片，复制图片地址
2. 在新标签页打开图片URL，查看是否能访问
3. 检查Network面板图片请求状态
4. 检查图片服务器日志
5. 验证图片URL生成逻辑`,
      solution: `1. 修复图片URL
2. 添加图片加载失败的默认图
3. 优化图片存储服务
4. 添加图片URL有效性检查`,
      keyPoints: ['先验证URL是否可访问', '添加默认图提升用户体验', 'Network面板看请求状态'],
    }
  ),

  // 数据问题类
  createCase(
    '表单数据丢失',
    'data_issue',
    'junior',
    ['表单', '数据', '状态'],
    {
      description: '用户填写了一个很长的表单，提交时提示某项必填，返回修改时发现之前填写的其他内容都清空了。',
      environment: 'Chrome浏览器',
      reproduceSteps: ['打开注册表单', '填写大部分字段', '故意留空一个必填项', '点击提交'],
      expectedResult: '提示必填项，已填写的内容保留',
      actualResult: '返回后所有内容清空',
    },
    {
      possibleCauses: '请分析表单数据丢失的原因',
      investigateSteps: '如何排查表单状态管理问题？',
      neededInfo: '需要检查哪些代码逻辑？',
    },
    {
      causes: [
        '表单提交失败后页面刷新了',
        '表单状态未正确保存',
        '使用了不受控组件',
        '表单重置逻辑执行时机错误',
        '浏览器后退导致页面重新加载',
      ],
      investigateProcess: `1. 检查表单提交失败后的处理逻辑
2. 查看表单是否使用了受控组件
3. 检查表单状态管理方式
4. 验证是否有页面刷新或跳转
5. 检查localStorage是否有缓存机制`,
      solution: `1. 使用受控组件管理表单状态
2. 添加表单数据本地缓存
3. 提交失败不清空表单
4. 添加表单恢复功能`,
      keyPoints: ['表单状态管理要谨慎', '本地缓存可防止数据丢失', '用户体验很重要'],
    }
  ),

  createCase(
    '数字输入异常',
    'data_issue',
    'junior',
    ['输入', '数字', '校验'],
    {
      description: '用户在数量输入框输入小数或负数时，系统没有给出提示，但提交后数据异常。',
      environment: 'Chrome浏览器',
      reproduceSteps: ['打开下单页面', '在数量输入框输入"-1"或"1.5"', '点击提交'],
      expectedResult: '输入时提示"请输入正整数"',
      actualResult: '可以输入，提交后数据异常',
    },
    {
      possibleCauses: '请分析数字输入校验缺失的原因',
      investigateSteps: '如何完善输入校验？',
      neededInfo: '需要添加哪些校验逻辑？',
    },
    {
      causes: [
        '前端未做输入校验',
        '输入框类型设置错误',
        '后端未做数据校验',
        '校验规则不完整',
        '只做了提交时校验未做实时校验',
      ],
      investigateProcess: `1. 检查输入框的type属性
2. 查看前端校验逻辑
3. 检查后端数据校验
4. 测试各种边界输入
5. 查看数据库字段类型`,
      solution: `1. 前端添加实时输入校验
2. 设置正确的input type
3. 后端添加数据校验
4. 完善校验提示信息`,
      keyPoints: ['前后端都要做数据校验', '实时校验提升用户体验', '边界测试很重要'],
    }
  ),

  createCase(
    '时间显示错误',
    'data_issue',
    'junior',
    ['时间', '时区', '格式'],
    {
      description: '用户创建的订单时间显示为8小时前，但实际上是刚刚创建的。',
      environment: 'Chrome浏览器',
      reproduceSteps: ['创建一个新订单', '查看订单创建时间'],
      expectedResult: '显示"刚刚"或当前时间',
      actualResult: '显示"8小时前"',
    },
    {
      possibleCauses: '请分析时间显示错误的原因',
      investigateSteps: '如何排查时间相关问题？',
      neededInfo: '需要检查哪些地方？',
    },
    {
      causes: [
        '服务器时区与用户时区不一致',
        '时间格式转换错误',
        '前端时间解析逻辑错误',
        '数据库存储时间格式问题',
        '缺少时区转换',
      ],
      investigateProcess: `1. 检查服务器时区设置
2. 查看接口返回的时间格式和值
3. 检查前端时间解析和格式化逻辑
4. 确认用户浏览器时区
5. 验证数据库时间存储方式`,
      solution: `1. 服务器使用UTC时间
2. 前端根据用户时区转换显示
3. 统一时间格式处理
4. 使用成熟的时间库（如dayjs）`,
      keyPoints: ['时间问题要考虑时区', '前后端统一使用UTC', '显示时转换为用户时区'],
    }
  ),

  // 兼容问题类
  createCase(
    '移动端布局错乱',
    'compatibility',
    'junior',
    ['移动端', '响应式', '布局'],
    {
      description: '页面在PC端显示正常，但在手机上打开时布局完全错乱，按钮重叠。',
      environment: 'iPhone Safari浏览器',
      reproduceSteps: ['在PC浏览器打开页面', '在手机Safari打开相同页面', '对比显示效果'],
      expectedResult: '移动端布局自适应',
      actualResult: '布局错乱，元素重叠',
    },
    {
      possibleCauses: '请分析移动端兼容问题的原因',
      investigateSteps: '如何排查移动端布局问题？',
      neededInfo: '需要了解哪些移动端适配知识？',
    },
    {
      causes: [
        '缺少viewport meta标签',
        '使用了固定宽度而非响应式布局',
        'CSS媒体查询不完整',
        '使用了移动端不支持的CSS属性',
        '触摸事件与鼠标事件冲突',
      ],
      investigateProcess: `1. 检查HTML的viewport meta标签
2. 使用Chrome模拟器测试不同设备
3. 检查CSS媒体查询设置
4. 检查CSS属性兼容性
5. 真机测试验证`,
      solution: `1. 添加正确的viewport设置
2. 使用响应式布局（flex/grid）
3. 完善媒体查询
4. 添加移动端适配样式`,
      keyPoints: ['viewport是移动端适配基础', '响应式布局优先', '真机测试不可或缺'],
    }
  ),

  createCase(
    '输入框无法获得焦点',
    'compatibility',
    'junior',
    ['输入框', '焦点', 'iOS'],
    {
      description: '用户在iOS Safari浏览器中点击输入框，键盘无法弹出，无法输入内容。',
      environment: 'iPhone Safari浏览器',
      reproduceSteps: ['在iPhone Safari中打开页面', '点击输入框'],
      expectedResult: '键盘弹出，可输入内容',
      actualResult: '键盘不弹出',
    },
    {
      possibleCauses: '请分析iOS输入框焦点问题的原因',
      investigateSteps: '如何排查iOS特有问题？',
      neededInfo: '需要了解哪些iOS Safari的特性？',
    },
    {
      causes: [
        '点击事件在异步回调中触发focus',
        '使用了非用户触发的focus调用',
        'CSS样式影响（如user-select）',
        '页面缩放导致点击区域问题',
        '嵌套了可点击元素',
      ],
      investigateProcess: `1. 在iOS Safari开发者工具中调试
2. 检查focus调用的时机
3. 验证是否由用户直接触发
4. 检查CSS样式
5. 简化DOM结构测试`,
      solution: `1. focus必须在用户事件的同步调用中触发
2. 避免异步回调中调用focus
3. 检查CSS样式是否影响
4. 使用click事件替代touch事件`,
      keyPoints: ['iOS对focus有严格限制', '必须是用户直接触发', 'iOS调试需要真机或模拟器'],
    }
  ),

  // 环境问题类
  createCase(
    '测试环境正常生产异常',
    'environment',
    'junior',
    ['环境', '配置', '部署'],
    {
      description: '功能在测试环境验证通过，部署到生产环境后却报错了。',
      environment: '生产环境',
      reproduceSteps: ['在测试环境执行某功能', '确认功能正常', '部署到生产环境', '再次执行相同功能'],
      expectedResult: '生产环境功能正常',
      actualResult: '生产环境报错',
    },
    {
      possibleCauses: '请分析环境差异导致问题的原因',
      investigateSteps: '如何排查环境差异问题？',
      neededInfo: '需要检查哪些配置差异？',
    },
    {
      causes: [
        '环境配置不同（数据库连接、API地址等）',
        '依赖版本不一致',
        '数据差异导致的问题',
        '权限配置不同',
        '资源限制不同（内存、超时等）',
      ],
      investigateProcess: `1. 对比测试环境和生产环境的配置
2. 检查依赖版本是否一致
3. 对比两边的数据差异
4. 检查服务器日志
5. 验证环境变量设置`,
      solution: `1. 使用配置管理确保环境一致
2. 使用容器化部署
3. 完善环境检查清单
4. 增加环境差异化验证`,
      keyPoints: ['环境一致性很重要', '配置管理要规范', '容器化可减少环境差异'],
    }
  ),

  createCase(
    '定时任务未执行',
    'environment',
    'junior',
    ['定时任务', '调度', '服务器'],
    {
      description: '系统有一个每天凌晨执行的数据同步任务，但最近几天都没有执行。',
      environment: '生产服务器',
      reproduceSteps: ['查看定时任务执行日志', '检查最近几天的数据同步情况'],
      expectedResult: '每天凌晨准时执行',
      actualResult: '最近几天未执行',
    },
    {
      possibleCauses: '请分析定时任务未执行的原因',
      investigateSteps: '如何排查定时任务问题？',
      neededInfo: '需要检查哪些地方？',
    },
    {
      causes: [
        '服务器时间与实际时间不同步',
        '任务调度程序崩溃或停止',
        '任务执行时间被修改',
        '服务器重启后任务未自动启动',
        '任务执行条件不满足',
      ],
      investigateProcess: `1. 检查服务器时间和时区设置
2. 查看任务调度程序状态
3. 检查任务执行日志
4. 验证任务配置
5. 检查系统资源使用情况`,
      solution: `1. 统一使用NTP时间同步
2. 添加任务监控和告警
3. 配置任务自启动
4. 完善任务执行日志`,
      keyPoints: ['定时任务需要监控', '服务器时间要同步', '任务失败要有告警'],
    }
  ),

  createCase(
    '接口偶发超时',
    'environment',
    'junior',
    ['接口', '超时', '网络'],
    {
      description: '用户访问某个页面时，偶尔会出现接口超时，刷新后又正常了。',
      environment: '生产环境',
      reproduceSteps: ['访问某页面', '重复多次刷新', '观察接口响应'],
      expectedResult: '接口响应正常',
      actualResult: '偶尔出现超时',
    },
    {
      possibleCauses: '请分析接口偶发超时的原因',
      investigateSteps: '如何排查偶发性问题？',
      neededInfo: '需要检查哪些监控指标？',
    },
    {
      causes: [
        '服务器负载高峰期响应慢',
        '数据库连接池不足',
        '网络抖动',
        'GC停顿导致响应慢',
        '并发请求过多',
      ],
      investigateProcess: `1. 查看服务器监控，对比超时时间点的资源使用
2. 检查数据库连接池配置和使用情况
3. 查看网络监控日志
4. 分析JVM GC日志
5. 检查并发请求数`,
      solution: `1. 优化接口性能
2. 增加连接池大小
3. 添加重试机制
4. 配置合理的超时时间`,
      keyPoints: ['偶发问题要看监控趋势', '高峰期是问题高发时段', '重试机制提升稳定性'],
    }
  ),

  createCase(
    '资源加载404',
    'environment',
    'junior',
    ['资源', '404', '部署'],
    {
      description: '页面加载时，控制台显示多个JS和CSS文件404错误。',
      environment: '生产环境',
      reproduceSteps: ['打开页面', '查看浏览器控制台'],
      expectedResult: '所有资源正常加载',
      actualResult: '多个资源404错误',
    },
    {
      possibleCauses: '请分析资源404的原因',
      investigateSteps: '如何排查资源加载问题？',
      neededInfo: '需要检查哪些地方？',
    },
    {
      causes: [
        '部署时资源文件未正确上传',
        '资源路径配置错误',
        'CDN缓存问题',
        '版本号与实际文件不匹配',
        '服务器目录权限问题',
      ],
      investigateProcess: `1. 检查404的资源URL是否正确
2. 验证服务器上是否存在对应文件
3. 检查部署流程是否完整
4. 查看CDN缓存配置
5. 验证资源版本号`,
      solution: `1. 检查并修复部署流程
2. 确保资源正确上传
3. 更新CDN缓存
4. 添加部署后验证`,
      keyPoints: ['部署要确保资源完整', 'CDN缓存要注意刷新', '部署后要验证'],
    }
  ),

  createCase(
    '密码重置邮件未收到',
    'function_error',
    'junior',
    ['邮件', '通知', '用户'],
    {
      description: '用户点击"忘记密码"后，系统提示"邮件已发送"，但用户迟迟收不到邮件。',
      environment: '生产环境',
      reproduceSteps: ['点击"忘记密码"', '输入注册邮箱', '点击发送'],
      expectedResult: '几秒内收到重置邮件',
      actualResult: '长时间未收到邮件',
    },
    {
      possibleCauses: '请分析邮件未收到的原因',
      investigateSteps: '如何排查邮件发送问题？',
      neededInfo: '需要检查哪些环节？',
    },
    {
      causes: [
        '邮件服务配置错误',
        '邮件被拦截到垃圾箱',
        '邮箱地址错误',
        '邮件服务限流',
        '邮件模板问题',
      ],
      investigateProcess: `1. 检查邮件服务配置
2. 查看邮件发送日志
3. 检查邮箱是否正确
4. 让用户检查垃圾邮件箱
5. 验证邮件服务商状态`,
      solution: `1. 修复邮件服务配置
2. 提醒用户检查垃圾邮件
3. 添加多种验证方式（短信）
4. 优化邮件送达率`,
      keyPoints: ['邮件问题先看日志', '垃圾邮件是常见原因', '多种通知方式更可靠'],
    }
  ),

  createCase(
    '验证码发送频繁限制失效',
    'function_error',
    'junior',
    ['验证码', '频率限制', '安全'],
    {
      description: '用户短时间内多次点击"发送验证码"，系统没有进行限制，导致收到多条验证码。',
      environment: 'Chrome浏览器',
      reproduceSteps: ['打开登录页', '点击"发送验证码"', '连续快速点击多次'],
      expectedResult: '60秒内只能发送一次',
      actualResult: '多次发送成功，收到多条验证码',
    },
    {
      possibleCauses: '请分析频率限制失效的原因',
      investigateSteps: '如何排查和修复这个问题？',
      neededInfo: '需要添加哪些限制机制？',
    },
    {
      causes: [
        '前端倒计时未生效',
        '后端未做频率限制',
        '限制基于IP而非手机号',
        '并发请求绕过限制',
        '限制时间过短',
      ],
      investigateProcess: `1. 检查前端倒计时逻辑
2. 查看后端是否有频率限制
3. 测试并发请求情况
4. 检查限制存储方式（Redis）`,
      solution: `1. 前端添加按钮禁用倒计时
2. 后端添加基于手机号的频率限制
3. 使用Redis存储限制状态
4. 添加防刷机制`,
      keyPoints: ['前后端都要做限制', '限制要基于唯一标识', '防刷是安全问题'],
    }
  ),

  createCase(
    '多语言切换后部分文字未翻译',
    'function_error',
    'junior',
    ['国际化', '多语言', '文案'],
    {
      description: '用户切换到英文后，页面大部分内容变成英文，但仍有部分文字显示中文。',
      environment: 'Chrome浏览器',
      reproduceSteps: ['打开系统设置', '切换语言到英文', '浏览各个页面'],
      expectedResult: '所有文字显示英文',
      actualResult: '部分文字仍显示中文',
    },
    {
      possibleCauses: '请分析多语言切换不全的原因',
      investigateSteps: '如何排查国际化问题？',
      neededInfo: '需要检查哪些地方？',
    },
    {
      causes: [
        '部分文案未配置翻译',
        '使用了硬编码文字',
        '翻译文件加载不完整',
        '组件未使用国际化API',
        '缓存问题',
      ],
      investigateProcess: `1. 检查国际化配置文件
2. 搜索代码中的硬编码中文
3. 检查翻译文件完整性
4. 验证组件是否使用正确的国际化方法
5. 清除缓存后测试`,
      solution: `1. 补充缺失的翻译
2. 替换硬编码为国际化API
3. 完善翻译文件检查工具
4. 添加翻译完整性测试`,
      keyPoints: ['国际化要避免硬编码', '翻译文件要定期检查', '自动化检查提高效率'],
    }
  ),
];

// ==================== 中级案例 (20个) ====================
const intermediateCases: Omit<BugCase, 'id' | 'createdAt' | 'updatedAt' | 'practiceCount'>[] = [
  // 功能异常类
  createCase(
    '金额计算不一致',
    'data_issue',
    'intermediate',
    ['金额', '精度', '计算'],
    {
      description: '用户下单时，订单详情页显示的金额与支付页面的金额不一致，相差几分钱，偶现。',
      environment: '生产环境，涉及多个用户',
      reproduceSteps: ['添加多个商品到购物车', '查看订单金额', '进入支付页面', '对比金额'],
      expectedResult: '金额一致',
      actualResult: '偶尔相差几分钱',
    },
    {
      possibleCauses: '请分析金额不一致的原因（重点思考偶现性）',
      investigateSteps: '如何定位是前端问题还是后端问题？',
      neededInfo: '需要查看哪些日志或数据？',
    },
    {
      causes: [
        '浮点数计算精度问题（0.1 + 0.2 ≠ 0.3）',
        '优惠金额四舍五入时机不一致',
        '多商品时计算顺序导致差异',
        '前后端使用了不同的精度处理方式',
        '数据库字段精度设置问题',
      ],
      investigateProcess: `1. 抓取问题订单数据，分析金额差异规律
2. 检查前后端金额计算逻辑，对比精度处理
3. 检查优惠计算是否有多处计算
4. 编写单元测试覆盖各种金额组合
5. 验证数据库字段类型`,
      solution: `1. 统一使用整数（分）进行金额计算
2. 后端返回最终金额，前端只做展示
3. 添加金额校验逻辑，不一致时告警
4. 使用BigDecimal处理金额`,
      keyPoints: ['金额计算要用整数或Decimal', '前后端计算要统一', '精度问题要系统排查'],
    }
  ),

  createCase(
    '库存超卖',
    'data_issue',
    'intermediate',
    ['库存', '并发', '事务'],
    {
      description: '大促期间，商品库存只有100件，但实际卖出了105件，导致部分用户付款后无法发货。',
      environment: '生产环境，高并发场景',
      reproduceSteps: ['设置商品库存为10件', '模拟100个用户同时下单', '检查最终销量和库存'],
      expectedResult: '最多卖出10件',
      actualResult: '卖出了超过10件',
    },
    {
      possibleCauses: '请分析库存超卖的原因',
      investigateSteps: '如何验证并发问题？',
      neededInfo: '需要检查哪些代码和配置？',
    },
    {
      causes: [
        '库存扣减未加锁',
        '数据库事务隔离级别不合适',
        'Redis缓存与数据库不一致',
        '并发请求同时读取了相同库存',
        '库存回滚逻辑有缺陷',
      ],
      investigateProcess: `1. 检查库存扣减代码，是否有并发控制
2. 查看数据库事务隔离级别
3. 分析Redis和数据库的同步机制
4. 编写并发测试脚本验证
5. 检查库存回滚逻辑`,
      solution: `1. 使用数据库乐观锁或悲观锁
2. 使用Redis原子操作预扣库存
3. 添加库存校验和告警
4. 优化事务隔离级别`,
      keyPoints: ['并发控制是库存关键', '乐观锁和悲观锁选择', 'Redis可用于预扣库存'],
    }
  ),

  createCase(
    '页面加载慢',
    'performance',
    'intermediate',
    ['性能', '加载', '优化'],
    {
      description: '首页加载时间超过5秒，用户投诉体验差，影响留存率。',
      environment: '生产环境，网络正常',
      reproduceSteps: ['清除浏览器缓存', '打开首页', '记录加载时间'],
      expectedResult: '加载时间<2秒',
      actualResult: '加载时间5-8秒',
    },
    {
      possibleCauses: '请分析页面加载慢的可能原因',
      investigateSteps: '如何定位性能瓶颈？',
      neededInfo: '需要使用什么工具来分析性能？',
    },
    {
      causes: [
        '前端资源体积过大，未压缩',
        '接口响应慢，数据库查询未优化',
        '加载了不必要的资源',
        '资源未使用CDN加速',
        '浏览器渲染阻塞',
      ],
      investigateProcess: `1. Chrome DevTools Performance面板分析加载时间线
2. Network面板查看各资源加载时间和大小
3. Lighthouse获取性能评分和优化建议
4. 后端日志查看接口响应时间
5. 数据库慢查询日志分析`,
      solution: `1. 图片压缩、懒加载，使用WebP格式
2. JS/CSS压缩合并，使用Gzip
3. 接口优化，添加缓存
4. 使用CDN加速静态资源
5. 异步加载非关键资源`,
      keyPoints: ['性能分析先看时间线', '区分前后端瓶颈', '优化是持续过程'],
    }
  ),

  createCase(
    '特定浏览器显示异常',
    'compatibility',
    'intermediate',
    ['兼容性', '浏览器', 'CSS'],
    {
      description: '页面在Chrome显示正常，但在Safari浏览器中布局错乱，部分按钮无法点击。',
      environment: 'Safari浏览器，Mac系统',
      reproduceSteps: ['在Chrome中打开页面', '在Safari中打开相同页面', '对比显示效果'],
      expectedResult: 'Safari中显示与Chrome一致',
      actualResult: '布局错乱，按钮位置偏移',
    },
    {
      possibleCauses: '请分析浏览器兼容性问题的原因',
      investigateSteps: '如何快速定位是CSS还是JS的兼容问题？',
      neededInfo: '需要了解哪些浏览器兼容性知识？',
    },
    {
      causes: [
        'CSS属性在Safari不支持或表现不同',
        '使用了较新的CSS特性未做降级处理',
        'JS API在Safari中不存在',
        'Safari对flexbox/grid的解析差异',
        '浏览器默认样式差异',
      ],
      investigateProcess: `1. 使用Safari开发工具检查元素样式
2. 对比Chrome和Safari的computed样式
3. 检查是否使用了实验性CSS属性
4. 查看Can I Use网站确认属性兼容性
5. 使用CSS Reset统一默认样式`,
      solution: `1. 添加CSS浏览器前缀
2. 使用Autoprefixer自动添加前缀
3. 使用CSS Reset或Normalize.css
4. 对不支持的特性做降级处理`,
      keyPoints: ['主流浏览器渲染引擎差异', 'Can I Use查询兼容性', '自动化工具减少兼容问题'],
    }
  ),

  createCase(
    '用户越权访问数据',
    'security',
    'intermediate',
    ['安全', '权限', '越权'],
    {
      description: '用户A登录后，通过修改URL中的订单ID，可以查看用户B的订单详情。',
      environment: '生产环境',
      reproduceSteps: ['用户A登录系统', '查看自己的订单，记录订单ID', '用户B登录系统，记录自己的订单ID', '用户A修改URL中的订单ID为用户B的订单ID'],
      expectedResult: '提示无权限访问',
      actualResult: '成功查看用户B的订单信息',
    },
    {
      possibleCauses: '请分析越权访问的原因',
      investigateSteps: '如何测试和验证越权漏洞？',
      neededInfo: '需要检查哪些代码来修复这个问题？',
    },
    {
      causes: [
        '后端只校验了登录状态，未校验数据归属',
        '权限校验逻辑缺失或不完整',
        '使用了不安全的直接对象引用',
        '前端做了权限控制但后端未做',
        '权限配置错误',
      ],
      investigateProcess: `1. 创建两个测试账号，互相测试数据访问
2. 抓包分析请求，检查权限校验参数
3. 检查后端代码的权限校验逻辑
4. 尝试其他越权场景（修改、删除）`,
      solution: `1. 后端增加数据归属校验
2. 使用基于角色的访问控制（RBAC）
3. 避免使用直接对象引用
4. 添加操作日志审计
5. 定期进行安全测试`,
      keyPoints: ['安全测试要关注水平/垂直越权', '权限校验必须由后端完成', '安全漏洞可能带来法律风险'],
    }
  ),

  createCase(
    '支付回调丢失',
    'data_issue',
    'intermediate',
    ['支付', '回调', '异步'],
    {
      description: '用户支付成功后，系统未更新订单状态，导致用户付款了但订单仍显示待支付。',
      environment: '生产环境',
      reproduceSteps: ['创建订单', '完成支付', '检查订单状态'],
      expectedResult: '订单状态变为已支付',
      actualResult: '订单仍显示待支付',
    },
    {
      possibleCauses: '请分析支付回调丢失的原因',
      investigateSteps: '如何排查异步通知问题？',
      neededInfo: '需要检查哪些日志和配置？',
    },
    {
      causes: [
        '回调地址配置错误',
        '回调接口异常未正确响应',
        '网络问题导致回调未到达',
        '回调验签失败',
        '回调处理超时',
      ],
      investigateProcess: `1. 检查支付平台的回调配置
2. 查看服务器回调日志
3. 验证回调接口是否正常响应
4. 检查验签逻辑
5. 联系支付平台确认回调发送情况`,
      solution: `1. 修复回调地址配置
2. 完善回调日志记录
3. 添加主动查询补偿机制
4. 优化回调处理逻辑`,
      keyPoints: ['异步回调要有补偿机制', '日志是排查关键', '主动查询作为保底'],
    }
  ),

  createCase(
    '订单状态流转异常',
    'data_issue',
    'intermediate',
    ['状态机', '订单', '流转'],
    {
      description: '用户取消订单后，订单状态显示"已取消"，但仓库却显示"待发货"并发货了。',
      environment: '生产环境',
      reproduceSteps: ['创建订单并支付', '取消订单', '检查各系统订单状态'],
      expectedResult: '所有系统订单状态一致为"已取消"',
      actualResult: '主订单已取消，仓库系统却发货了',
    },
    {
      possibleCauses: '请分析状态不一致的原因',
      investigateSteps: '如何排查分布式系统状态同步问题？',
      neededInfo: '需要检查哪些系统交互？',
    },
    {
      causes: [
        '状态同步消息丢失',
        '消息处理顺序错误',
        '各系统状态机定义不一致',
        '状态同步延迟',
        '事务未正确处理',
      ],
      investigateProcess: `1. 检查消息队列的投递和消费情况
2. 对比各系统的状态机定义
3. 查看状态同步的时间线
4. 检查事务处理逻辑
5. 分析并发场景`,
      solution: `1. 使用分布式事务保证一致性
2. 添加状态校验和补偿机制
3. 统一状态机定义
4. 增加状态同步监控`,
      keyPoints: ['分布式系统要考虑最终一致性', '消息队列要处理失败情况', '补偿机制很重要'],
    }
  ),

  createCase(
    '报表数据不准确',
    'data_issue',
    'intermediate',
    ['报表', '统计', '数据'],
    {
      description: '销售报表显示的订单总额与财务系统对账时发现金额不一致。',
      environment: '生产环境',
      reproduceSteps: ['导出销售报表', '对比财务系统数据', '分析差异'],
      expectedResult: '两个系统数据一致',
      actualResult: '金额存在差异',
    },
    {
      possibleCauses: '请分析报表数据不准确的原因',
      investigateSteps: '如何排查数据一致性问题？',
      neededInfo: '需要检查哪些数据处理逻辑？',
    },
    {
      causes: [
        '统计口径不一致',
        '数据同步延迟',
        '数据过滤条件不同',
        '时区问题',
        '数据类型精度问题',
      ],
      investigateProcess: `1. 对比两个系统的数据来源
2. 检查统计SQL的过滤条件
3. 分析数据同步时间和频率
4. 对比时区设置
5. 检查数据类型和精度`,
      solution: `1. 统一数据口径定义
2. 优化数据同步机制
3. 建立数据一致性校验
4. 定期对账`,
      keyPoints: ['数据口径要统一', '统计逻辑要对齐', '定期对账发现问题'],
    }
  ),

  createCase(
    '重复提交订单',
    'data_issue',
    'intermediate',
    ['幂等', '订单', '并发'],
    {
      description: '用户点击下单按钮时网络较慢，多次点击后生成了多个相同的订单。',
      environment: 'Chrome浏览器，网络不稳定',
      reproduceSteps: ['添加商品到购物车', '快速多次点击"提交订单"按钮'],
      expectedResult: '只生成一个订单',
      actualResult: '生成了多个相同的订单',
    },
    {
      possibleCauses: '请分析重复提交的原因',
      investigateSteps: '如何设计防止重复提交的机制？',
      neededInfo: '需要检查哪些代码？',
    },
    {
      causes: [
        '前端未做防重复点击处理',
        '后端未做幂等性校验',
        '接口响应慢导致用户多次点击',
        '请求token未正确使用',
        '分布式锁未正确实现',
      ],
      investigateProcess: `1. 检查前端提交按钮的防重复处理
2. 检查后端是否有幂等性校验
3. 分析接口响应时间
4. 检查分布式锁实现
5. 压测验证并发场景`,
      solution: `1. 前端按钮点击后禁用
2. 后端使用唯一ID实现幂等
3. 添加分布式锁
4. 优化接口响应速度`,
      keyPoints: ['幂等性是后端必备', '前端防抖只是体验', '分布式锁要正确实现'],
    }
  ),

  createCase(
    'SQL注入漏洞',
    'security',
    'intermediate',
    ['安全', 'SQL注入', '输入'],
    {
      description: '安全测试发现搜索功能存在SQL注入漏洞，可以通过输入特殊字符获取数据库信息。',
      environment: '生产环境',
      reproduceSteps: ['在搜索框输入"admin\' OR \'1\'=\'1"', '提交搜索'],
      expectedResult: '正常处理搜索内容',
      actualResult: '返回了异常数据或报错信息',
    },
    {
      possibleCauses: '请分析SQL注入漏洞的原因',
      investigateSteps: '如何验证和修复SQL注入问题？',
      neededInfo: '需要检查哪些代码？',
    },
    {
      causes: [
        '使用了字符串拼接SQL',
        '未对用户输入进行过滤',
        '未使用参数化查询',
        '错误信息直接暴露给用户',
        '使用了动态SQL',
      ],
      investigateProcess: `1. 检查搜索功能的SQL构建方式
2. 尝试各种SQL注入测试用例
3. 使用SQL注入扫描工具
4. 检查ORM框架使用是否正确`,
      solution: `1. 使用参数化查询或ORM
2. 对用户输入进行过滤和验证
3. 最小化数据库权限
4. 不在错误信息中暴露数据库信息`,
      keyPoints: ['永远不要相信用户输入', '参数化查询是根本', '安全测试要覆盖注入'],
    }
  ),

  createCase(
    'XSS跨站脚本漏洞',
    'security',
    'intermediate',
    ['安全', 'XSS', '输入'],
    {
      description: '安全测试发现评论功能存在存储型XSS漏洞，可以注入恶意脚本。',
      environment: '生产环境',
      reproduceSteps: ['在评论框输入"<script>alert(1)</script>"', '提交评论', '刷新页面'],
      expectedResult: '脚本被转义显示',
      actualResult: '脚本被执行，弹出alert',
    },
    {
      possibleCauses: '请分析XSS漏洞的原因',
      investigateSteps: '如何验证和修复XSS问题？',
      neededInfo: '需要检查哪些代码？',
    },
    {
      causes: [
        '未对用户输入进行HTML转义',
        '使用了dangerouslySetInnerHTML',
        '富文本编辑器过滤不严格',
        'CSP策略未配置',
        '输出时未做编码',
      ],
      investigateProcess: `1. 检查评论的输入和输出处理
2. 测试各种XSS payload
3. 检查是否使用了危险的方法
4. 验证富文本过滤规则`,
      solution: `1. 对用户输入进行HTML转义
2. 避免使用dangerouslySetInnerHTML
3. 使用成熟的富文本过滤库
4. 配置CSP策略`,
      keyPoints: ['输入过滤输出转义', '富文本要用专业库', 'CSP是最后一道防线'],
    }
  ),

  createCase(
    '短信轰炸漏洞',
    'security',
    'intermediate',
    ['安全', '短信', '防刷'],
    {
      description: '攻击者利用短信发送接口，短时间内向同一手机号发送大量短信，造成骚扰和资损。',
      environment: '生产环境',
      reproduceSteps: ['找到短信发送接口', '使用工具高频调用', '观察短信发送情况'],
      expectedResult: '限制发送频率',
      actualResult: '大量短信发送成功',
    },
    {
      possibleCauses: '请分析短信轰炸漏洞的原因',
      investigateSteps: '如何设计防刷机制？',
      neededInfo: '需要检查哪些代码和配置？',
    },
    {
      causes: [
        '未做发送频率限制',
        '限制仅基于IP可被绕过',
        '验证码验证后无冷却期',
        '缺少图形验证码',
        '缺少设备指纹限制',
      ],
      investigateProcess: `1. 测试短信发送接口频率限制
2. 检查限制是否仅基于IP
3. 验证图形验证码机制
4. 分析历史短信发送日志`,
      solution: `1. 添加基于手机号的频率限制
2. 发送前验证图形验证码
3. 使用设备指纹
4. 添加异常监控告警`,
      keyPoints: ['防刷要多维限制', '图形验证码是基础', '监控告警不可少'],
    }
  ),

  createCase(
    '并发更新数据丢失',
    'data_issue',
    'intermediate',
    ['并发', '乐观锁', '更新'],
    {
      description: '两个用户同时编辑同一文档，后提交的用户覆盖了先提交用户的修改内容。',
      environment: '生产环境',
      reproduceSteps: ['用户A和B同时打开文档', '用户A修改标题并保存', '用户B修改内容并保存', '查看最终结果'],
      expectedResult: '提示用户B有冲突，需手动合并',
      actualResult: '用户A的标题修改被覆盖',
    },
    {
      possibleCauses: '请分析并发更新丢失的原因',
      investigateSteps: '如何设计并发控制机制？',
      neededInfo: '需要检查哪些代码？',
    },
    {
      causes: [
        '未实现乐观锁机制',
        '未使用版本号或时间戳',
        '编辑时未加锁',
        '最后写入者胜出策略',
        '未检测冲突',
      ],
      investigateProcess: `1. 检查更新接口是否有版本控制
2. 分析数据库更新逻辑
3. 检查是否使用了乐观锁
4. 模拟并发更新测试`,
      solution: `1. 添加版本号字段实现乐观锁
2. 更新时检测版本号变化
3. 有冲突时提示用户
4. 实现自动或手动合并`,
      keyPoints: ['并发编辑需要乐观锁', '版本号是简单方案', '冲突提示提升体验'],
    }
  ),

  createCase(
    '缓存与数据库不一致',
    'data_issue',
    'intermediate',
    ['缓存', 'Redis', '一致性'],
    {
      description: '用户修改个人信息后，页面仍显示旧信息，刷新后正常，过一会又显示旧信息。',
      environment: '生产环境',
      reproduceSteps: ['修改用户昵称', '刷新页面查看', '过几分钟再查看'],
      expectedResult: '始终显示新昵称',
      actualResult: '有时显示旧昵称',
    },
    {
      possibleCauses: '请分析缓存不一致的原因',
      investigateSteps: '如何排查缓存同步问题？',
      neededInfo: '需要检查哪些配置？',
    },
    {
      causes: [
        '更新数据库后未更新缓存',
        '缓存过期时间设置不合理',
        '多个缓存节点数据不一致',
        '缓存更新顺序错误',
        '读请求命中了旧缓存',
      ],
      investigateProcess: `1. 检查缓存更新策略
2. 查看缓存过期时间配置
3. 检查缓存更新时序
4. 分析缓存命中率`,
      solution: `1. 使用Cache-Aside模式
2. 更新数据库后删除缓存
3. 设置合理的过期时间
4. 使用延迟双删策略`,
      keyPoints: ['缓存更新策略很重要', '过期时间是兜底', '延迟双删提高一致性'],
    }
  ),

  createCase(
    '接口响应数据过大',
    'performance',
    'intermediate',
    ['接口', '数据量', '优化'],
    {
      description: '列表接口响应数据达到5MB，前端加载缓慢，体验差。',
      environment: '生产环境',
      reproduceSteps: ['打开列表页', '查看接口响应大小和时间'],
      expectedResult: '响应数据<500KB',
      actualResult: '响应数据5MB',
    },
    {
      possibleCauses: '请分析接口响应过大的原因',
      investigateSteps: '如何优化接口响应？',
      neededInfo: '需要考虑哪些优化方案？',
    },
    {
      causes: [
        '未做分页或分页大小过大',
        '返回了不必要的字段',
        '关联查询返回了大量冗余数据',
        '未做数据压缩',
        '缺少字段过滤机制',
      ],
      investigateProcess: `1. 检查接口的分页参数
2. 分析返回的数据结构
3. 查看SQL查询是否有关联查询
4. 检查是否开启了Gzip压缩`,
      solution: `1. 实现分页机制，限制每页数量
2. 只返回必要字段
3. 优化SQL查询，避免N+1
4. 开启Gzip压缩`,
      keyPoints: ['分页是基本优化', '字段精简很重要', '压缩传输节省带宽'],
    }
  ),

  createCase(
    '图片上传后旋转',
    'compatibility',
    'intermediate',
    ['图片', 'EXIF', '方向'],
    {
      description: '用户上传的手机拍照图片，在网页上显示时方向不对，被旋转了90度。',
      environment: 'Chrome浏览器',
      reproduceSteps: ['用手机拍照（竖屏）', '上传到系统', '查看显示效果'],
      expectedResult: '图片方向正确',
      actualResult: '图片被旋转了',
    },
    {
      possibleCauses: '请分析图片旋转的原因',
      investigateSteps: '如何处理图片方向问题？',
      neededInfo: '需要了解哪些图片处理知识？',
    },
    {
      causes: [
        'EXIF方向信息未处理',
        '图片处理库未保留EXIF信息',
        '前端显示未考虑EXIF方向',
        'iOS和Android方向信息不同',
      ],
      investigateProcess: `1. 查看原图的EXIF信息
2. 检查图片处理流程
3. 分析前端图片显示代码
4. 对比不同设备拍摄的照片`,
      solution: `1. 上传时读取并处理EXIF方向
2. 自动旋转图片到正确方向
3. 或在前端根据EXIF旋转显示`,
      keyPoints: ['手机照片有EXIF方向', '处理时要注意保留或应用', '不同设备有差异'],
    }
  ),

  createCase(
    '文件下载跨域失败',
    'compatibility',
    'intermediate',
    ['下载', '跨域', '文件'],
    {
      description: '用户点击下载按钮后，文件下载失败，控制台显示跨域错误。',
      environment: 'Chrome浏览器',
      reproduceSteps: ['点击文件下载按钮', '查看控制台错误'],
      expectedResult: '文件正常下载',
      actualResult: '下载失败，跨域错误',
    },
    {
      possibleCauses: '请分析下载跨域的原因',
      investigateSteps: '如何解决跨域下载问题？',
      neededInfo: '需要了解哪些跨域知识？',
    },
    {
      causes: [
        '文件存储在不同域名的CDN',
        '缺少CORS响应头',
        '使用了a标签download属性但跨域',
        '需要认证才能下载',
      ],
      investigateProcess: `1. 检查文件URL的域名
2. 查看响应头是否有CORS设置
3. 测试直接访问文件URL
4. 检查下载代码实现`,
      solution: `1. 配置CDN的CORS响应头
2. 使用后端代理下载
3. 使用fetch + blob下载
4. 签名URL方式`,
      keyPoints: ['跨域下载要注意CORS', 'download属性跨域无效', 'fetch+blob是通用方案'],
    }
  ),

  createCase(
    '长连接断开后未重连',
    'function_error',
    'intermediate',
    ['WebSocket', '长连接', '重连'],
    {
      description: '使用WebSocket推送消息的应用，网络波动后不再收到推送，需要刷新页面才能恢复。',
      environment: 'Chrome浏览器',
      reproduceSteps: ['打开应用，确认推送正常', '断开网络几秒', '恢复网络', '观察推送情况'],
      expectedResult: '自动重连并恢复推送',
      actualResult: '不再收到推送',
    },
    {
      possibleCauses: '请分析长连接断开未重连的原因',
      investigateSteps: '如何设计WebSocket重连机制？',
      neededInfo: '需要检查哪些代码？',
    },
    {
      causes: [
        '未监听连接断开事件',
        '未实现重连逻辑',
        '重连间隔固定导致雪崩',
        '未考虑连接状态管理',
        '服务器未正确处理重连',
      ],
      investigateProcess: `1. 检查WebSocket的事件监听
2. 查看是否有重连逻辑
3. 模拟网络断开测试
4. 检查服务端连接管理`,
      solution: `1. 监听onclose事件触发重连
2. 实现指数退避重连策略
3. 添加心跳检测机制
4. 维护连接状态`,
      keyPoints: ['断线重连是必备功能', '指数退避避免雪崩', '心跳保活很重要'],
    }
  ),

  createCase(
    '批量操作部分失败',
    'function_error',
    'intermediate',
    ['批量', '事务', '错误处理'],
    {
      description: '用户批量导入100条数据，部分成功部分失败，但提示"导入成功"，失败的未告知原因。',
      environment: 'Chrome浏览器',
      reproduceSteps: ['准备包含错误数据的Excel', '点击批量导入', '观察提示信息'],
      expectedResult: '明确告知成功和失败数量，失败原因可查',
      actualResult: '只提示"导入成功"',
    },
    {
      possibleCauses: '请分析批量操作问题定位不清的原因',
      investigateSteps: '如何设计批量操作的反馈机制？',
      neededInfo: '需要考虑哪些场景？',
    },
    {
      causes: [
        '未统计成功和失败数量',
        '异常被捕获但未记录',
        '事务回滚逻辑有问题',
        '未提供失败详情',
        '错误信息不明确',
      ],
      investigateProcess: `1. 检查批量处理的代码逻辑
2. 查看事务处理方式
3. 分析错误处理流程
4. 检查返回给前端的数据`,
      solution: `1. 统计并返回成功/失败数量
2. 记录每条失败的原因
3. 提供失败详情下载
4. 支持部分成功部分失败`,
      keyPoints: ['批量操作要有详细反馈', '失败原因要具体', '支持部分成功场景'],
    }
  ),
];

// ==================== 高级案例 (12个) ====================
const seniorCases: Omit<BugCase, 'id' | 'createdAt' | 'updatedAt' | 'practiceCount'>[] = [
  createCase(
    '大促期间订单创建偶发失败',
    'performance',
    'senior',
    ['高并发', '架构', '性能'],
    {
      description: '大促高峰期间，部分用户下单时提示"系统繁忙"，但实际库存充足，非高峰时段正常。',
      environment: '生产环境，大促高峰期',
      reproduceSteps: ['大促期间模拟大量用户下单', '观察订单创建成功率', '分析失败请求的特征'],
      expectedResult: '下单成功率>99%',
      actualResult: '约2%的订单创建失败',
      errorInfo: 'HTTP 503 Service Unavailable',
    },
    {
      possibleCauses: '请从架构角度分析可能的原因',
      investigateSteps: '如何快速定位系统瓶颈？',
      neededInfo: '需要查看哪些监控指标和日志？',
    },
    {
      causes: [
        '数据库连接池耗尽',
        'Redis缓存击穿导致数据库压力骤增',
        '分布式锁超时导致重复下单',
        '消息队列堆积导致处理延迟',
        '某个微服务实例内存溢出',
      ],
      investigateProcess: `1. 查看监控大盘：CPU、内存、数据库连接数、Redis命中率
2. 分析错误日志的时间分布和错误类型
3. 数据库分析：慢查询日志、锁等待时间
4. 中间件分析：Redis命中率、MQ堆积情况
5. 微服务实例分析：GC日志、内存使用`,
      solution: `1. 扩容数据库连接池，优化慢查询
2. 增加缓存预热，使用互斥锁防击穿
3. 优化分布式锁超时策略
4. 增加MQ消费者，处理堆积消息
5. 增加限流和降级机制`,
      keyPoints: ['系统瓶颈可能在任何环节', '监控是排查高并发问题的基础', '限流降级是保护系统的最后防线'],
    }
  ),

  createCase(
    '数据库死锁',
    'data_issue',
    'senior',
    ['数据库', '死锁', '事务'],
    {
      description: '高并发场景下，大量订单更新请求出现死锁，导致部分请求超时失败。',
      environment: '生产环境，MySQL数据库',
      reproduceSteps: ['模拟并发更新订单', '观察数据库死锁日志', '分析死锁场景'],
      expectedResult: '无死锁',
      actualResult: '出现大量死锁',
    },
    {
      possibleCauses: '请分析数据库死锁的原因',
      investigateSteps: '如何排查和解决死锁问题？',
      neededInfo: '需要了解哪些数据库知识？',
    },
    {
      causes: [
        '事务隔离级别设置不当',
        '多个事务以不同顺序访问资源',
        '长事务持有锁时间过长',
        '索引设计不合理导致锁范围大',
        '间隙锁导致的死锁',
      ],
      investigateProcess: `1. 查看数据库死锁日志
2. 分析涉及的事务和SQL
3. 检查事务隔离级别
4. 分析索引设计
5. 重现死锁场景`,
      solution: `1. 优化事务，减少锁持有时间
2. 统一资源访问顺序
3. 优化索引，减少锁范围
4. 考虑调整隔离级别
5. 使用乐观锁替代悲观锁`,
      keyPoints: ['死锁是并发问题', '资源访问顺序很关键', '事务要短小精悍'],
    }
  ),

  createCase(
    '缓存击穿',
    'performance',
    'senior',
    ['缓存', '击穿', 'Redis'],
    {
      description: '热点数据缓存过期瞬间，大量请求直接打到数据库，导致数据库负载飙升。',
      environment: '生产环境，Redis缓存',
      reproduceSteps: ['设置热点数据缓存', '等待缓存过期', '观察数据库负载'],
      expectedResult: '缓存过期时数据库负载平稳',
      actualResult: '缓存过期瞬间数据库负载飙升',
    },
    {
      possibleCauses: '请分析缓存击穿的原因',
      investigateSteps: '如何防止缓存击穿？',
      neededInfo: '需要了解哪些缓存策略？',
    },
    {
      causes: [
        '热点数据缓存同时过期',
        '缓存失效时无并发控制',
        '缓存重建时间过长',
        '未使用互斥锁',
        '缺少热点数据预热',
      ],
      investigateProcess: `1. 分析缓存过期时间设置
2. 检查缓存重建逻辑
3. 查看是否有并发控制
4. 分析热点数据访问模式`,
      solution: `1. 设置不同的缓存过期时间
2. 使用互斥锁控制重建
3. 永不过期 + 异步更新
4. 热点数据预热`,
      keyPoints: ['热点数据要特殊处理', '互斥锁是常用方案', '永不过期也是一种选择'],
    }
  ),

  createCase(
    '服务雪崩',
    'performance',
    'senior',
    ['微服务', '雪崩', '熔断'],
    {
      description: '某个核心服务响应变慢，导致所有依赖它的服务都出现超时，整个系统不可用。',
      environment: '生产环境，微服务架构',
      reproduceSteps: ['模拟某个服务响应慢', '观察其他服务状态', '分析调用链'],
      expectedResult: '故障服务被隔离，其他服务正常',
      actualResult: '所有服务都不可用',
    },
    {
      possibleCauses: '请分析服务雪崩的原因',
      investigateSteps: '如何设计服务保护机制？',
      neededInfo: '需要了解哪些微服务治理知识？',
    },
    {
      causes: [
        '缺少熔断机制',
        '超时设置不合理',
        '线程池资源耗尽',
        '重试策略加剧问题',
        '服务调用链过长',
      ],
      investigateProcess: `1. 分析故障传播链路
2. 检查各服务的熔断配置
3. 查看超时和重试设置
4. 分析线程池使用情况`,
      solution: `1. 实现熔断降级机制
2. 设置合理的超时时间
3. 使用舱壁模式隔离资源
4. 优化重试策略
5. 减少同步调用链`,
      keyPoints: ['熔断是微服务必备', '快速失败保护系统', '资源隔离很重要'],
    }
  ),

  createCase(
    '分布式事务不一致',
    'data_issue',
    'senior',
    ['分布式', '事务', '一致性'],
    {
      description: '用户下单后，订单创建成功但库存扣减失败，导致数据不一致。',
      environment: '生产环境，微服务架构',
      reproduceSteps: ['创建订单', '检查订单和库存状态', '模拟库存服务失败'],
      expectedResult: '订单和库存状态一致',
      actualResult: '订单成功但库存未扣减',
    },
    {
      possibleCauses: '请分析分布式事务问题的原因',
      investigateSteps: '如何保证分布式事务一致性？',
      neededInfo: '需要了解哪些分布式事务方案？',
    },
    {
      causes: [
        '未使用分布式事务方案',
        '本地事务提交后远程调用失败',
        '事务参与者部分失败',
        '缺少事务补偿机制',
        '网络分区导致的不一致',
      ],
      investigateProcess: `1. 分析事务边界和参与者
2. 检查事务协调机制
3. 查看失败处理逻辑
4. 分析数据一致性状态`,
      solution: `1. 使用Seata等分布式事务框架
2. 实现TCC补偿模式
3. 使用本地消息表
4. 实现最终一致性`,
      keyPoints: ['分布式事务要考虑最终一致性', '补偿机制很重要', '幂等性是基础'],
    }
  ),

  createCase(
    '消息队列消息丢失',
    'data_issue',
    'senior',
    ['MQ', '消息', '可靠性'],
    {
      description: '用户下单后，订单消息发送到MQ，但部分消息丢失导致后续流程未执行。',
      environment: '生产环境，RabbitMQ',
      reproduceSteps: ['创建订单', '检查MQ消息', '检查后续流程执行情况'],
      expectedResult: '所有消息都被消费',
      actualResult: '部分消息丢失',
    },
    {
      possibleCauses: '请分析消息丢失的原因',
      investigateSteps: '如何保证消息不丢失？',
      neededInfo: '需要了解哪些MQ可靠性知识？',
    },
    {
      causes: [
        '消息发送未确认',
        'MQ持久化未开启',
        '消费者未确认消费',
        'MQ服务器宕机',
        '消息队列满被丢弃',
      ],
      investigateProcess: `1. 检查消息发送确认机制
2. 查看MQ持久化配置
3. 检查消费者确认模式
4. 分析MQ服务器日志`,
      solution: `1. 开启生产者确认机制
2. 开启队列和消息持久化
3. 使用手动确认模式
4. 实现消息补偿机制`,
      keyPoints: ['消息可靠性要在各环节保证', '确认机制很重要', '补偿是兜底方案'],
    }
  ),

  createCase(
    '内存溢出',
    'performance',
    'senior',
    ['内存', 'OOM', 'JVM'],
    {
      description: '服务运行一段时间后，出现OOM，服务自动重启，影响稳定性。',
      environment: '生产环境，Java服务',
      reproduceSteps: ['长时间运行服务', '监控内存使用', '分析OOM场景'],
      expectedResult: '内存使用稳定',
      actualResult: '内存持续增长直到OOM',
    },
    {
      possibleCauses: '请分析内存溢出的原因',
      investigateSteps: '如何排查内存问题？',
      neededInfo: '需要使用哪些工具？',
    },
    {
      causes: [
        '内存泄漏，对象无法回收',
        '大对象未及时释放',
        '缓存无限增长',
        '线程局部变量累积',
        'JVM参数配置不当',
      ],
      investigateProcess: `1. 分析heap dump文件
2. 使用MAT工具分析内存泄漏
3. 检查大对象和缓存
4. 分析GC日志`,
      solution: `1. 修复内存泄漏代码
2. 限制缓存大小
3. 优化JVM参数
4. 增加监控告警`,
      keyPoints: ['内存问题要用工具分析', 'heap dump是关键', '缓存要有上限'],
    }
  ),

  createCase(
    '数据库慢查询',
    'performance',
    'senior',
    ['数据库', '慢查询', '索引'],
    {
      description: '某核心接口响应慢，分析发现是数据库查询慢，单次查询耗时数秒。',
      environment: '生产环境，MySQL数据库',
      reproduceSteps: ['调用核心接口', '查看数据库慢查询日志', '分析执行计划'],
      expectedResult: '查询时间<100ms',
      actualResult: '查询时间数秒',
    },
    {
      possibleCauses: '请分析慢查询的原因',
      investigateSteps: '如何优化慢查询？',
      neededInfo: '需要了解哪些数据库优化知识？',
    },
    {
      causes: [
        '缺少索引或索引失效',
        'SQL写法有问题',
        '表数据量过大未分区',
        '数据库配置不合理',
        '并发查询过多',
      ],
      investigateProcess: `1. 查看慢查询日志
2. 使用EXPLAIN分析执行计划
3. 检查索引使用情况
4. 分析SQL写法`,
      solution: `1. 添加合适的索引
2. 优化SQL写法
3. 考虑分表分区
4. 添加查询缓存`,
      keyPoints: ['EXPLAIN是分析利器', '索引不是越多越好', 'SQL优化是基本功'],
    }
  ),

  createCase(
    '敏感数据泄露',
    'security',
    'senior',
    ['安全', '数据泄露', '加密'],
    {
      description: '安全审计发现，用户手机号、身份证等敏感信息在日志和接口中以明文形式存在。',
      environment: '生产环境',
      reproduceSteps: ['查看系统日志', '检查接口返回数据', '分析敏感数据处理'],
      expectedResult: '敏感数据脱敏或加密',
      actualResult: '敏感数据明文显示',
    },
    {
      possibleCauses: '请分析敏感数据泄露的原因',
      investigateSteps: '如何设计敏感数据保护机制？',
      neededInfo: '需要了解哪些数据安全知识？',
    },
    {
      causes: [
        '未对敏感数据脱敏',
        '日志打印了敏感信息',
        '传输未加密',
        '存储未加密',
        '权限控制不严格',
      ],
      investigateProcess: `1. 梳理系统中的敏感数据
2. 检查数据脱敏实现
3. 审计日志内容
4. 检查数据传输和存储`,
      solution: `1. 实现数据脱敏展示
2. 日志脱敏或禁止打印
3. 使用HTTPS传输
4. 敏感数据加密存储`,
      keyPoints: ['敏感数据要分级管理', '脱敏是基本要求', '全生命周期保护'],
    }
  ),

  createCase(
    'API接口被恶意调用',
    'security',
    'senior',
    ['安全', 'API', '限流'],
    {
      description: '某API接口被恶意高频调用，导致服务器资源耗尽，正常用户无法访问。',
      environment: '生产环境',
      reproduceSteps: ['分析API调用日志', '查看调用频率分布', '识别异常IP'],
      expectedResult: '恶意调用被限制',
      actualResult: '服务器资源耗尽',
    },
    {
      possibleCauses: '请分析API被恶意调用的原因',
      investigateSteps: '如何设计API防护机制？',
      neededInfo: '需要了解哪些API安全知识？',
    },
    {
      causes: [
        '未做接口限流',
        '接口无认证',
        '缺少签名验证',
        '无异常调用监控',
        '缺少IP黑名单机制',
      ],
      investigateProcess: `1. 分析异常调用特征
2. 检查限流配置
3. 查看认证机制
4. 分析监控告警`,
      solution: `1. 实现多维度限流
2. 添加API签名验证
3. 实现IP黑名单
4. 添加异常调用监控`,
      keyPoints: ['API安全是系统性工程', '限流是基础防护', '监控要及时告警'],
    }
  ),

  createCase(
    '跨时区数据混乱',
    'data_issue',
    'senior',
    ['国际化', '时区', '数据'],
    {
      description: '系统面向全球用户，不同时区用户看到的数据时间显示混乱，统计报表数据不准确。',
      environment: '生产环境，全球用户',
      reproduceSteps: ['不同时区用户登录', '查看同一数据的时间', '对比统计报表'],
      expectedResult: '各时区显示正确，统计一致',
      actualResult: '时间显示混乱，统计不准确',
    },
    {
      possibleCauses: '请分析跨时区问题的原因',
      investigateSteps: '如何设计跨时区系统？',
      neededInfo: '需要了解哪些时区处理知识？',
    },
    {
      causes: [
        '数据库时区设置不一致',
        '前后端时区处理不统一',
        '存储时未使用UTC',
        '时区转换逻辑错误',
        '夏令时处理不当',
      ],
      investigateProcess: `1. 检查数据库时区设置
2. 分析前后端时间处理
3. 检查时间存储格式
4. 验证时区转换逻辑`,
      solution: `1. 统一使用UTC存储
2. 前端根据用户时区显示
3. 后端返回带时区的时间
4. 处理好夏令时`,
      keyPoints: ['时间存储统一用UTC', '显示时转用户时区', '夏令时要特殊处理'],
    }
  ),

  createCase(
    '系统升级后兼容性问题',
    'compatibility',
    'senior',
    ['升级', '兼容性', '迁移'],
    {
      description: '系统升级后，部分老版本客户端无法正常使用，出现数据格式错误。',
      environment: '生产环境',
      reproduceSteps: ['使用老版本客户端', '访问升级后的系统', '检查功能是否正常'],
      expectedResult: '老版本客户端正常使用',
      actualResult: '出现兼容性问题',
    },
    {
      possibleCauses: '请分析升级兼容性问题的原因',
      investigateSteps: '如何设计兼容性升级方案？',
      neededInfo: '需要考虑哪些升级策略？',
    },
    {
      causes: [
        'API接口变更未做兼容',
        '数据格式变更',
        '客户端缓存问题',
        '未做版本控制',
        '缺少灰度发布',
      ],
      investigateProcess: `1. 对比新旧版本差异
2. 分析API变更情况
3. 检查数据格式兼容性
4. 分析客户端错误日志`,
      solution: `1. API版本化设计
2. 做好向前兼容
3. 灰度发布验证
4. 客户端强制更新机制`,
      keyPoints: ['API要版本化管理', '兼容性要提前规划', '灰度发布降低风险'],
    }
  ),
];

// 导出所有内置案例
export const BUILTIN_BUG_CASES: Omit<BugCase, 'id' | 'createdAt' | 'updatedAt' | 'practiceCount'>[] = [
  ...juniorCases,
  ...intermediateCases,
  ...seniorCases,
];

// 统计信息
export const CASE_STATISTICS = {
  total: BUILTIN_BUG_CASES.length,
  byDifficulty: {
    junior: juniorCases.length,
    intermediate: intermediateCases.length,
    senior: seniorCases.length,
  },
  byType: {
    function_error: BUILTIN_BUG_CASES.filter(c => c.bugType === 'function_error').length,
    data_issue: BUILTIN_BUG_CASES.filter(c => c.bugType === 'data_issue').length,
    performance: BUILTIN_BUG_CASES.filter(c => c.bugType === 'performance').length,
    compatibility: BUILTIN_BUG_CASES.filter(c => c.bugType === 'compatibility').length,
    security: BUILTIN_BUG_CASES.filter(c => c.bugType === 'security').length,
    environment: BUILTIN_BUG_CASES.filter(c => c.bugType === 'environment').length,
  },
};
