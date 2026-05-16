/**
 * 内置缺陷诊断案例库
 * 包含各种类型、各种难度的经典测试场景案例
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

// 内置案例数据
export const BUILTIN_BUG_CASES: Omit<BugCase, 'id' | 'createdAt' | 'updatedAt' | 'practiceCount'>[] = [
  // ==================== 初级案例 ====================
  {
    title: '登录按钮点击无反应',
    bugType: 'function_error',
    difficulty: 'junior',
    tags: ['登录', '前端', '事件'],
    source: 'builtin',
    symptom: {
      description: '用户输入正确的用户名和密码后，点击"登录"按钮，页面无任何反应，也无错误提示。',
      environment: 'Chrome浏览器，Windows系统',
      reproduceSteps: [
        '打开登录页面',
        '输入正确的用户名和密码',
        '点击"登录"按钮',
      ],
      expectedResult: '跳转到首页',
      actualResult: '无任何反应',
    },
    questions: {
      possibleCauses: '请列举可能导致这个问题的原因（至少3个）',
      investigateSteps: '你会如何排查这个问题？请描述排查步骤和顺序',
      neededInfo: '你需要什么工具或信息来辅助定位问题？',
    },
    reference: {
      causes: [
        '前端JS报错导致事件未绑定成功',
        '表单校验未通过但未显示错误提示',
        '按钮被禁用状态但样式未更新',
        '接口请求超时未处理',
        '浏览器缓存了旧版本JS文件',
      ],
      investigateProcess: `1. 打开浏览器开发者工具（F12）→ Console面板查看是否有JS错误
2. Network面板 → 检查点击时是否有接口请求发出
3. Elements面板 → 检查按钮是否有disabled属性或事件绑定
4. Sources面板 → 检查点击事件是否正确绑定到按钮元素
5. 清除浏览器缓存后重试`,
      solution: `1. 修复JS错误，添加try-catch错误处理
2. 完善表单校验的错误提示展示
3. 添加按钮loading状态和超时提示
4. 添加前端版本号控制缓存`,
      keyPoints: [
        '前端调试优先使用开发者工具',
        '先排除JS错误，再检查网络请求',
        '注意浏览器缓存问题',
        '用户反馈无反应时，优先检查前端事件绑定',
      ],
    },
    scoringCriteria: {
      causeCoverage: 40,
      investigateLogic: 35,
      completeness: 25,
    },
  },
  {
    title: '搜索结果为空',
    bugType: 'function_error',
    difficulty: 'junior',
    tags: ['搜索', '接口', '参数'],
    source: 'builtin',
    symptom: {
      description: '用户输入关键词搜索时，明明有匹配的数据，但搜索结果却显示为空。',
      environment: '生产环境，所有浏览器',
      reproduceSteps: [
        '进入商品列表页',
        '在搜索框输入已存在的商品名称',
        '点击搜索按钮',
      ],
      expectedResult: '显示匹配的商品列表',
      actualResult: '显示"暂无数据"',
    },
    questions: {
      possibleCauses: '请分析可能导致搜索无结果的原因',
      investigateSteps: '你会如何定位是前端问题还是后端问题？',
      neededInfo: '你需要查看哪些信息来确认问题原因？',
    },
    reference: {
      causes: [
        '搜索关键词被错误处理（如多余空格、特殊字符）',
        '前后端编码不一致导致中文乱码',
        '搜索接口参数传递错误',
        '数据库查询条件有误',
        '缓存了空的搜索结果',
      ],
      investigateProcess: `1. Network面板 → 检查搜索接口请求参数和返回数据
2. 后端日志 → 查看实际接收到的搜索参数
3. 数据库 → 直接用SQL验证是否能查到数据
4. 对比正常搜索和异常搜索的请求差异`,
      solution: `1. 统一前后端编码格式（UTF-8）
2. 添加搜索参数的trim和校验
3. 添加搜索接口的日志记录
4. 检查并修复数据库查询条件`,
      keyPoints: [
        '前后端数据传递是排查重点',
        '编码问题在中文环境下常见',
        '网络请求的参数和响应是关键信息',
        '对比正常和异常场景是有效方法',
      ],
    },
    scoringCriteria: {
      causeCoverage: 40,
      investigateLogic: 35,
      completeness: 25,
    },
  },
  {
    title: '文件上传失败',
    bugType: 'function_error',
    difficulty: 'junior',
    tags: ['上传', '文件', '接口'],
    source: 'builtin',
    symptom: {
      description: '用户上传文件时，提示"上传失败"，但文件大小和格式都符合要求。',
      environment: 'Chrome浏览器，文件大小2MB，格式为jpg',
      reproduceSteps: [
        '点击上传按钮',
        '选择一个2MB的jpg图片',
        '等待上传完成',
      ],
      expectedResult: '上传成功，显示图片预览',
      actualResult: '提示"上传失败"',
      errorInfo: 'HTTP 413 Request Entity Too Large',
    },
    questions: {
      possibleCauses: '请分析上传失败的可能原因',
      investigateSteps: '看到HTTP 413错误，你会如何排查？',
      neededInfo: '需要检查哪些配置来确认问题？',
    },
    reference: {
      causes: [
        '服务器上传文件大小限制配置过小',
        'Nginx/Apache的client_max_body_size限制',
        '后端框架的文件大小限制',
        '网络不稳定导致上传中断',
        '临时目录磁盘空间不足',
      ],
      investigateProcess: `1. 查看HTTP响应状态码和错误信息（413表示请求体过大）
2. 检查Nginx配置中的client_max_body_size
3. 检查后端框架的文件上传大小限制
4. 检查服务器临时目录空间`,
      solution: `1. 调整Nginx配置：client_max_body_size 10M
2. 调整后端框架上传限制
3. 添加前端文件大小校验和友好提示
4. 考虑大文件的分片上传方案`,
      keyPoints: [
        'HTTP状态码是重要线索：413=请求体过大',
        '文件上传涉及多层配置：Nginx/后端/前端',
        '应该在前后端都添加大小限制提示',
        '了解常见HTTP错误码很有帮助',
      ],
    },
    scoringCriteria: {
      causeCoverage: 40,
      investigateLogic: 35,
      completeness: 25,
    },
  },
  {
    title: '下拉选项为空',
    bugType: 'function_error',
    difficulty: 'junior',
    tags: ['下拉框', '数据加载', '异步'],
    source: 'builtin',
    symptom: {
      description: '表单中的下拉选项框显示为空，无法选择选项。',
      environment: 'Chrome浏览器，偶现',
      reproduceSteps: [
        '进入表单页面',
        '点击下拉选项框',
      ],
      expectedResult: '显示选项列表',
      actualResult: '下拉框为空',
    },
    questions: {
      possibleCauses: '请分析下拉选项为空的可能原因',
      investigateSteps: '如何定位这个偶现问题的原因？',
      neededInfo: '需要检查哪些信息？',
    },
    reference: {
      causes: [
        '接口请求未完成就渲染了下拉框',
        '接口返回空数据但未做兜底处理',
        '数据加载时机错误（页面未加载完）',
        '异步竞态条件导致数据丢失',
        '缓存问题返回了旧数据',
      ],
      investigateProcess: `1. Network面板 → 检查下拉数据接口是否正常返回
2. 检查接口调用时机和下拉框渲染时机
3. 查看是否有loading状态控制
4. 检查是否使用了防抖/节流导致数据未加载`,
      solution: `1. 添加下拉框loading状态
2. 接口返回空数据时显示友好提示
3. 确保数据加载完成后再渲染下拉框
4. 添加数据加载失败的错误处理`,
      keyPoints: [
        '异步数据加载要考虑时序问题',
        '空数据要有友好的UI展示',
        'loading状态是提升用户体验的关键',
        '偶现问题要关注竞态条件',
      ],
    },
    scoringCriteria: {
      causeCoverage: 40,
      investigateLogic: 35,
      completeness: 25,
    },
  },
  {
    title: '分页数据重复',
    bugType: 'data_issue',
    difficulty: 'junior',
    tags: ['分页', '数据', '排序'],
    source: 'builtin',
    symptom: {
      description: '列表分页浏览时，发现第2页和第3页有重复的数据项。',
      environment: '所有浏览器，数据量较大时',
      reproduceSteps: [
        '进入列表页面',
        '浏览第1页数据',
        '点击第2页',
        '点击第3页',
        '对比第2页和第3页的数据',
      ],
      expectedResult: '各页数据不重复',
      actualResult: '第2页和第3页有3条数据重复',
    },
    questions: {
      possibleCauses: '请分析分页数据重复的原因',
      investigateSteps: '如何验证是前端还是后端的问题？',
      neededInfo: '需要检查哪些信息来定位问题？',
    },
    reference: {
      causes: [
        '分页查询没有稳定的排序字段',
        '数据在查询过程中发生了变化',
        '前端分页计算逻辑错误',
        '后端分页offset计算有误',
        '缓存导致返回了旧数据',
      ],
      investigateProcess: `1. 直接调用后端分页接口，对比不同页的数据
2. 检查后端SQL是否有ORDER BY和稳定排序
3. 检查前端分页参数计算是否正确
4. 检查是否有缓存层影响`,
      solution: `1. 后端添加稳定的排序字段（如ID+创建时间）
2. 检查分页offset和limit计算逻辑
3. 考虑数据变化对分页的影响，使用游标分页
4. 确保缓存key包含分页参数`,
      keyPoints: [
        '分页必须有稳定排序，否则数据会漂移',
        '数据变化会导致传统分页出现重复或遗漏',
        '游标分页更适合动态数据场景',
        '前后端都要检查分页参数计算',
      ],
    },
    scoringCriteria: {
      causeCoverage: 40,
      investigateLogic: 35,
      completeness: 25,
    },
  },

  // ==================== 中级案例 ====================
  {
    title: '订单金额计算不一致',
    bugType: 'data_issue',
    difficulty: 'intermediate',
    tags: ['金额', '计算', '精度'],
    source: 'builtin',
    symptom: {
      description: '用户下单时，订单详情页显示的金额与支付页面的金额不一致，相差几分钱，偶现。',
      environment: '生产环境，涉及多个用户',
      reproduceSteps: [
        '添加多个商品到购物车',
        '使用优惠券',
        '进入订单确认页',
        '对比订单金额和支付金额',
      ],
      expectedResult: '金额一致',
      actualResult: '偶现金额差0.01-0.03元',
      errorInfo: '用户投诉截图显示金额差异',
    },
    questions: {
      possibleCauses: '请分析金额不一致的可能原因，重点思考偶现性',
      investigateSteps: '如何定位和复现这个问题？',
      neededInfo: '需要检查哪些代码和日志？',
    },
    reference: {
      causes: [
        '浮点数计算精度问题（0.1 + 0.2 ≠ 0.3）',
        '优惠金额四舍五入时机不一致',
        '多商品时计算顺序导致差异',
        '前后端使用了不同的精度处理方式',
        '多线程并发计算导致中间值不一致',
      ],
      investigateProcess: `1. 收集出现问题的订单数据，分析金额差异规律
2. 检查前后端金额计算代码，对比精度处理
3. 检查优惠计算是否有多处计算逻辑
4. 编写单元测试覆盖各种金额组合
5. 使用日志记录计算中间值`,
      solution: `1. 统一使用整数（分）进行金额计算
2. 后端统一计算最终金额，前端只做展示
3. 添加金额校验逻辑，不一致时告警
4. 修复浮点数计算精度问题
5. 添加金额计算的单元测试`,
      keyPoints: [
        '金额计算必须注意浮点数精度问题',
        '前后端要保持计算逻辑一致',
        '统一使用整数或decimal类型处理金额',
        '金额相关的单元测试要覆盖边界值',
      ],
    },
    scoringCriteria: {
      causeCoverage: 40,
      investigateLogic: 35,
      completeness: 25,
    },
  },
  {
    title: '库存超卖',
    bugType: 'data_issue',
    difficulty: 'intermediate',
    tags: ['并发', '库存', '事务'],
    source: 'builtin',
    symptom: {
      description: '大促期间出现库存为负的情况，导致部分订单无法发货。',
      environment: '生产环境，高并发场景',
      reproduceSteps: [
        '库存仅剩1件',
        '多个用户同时下单',
        '检查最终库存和订单数量',
      ],
      expectedResult: '库存为0，只有1个订单',
      actualResult: '库存为-2，产生了3个订单',
    },
    questions: {
      possibleCauses: '请分析库存超卖的原因',
      investigateSteps: '如何验证是并发问题？',
      neededInfo: '需要检查哪些代码和数据库配置？',
    },
    reference: {
      causes: [
        '查询库存和扣减库存不是原子操作',
        '数据库隔离级别设置不当',
        '没有使用分布式锁或数据库锁',
        '缓存库存和数据库库存不一致',
        '事务未正确提交或回滚',
      ],
      investigateProcess: `1. 检查库存扣减代码，确认是否有并发控制
2. 检查数据库事务隔离级别
3. 分析数据库死锁日志
4. 使用压测工具复现并发场景
5. 检查是否有缓存层影响`,
      solution: `1. 使用数据库乐观锁（version字段）或悲观锁
2. 使用Redis分布式锁控制并发
3. 使用数据库事务保证原子性
4. 库存扣减使用原子操作（UPDATE SET stock = stock - 1 WHERE stock > 0）
5. 添加库存校验和告警`,
      keyPoints: [
        '高并发场景要注意数据一致性',
        '读-改-写操作要保证原子性',
        '数据库锁和分布式锁的使用场景',
        '压测是发现并发问题的有效手段',
      ],
    },
    scoringCriteria: {
      causeCoverage: 40,
      investigateLogic: 35,
      completeness: 25,
    },
  },
  {
    title: '页面加载缓慢',
    bugType: 'performance',
    difficulty: 'intermediate',
    tags: ['性能', '加载', '优化'],
    source: 'builtin',
    symptom: {
      description: '首页加载时间超过5秒，用户投诉体验差。',
      environment: '生产环境，网络正常',
      reproduceSteps: [
        '清除浏览器缓存',
        '打开首页',
        '记录加载时间',
      ],
      expectedResult: '加载时间<2秒',
      actualResult: '加载时间5-8秒',
    },
    questions: {
      possibleCauses: '请分析页面加载慢的可能原因',
      investigateSteps: '如何定位性能瓶颈？',
      neededInfo: '需要使用什么工具来分析性能？',
    },
    reference: {
      causes: [
        '前端资源体积过大，未压缩',
        '接口响应慢，数据库查询未优化',
        '加载了不必要的资源（图片、JS、CSS）',
        '资源未使用CDN加速',
        '浏览器渲染阻塞（同步JS、CSS）',
      ],
      investigateProcess: `1. Chrome DevTools Performance面板 → 分析加载时间线
2. Network面板 → 查看各资源加载时间和大小
3. Lighthouse → 获取性能评分和优化建议
4. 后端日志 → 查看接口响应时间
5. 数据库慢查询日志 → 分析SQL性能`,
      solution: `1. 图片压缩、懒加载，使用WebP格式
2. JS/CSS压缩合并，使用Gzip
3. 接口优化，添加缓存
4. 使用CDN加速静态资源
5. 异步加载非关键资源`,
      keyPoints: [
        '性能分析优先使用浏览器开发工具',
        '区分前端和后端的性能瓶颈',
        '资源加载和渲染是两大优化方向',
        '性能优化需要持续监控',
      ],
    },
    scoringCriteria: {
      causeCoverage: 40,
      investigateLogic: 35,
      completeness: 25,
    },
  },
  {
    title: '特定浏览器显示异常',
    bugType: 'compatibility',
    difficulty: 'intermediate',
    tags: ['兼容性', '浏览器', 'CSS'],
    source: 'builtin',
    symptom: {
      description: '页面在Chrome显示正常，但在Safari浏览器中布局错乱，部分按钮无法点击。',
      environment: 'Safari浏览器，Mac系统',
      reproduceSteps: [
        '在Chrome中打开页面，确认正常',
        '在Safari中打开相同页面',
        '对比两个浏览器的显示效果',
      ],
      expectedResult: 'Safari中显示与Chrome一致',
      actualResult: '布局错乱，按钮位置偏移',
    },
    questions: {
      possibleCauses: '请分析浏览器兼容性问题的原因',
      investigateSteps: '如何快速定位是CSS还是JS的兼容问题？',
      neededInfo: '需要了解哪些浏览器兼容性知识？',
    },
    reference: {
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
      solution: `1. 添加CSS浏览器前缀（-webkit-, -moz-）
2. 使用Autoprefixer自动添加前缀
3. 使用CSS Reset或Normalize.css
4. 对不支持的特性做降级处理
5. 添加浏览器兼容性测试`,
      keyPoints: [
        '主流浏览器渲染引擎差异',
        'CSS兼容性查询使用Can I Use',
        '自动化工具可以减少兼容性问题',
        '兼容性测试要覆盖主流浏览器',
      ],
    },
    scoringCriteria: {
      causeCoverage: 40,
      investigateLogic: 35,
      completeness: 25,
    },
  },
  {
    title: '用户越权访问数据',
    bugType: 'security',
    difficulty: 'intermediate',
    tags: ['安全', '权限', '越权'],
    source: 'builtin',
    symptom: {
      description: '用户A登录后，通过修改URL中的订单ID，可以查看用户B的订单详情。',
      environment: '生产环境',
      reproduceSteps: [
        '用户A登录系统',
        '查看自己的订单，记录订单ID',
        '用户B登录系统，记录自己的订单ID',
        '用户A修改URL中的订单ID为用户B的订单ID',
      ],
      expectedResult: '提示无权限访问',
      actualResult: '成功查看用户B的订单信息',
    },
    questions: {
      possibleCauses: '请分析越权访问的原因',
      investigateSteps: '如何测试和验证越权漏洞？',
      neededInfo: '需要检查哪些代码来修复这个问题？',
    },
    reference: {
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
3. 避免使用直接对象引用，使用间接引用
4. 添加操作日志审计
5. 定期进行安全测试`,
      keyPoints: [
        '安全测试要关注水平越权和垂直越权',
        '权限校验必须由后端完成',
        '前端权限控制只是UI层面',
        '安全漏洞可能带来法律风险',
      ],
    },
    scoringCriteria: {
      causeCoverage: 40,
      investigateLogic: 35,
      completeness: 25,
    },
  },

  // ==================== 高级案例 ====================
  {
    title: '大促期间订单创建偶发失败',
    bugType: 'performance',
    difficulty: 'senior',
    tags: ['高并发', '架构', '性能'],
    source: 'builtin',
    symptom: {
      description: '大促高峰期间，部分用户下单时提示"系统繁忙"，但实际库存充足，非并发量最高的时段正常。',
      environment: '生产环境，大促高峰期',
      reproduceSteps: [
        '大促期间模拟大量用户下单',
        '观察订单创建成功率',
        '分析失败请求的特征',
      ],
      expectedResult: '下单成功率>99%',
      actualResult: '约2%的订单创建失败',
      errorInfo: 'HTTP 503 Service Unavailable',
    },
    questions: {
      possibleCauses: '请从架构角度分析可能的原因',
      investigateSteps: '如何快速定位系统瓶颈？',
      neededInfo: '需要查看哪些监控指标和日志？',
    },
    reference: {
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
5. 增加限流和降级机制，保护核心服务`,
      keyPoints: [
        '系统瓶颈可能在任何环节',
        '监控是定位问题的关键',
        '高并发系统需要限流降级',
        '容量规划要预留冗余',
      ],
    },
    scoringCriteria: {
      causeCoverage: 40,
      investigateLogic: 35,
      completeness: 25,
    },
  },
  {
    title: '数据库死锁导致事务失败',
    bugType: 'data_issue',
    difficulty: 'senior',
    tags: ['数据库', '事务', '死锁'],
    source: 'builtin',
    symptom: {
      description: '订单处理过程中偶现事务回滚，错误日志显示"Deadlock found when trying to get lock"。',
      environment: '生产环境，高并发订单处理',
      reproduceSteps: [
        '模拟多个用户同时操作相关订单',
        '观察数据库死锁日志',
        '分析死锁涉及的SQL语句',
      ],
      expectedResult: '事务正常提交',
      actualResult: '偶现死锁，事务回滚',
      errorInfo: 'Deadlock found when trying to get lock; try restarting transaction',
    },
    questions: {
      possibleCauses: '请分析死锁产生的原因',
      investigateSteps: '如何定位和分析死锁？',
      neededInfo: '如何设计和解决这个问题？',
    },
    reference: {
      causes: [
        '多个事务以不同顺序锁定相同资源',
        '长事务持有锁时间过长',
        '索引设计不合理导致锁范围扩大',
        '事务隔离级别设置不当',
        '没有合理的锁等待超时机制',
      ],
      investigateProcess: `1. 查看数据库死锁日志，分析死锁图
2. 确定涉及的表和SQL语句
3. 分析事务的执行顺序和锁获取顺序
4. 检查索引设计和执行计划
5. 使用数据库监控工具分析锁等待`,
      solution: `1. 统一事务中资源访问顺序
2. 拆分长事务，减少锁持有时间
3. 优化索引，减少锁范围
4. 添加重试机制处理死锁
5. 考虑使用乐观锁替代悲观锁`,
      keyPoints: [
        '死锁是并发事务的常见问题',
        '分析死锁需要看死锁日志和死锁图',
        '统一的资源访问顺序可以避免死锁',
        '重试机制是处理死锁的标准做法',
      ],
    },
    scoringCriteria: {
      causeCoverage: 40,
      investigateLogic: 35,
      completeness: 25,
    },
  },
  {
    title: '缓存击穿导致数据库崩溃',
    bugType: 'performance',
    difficulty: 'senior',
    tags: ['缓存', '数据库', '高并发'],
    source: 'builtin',
    symptom: {
      description: '某热点数据缓存过期后，瞬间大量请求穿透到数据库，导致数据库CPU飙升到100%。',
      environment: '生产环境，热点数据场景',
      reproduceSteps: [
        '设置某个热点数据的缓存过期时间',
        '在过期时刻发起大量并发请求',
        '观察数据库负载变化',
      ],
      expectedResult: '数据库负载正常',
      actualResult: '数据库CPU飙升，响应变慢',
    },
    questions: {
      possibleCauses: '请分析缓存击穿的原因和影响',
      investigateSteps: '如何区分缓存穿透、击穿、雪崩？',
      neededInfo: '如何设计防护方案？',
    },
    reference: {
      causes: [
        '热点数据缓存同时过期',
        '没有缓存预热机制',
        '没有互斥锁防止重复查询',
        '缓存重建时间过长',
        '没有限流保护数据库',
      ],
      investigateProcess: `1. 分析缓存命中率，确认是否存在穿透
2. 检查缓存过期时间设置
3. 查看数据库慢查询日志
4. 分析热点数据的访问模式`,
      solution: `1. 设置热点数据永不过期或随机过期时间
2. 使用互斥锁（如Redis SETNX）防止并发重建
3. 实现缓存预热机制
4. 添加限流保护数据库
5. 使用多级缓存（本地缓存+分布式缓存）`,
      keyPoints: [
        '缓存穿透、击穿、雪崩是三种不同问题',
        '热点数据需要特殊处理',
        '互斥锁是防止击穿的有效手段',
        '多级缓存提升系统稳定性',
      ],
    },
    scoringCriteria: {
      causeCoverage: 40,
      investigateLogic: 35,
      completeness: 25,
    },
  },
];

// 获取案例统计信息
export function getBugCaseStats(cases: BugCase[]): {
  total: number;
  byType: Record<BugType, number>;
  byDifficulty: Record<DifficultyLevel, number>;
  avgScore: number;
} {
  const stats = {
    total: cases.length,
    byType: {} as Record<BugType, number>,
    byDifficulty: {} as Record<DifficultyLevel, number>,
    avgScore: 0,
  };

  // 初始化
  Object.keys(BUG_TYPE_CONFIG).forEach(type => {
    stats.byType[type as BugType] = 0;
  });
  Object.keys(DIFFICULTY_CONFIG).forEach(diff => {
    stats.byDifficulty[diff as DifficultyLevel] = 0;
  });

  // 统计
  let totalScore = 0;
  let scoreCount = 0;
  cases.forEach(c => {
    stats.byType[c.bugType]++;
    stats.byDifficulty[c.difficulty]++;
    if (c.avgScore) {
      totalScore += c.avgScore;
      scoreCount++;
    }
  });

  stats.avgScore = scoreCount > 0 ? Math.round(totalScore / scoreCount) : 0;
  return stats;
}
