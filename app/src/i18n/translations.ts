export type Locale = 'en' | 'zh';

export interface Translations {
  brand: string;
  taglineBadge: string;
  zeroUploadBadge: string;
  activateLicense: string;
  proActive: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrivacyNote: string;
  tabScrub: string;
  tabRestore: string;
  dropzoneTitle: string;
  dropzoneSubtitle: string;
  pastePlaceholder: string;
  trySampleLabel: string;
  clearInput: string;
  loadedFile: string;
  presetsTitle: string;
  modeTitle: string;
  modeToken: string;
  modeTokenDesc: string;
  modeMask: string;
  modeMaskDesc: string;
  modeRedact: string;
  modeRedactDesc: string;
  rulesTitle: string;
  hygieneTitle: string;
  trimWhitespace: string;
  dropEmptyRows: string;
  deduplicateRows: string;
  normalizeEmails: string;
  customRulesTitle: string;
  customRuleName: string;
  customRulePattern: string;
  addRule: string;
  proBadge: string;
  statRows: string;
  statPii: string;
  statDupes: string;
  statTime: string;
  viewTable: string;
  viewRaw: string;
  downloadCsv: string;
  downloadJson: string;
  downloadVault: string;
  copyOutput: string;
  copied: string;
  freeCapWarning: (processed: number, total: number) => string;
  upgradeCta: string;
  vaultProNotice: string;
  emptyPreviewTitle: string;
  emptyPreviewSubtitle: string;
  excludedColumnsLabel: string;
  restoreColumn: string;
  dropColumnTitle: string;
  restoreTitle: string;
  restoreSubtitle: string;
  vaultStatusReady: (count: number) => string;
  vaultStatusEmpty: string;
  uploadVaultBtn: string;
  restoreInputLabel: string;
  restoreInputPlaceholder: string;
  restoreOutputLabel: string;
  restoredCountBadge: (count: number) => string;
  unknownTokensNote: (tokens: string[]) => string;
  pricingTitle: string;
  pricingSubtitle: string;
  freePlanTitle: string;
  freePlanPrice: string;
  freePlanPeriod: string;
  proPlanTitle: string;
  proPlanPeriod: string;
  buyProGlobal: string;
  buyProCn: string;
  alreadyPurchased: string;
  checkoutUnconfiguredTitle: string;
  checkoutUnconfiguredDesc: string;
  freeFeatures: string[];
  proFeatures: string[];
  useCasesTitle: string;
  verifyPrivacyTitle: string;
  verifyPrivacySteps: string[];
  faqTitle: string;
  faqs: { q: string; a: string }[];
  modalTitle: string;
  modalDesc: string;
  modalPlaceholder: string;
  modalActivate: string;
  modalDeactivate: string;
  modalCancel: string;
  modalDevHint: string;
  footerPrivacy: string;
  footerBuiltWith: string;
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: {
    brand: 'ScrubSheet',
    taglineBadge: 'LOCAL-FIRST',
    zeroUploadBadge: '0 KB Uploaded · Local Only',
    activateLicense: 'Activate Pro',
    proActive: 'Pro Active',
    heroTitle: 'Scrub PII & secrets before pasting into AI.',
    heroSubtitle:
      'Clean CSV, JSON, and debug logs directly inside your browser with deterministic, reversible tokens. Zero backend. Zero uploads.',
    heroPrivacyNote: 'Verified: open DevTools → Network tab while scrubbing — zero bytes leave your machine.',
    tabScrub: '1. Scrub & Clean',
    tabRestore: '2. Restore AI Output',
    dropzoneTitle: 'Drop CSV, TSV, JSON, TXT, or LOG file here',
    dropzoneSubtitle: 'Or click to browse — processed in memory on your CPU',
    pastePlaceholder: 'Or paste raw CSV rows, JSON arrays, or server logs here...',
    trySampleLabel: 'Try sample:',
    clearInput: 'Clear',
    loadedFile: 'Loaded',
    presetsTitle: 'Compliance Presets',
    modeTitle: 'Scrubbing Mode',
    modeToken: 'Reversible Tokens',
    modeTokenDesc: 'e.g. <<EMAIL_001>> — preserves joins & lets you restore AI output',
    modeMask: 'Partial Mask',
    modeMaskDesc: 'e.g. a***@acme.com, ****-****-****-4242',
    modeRedact: 'Full Redact',
    modeRedactDesc: 'e.g. [REDACTED_EMAIL], [REDACTED_API_KEY]',
    rulesTitle: 'Detection Rules',
    hygieneTitle: 'Data Hygiene',
    trimWhitespace: 'Trim extra whitespace',
    dropEmptyRows: 'Drop empty rows',
    deduplicateRows: 'Deduplicate exact rows',
    normalizeEmails: 'Lowercase email cells',
    customRulesTitle: 'Custom Regex Rules',
    customRuleName: 'Label (e.g. ORDER_ID)',
    customRulePattern: 'Regex (e.g. ORD-\\d{6})',
    addRule: 'Add',
    proBadge: 'PRO',
    statRows: 'Rows',
    statPii: 'PII Caught',
    statDupes: 'Dupes Removed',
    statTime: 'Time',
    viewTable: 'Table View',
    viewRaw: 'Raw Output',
    downloadCsv: 'Download CSV',
    downloadJson: 'Download JSON',
    downloadVault: 'Vault Map (.json)',
    copyOutput: 'Copy Output',
    copied: 'Copied',
    freeCapWarning: (processed, total) =>
      `Free tier processed the first ${processed.toLocaleString()} of ${total.toLocaleString()} rows. Upgrade to Pro for unlimited local rows.`,
    upgradeCta: 'Unlock Pro',
    vaultProNotice: 'Vault Map export for round-trip restoration is a Pro feature (preview works free).',
    emptyPreviewTitle: 'No data loaded yet',
    emptyPreviewSubtitle: 'Drop a file, paste text above, or pick one of the synthetic samples to see live scrubbing.',
    excludedColumnsLabel: 'Hidden columns:',
    restoreColumn: 'Restore',
    dropColumnTitle: 'Drop column from output',
    restoreTitle: 'Restore AI response back to real values',
    restoreSubtitle:
      'Paste ChatGPT, Claude, or Gemini output containing <<TOKEN_001>> placeholders. Everything is re-hydrated 100% locally using your Vault Map.',
    vaultStatusReady: (count) => `Session Vault ready (${count} unique mappings loaded)`,
    vaultStatusEmpty: 'No Vault mappings loaded yet. Scrub data in Token mode or upload a saved vault JSON.',
    uploadVaultBtn: 'Load Vault (.json)',
    restoreInputLabel: 'AI Output with Tokens',
    restoreInputPlaceholder: 'Paste AI summary containing <<EMAIL_001>>, <<PHONE_001>>, <<CARD_001>>...',
    restoreOutputLabel: 'Restored Output (Local Only)',
    restoredCountBadge: (count) => `${count} tokens restored`,
    unknownTokensNote: (tokens) => `Unmatched tokens kept as-is: ${tokens.slice(0, 5).join(', ')}`,
    pricingTitle: 'Simple, one-time pricing. Zero subscription lock-in.',
    pricingSubtitle: 'Pay once. Process unlimited sensitive files on your own hardware forever.',
    freePlanTitle: 'Free',
    freePlanPrice: '$0',
    freePlanPeriod: 'forever',
    proPlanTitle: 'Pro Lifetime',
    proPlanPeriod: 'one-time early bird',
    buyProGlobal: 'Get Pro Lifetime',
    buyProCn: 'CNY Checkout',
    alreadyPurchased: 'Have a license key? Activate here',
    checkoutUnconfiguredTitle: 'Checkout not connected yet',
    checkoutUnconfiguredDesc:
      'Deployment is running without a live VITE_CHECKOUT_URL. Connect Creem, Lemon Squeezy, or Gumroad in repository secrets to accept real payments immediately.',
    freeFeatures: [
      '100% browser-side, zero uploads',
      'Up to 500 rows per file',
      'All 7 built-in PII & secret rules',
      'Luhn card & China ID checksum validation',
      'Partial Mask & Full Redact exports',
      'CSV, JSON, and raw text copy/download',
    ],
    proFeatures: [
      'Everything in Free',
      'Unlimited rows & large local files',
      'Export Vault Map (.json) for full round-trip restore',
      'Custom regex rule builder',
      'All future rule packs & browser updates',
      'Commercial use license',
    ],
    useCasesTitle: 'Built for privacy-conscious workflows',
    verifyPrivacyTitle: 'Don’t trust us — verify zero uploads in 5 seconds',
    verifyPrivacySteps: [
      'Press F12 (or Cmd+Option+I) to open Browser DevTools.',
      'Switch to the Network tab and click Clear.',
      'Drop any sensitive CSV or log file and scrub it — watch zero XHR/fetch requests fire.',
    ],
    faqTitle: 'Frequently asked questions',
    faqs: [
      {
        q: 'Does ScrubSheet send my CSV or API keys to any server?',
        a: 'No. ScrubSheet is a static frontend app. Parsing, Luhn/checksum validation, tokenization, and restoration execute exclusively inside your browser tab.',
      },
      {
        q: 'Why use Reversible Tokens instead of [REDACTED]?',
        a: 'If you replace every customer email with [REDACTED_EMAIL], ChatGPT loses the ability to group repeat buyers or detect duplicates. Deterministic tokens like <<EMAIL_001>> preserve relationships so you can restore the AI’s findings locally afterward.',
      },
      {
        q: 'How does Pro licensing work without a backend?',
        a: 'We use Lemon Squeezy or Gumroad as Merchant of Record. Your license key is verified directly via their public license API and saved locally in your browser.',
      },
    ],
    modalTitle: 'Activate ScrubSheet Pro',
    modalDesc: 'Enter the license key from your Creem, Lemon Squeezy, or Gumroad receipt.',
    modalPlaceholder: 'XXXX-XXXX-XXXX-XXXX',
    modalActivate: 'Activate',
    modalDeactivate: 'Deactivate License',
    modalCancel: 'Close',
    modalDevHint: 'Dev mode only: enter DEV-PREVIEW to test Pro features locally.',
    footerPrivacy: 'Zero backend · Zero data collection · Runs 100% locally in your browser.',
    footerBuiltWith: 'ScrubSheet © 2026',
  },
  zh: {
    brand: 'ScrubSheet',
    taglineBadge: '纯本地运行',
    zeroUploadBadge: '0 KB 上传 · 数据不出浏览器',
    activateLicense: '激活 Pro',
    proActive: 'Pro 已激活',
    heroTitle: '粘贴给 AI 前，一键脱敏隐私与密钥。',
    heroSubtitle:
      '直接在浏览器内存中清洗 CSV、JSON 和开发日志，支持确定性可逆令牌还原。无后端服务器，零数据上传。',
    heroPrivacyNote: '可自证安全：打开 F12 → Network 面板，执行脱敏时不会产生任何网络上传请求。',
    tabScrub: '1. 脱敏与清洗',
    tabRestore: '2. 还原 AI 结果',
    dropzoneTitle: '拖入 CSV、TSV、JSON、TXT 或 LOG 文件',
    dropzoneSubtitle: '或点击选择文件 — 全部在你的本地 CPU 内存中处理',
    pastePlaceholder: '或直接在此粘贴 CSV 数据、JSON 数组或服务器日志...',
    trySampleLabel: '体验示例：',
    clearInput: '清空',
    loadedFile: '已加载',
    presetsTitle: '合规预设',
    modeTitle: '脱敏模式',
    modeToken: '可逆令牌 (推荐)',
    modeTokenDesc: '如 <<EMAIL_001>>，保留重复关联关系，支持还原 AI 输出',
    modeMask: '部分掩码',
    modeMaskDesc: '如 a***@acme.com、138****5678、****-4242',
    modeRedact: '完全隐去',
    modeRedactDesc: '如 [REDACTED_EMAIL]、[REDACTED_API_KEY]',
    rulesTitle: '检测规则',
    hygieneTitle: '表格清洗',
    trimWhitespace: '去除首尾空格',
    dropEmptyRows: '删除空行',
    deduplicateRows: '去除完全重复行',
    normalizeEmails: '邮箱统一小写',
    customRulesTitle: '自定义正则规则',
    customRuleName: '标签 (如 ORDER_ID)',
    customRulePattern: '正则 (如 ORD-\\d{6})',
    addRule: '添加',
    proBadge: 'PRO',
    statRows: '数据行',
    statPii: '捕获敏感项',
    statDupes: '移除重复',
    statTime: '耗时',
    viewTable: '表格预览',
    viewRaw: '文本输出',
    downloadCsv: '下载 CSV',
    downloadJson: '下载 JSON',
    downloadVault: '映射字典 (.json)',
    copyOutput: '复制结果',
    copied: '已复制',
    freeCapWarning: (processed, total) =>
      `免费版已处理前 ${processed.toLocaleString()} / ${total.toLocaleString()} 行。升级 Pro 即可解锁不限行数本地处理。`,
    upgradeCta: '解锁 Pro',
    vaultProNotice: '导出映射字典 (.json) 用于完整可逆还原属于 Pro 功能（预览免费）。',
    emptyPreviewTitle: '暂未加载数据',
    emptyPreviewSubtitle: '拖入文件、粘贴文本，或点击上方示例数据集即可实时预览脱敏效果。',
    excludedColumnsLabel: '已隐藏列：',
    restoreColumn: '恢复',
    dropColumnTitle: '从输出中移除该列',
    restoreTitle: '将 AI 回复中的令牌还原为真实数据',
    restoreSubtitle:
      '粘贴来自 ChatGPT、Claude 或 DeepSeek 等包含 <<EMAIL_001>> 的输出，系统将 100% 在本地使用映射字典还原。',
    vaultStatusReady: (count) => `当前会话字典已就绪（共 ${count} 条唯一映射）`,
    vaultStatusEmpty: '尚未加载映射字典。请先在“可逆令牌”模式下脱敏数据，或导入已保存的字典 JSON。',
    uploadVaultBtn: '导入字典 (.json)',
    restoreInputLabel: '包含令牌的 AI 输出',
    restoreInputPlaceholder: '粘贴含有 <<EMAIL_001>>、<<PHONE_001>>、<<CARD_001>> 的 AI 分析结果...',
    restoreOutputLabel: '本地还原结果',
    restoredCountBadge: (count) => `已还原 ${count} 个令牌`,
    unknownTokensNote: (tokens) => `以下未匹配令牌已保留原样：${tokens.slice(0, 5).join(', ')}`,
    pricingTitle: '透明一次性买断，无订阅捆绑。',
    pricingSubtitle: '一次付费，永久在你自己的设备上不限量处理敏感文件。',
    freePlanTitle: '免费版',
    freePlanPrice: '¥0',
    freePlanPeriod: '永久免费',
    proPlanTitle: 'Pro 终身版',
    proPlanPeriod: '早鸟一次性买断',
    buyProGlobal: '购买国际版 (USD)',
    buyProCn: '国内支付 (CNY)',
    alreadyPurchased: '已有激活码？点此激活',
    checkoutUnconfiguredTitle: '收款链接尚未配置',
    checkoutUnconfiguredDesc:
      '当前构建未注入 VITE_CHECKOUT_URL。连接 Creem、Lemon Squeezy 或 Gumroad 并在 GitHub Secrets 中配置后即可自动收款。',
    freeFeatures: [
      '100% 浏览器本地运行，零数据上传',
      '单文件最高处理 500 行',
      '内置 7 大隐私与密钥检测规则',
      '银行卡 Luhn 与中国身份证国标校验',
      '支持部分掩码 / 完全隐去模式导出',
      '支持 CSV、JSON 与纯文本下载/复制',
    ],
    proFeatures: [
      '包含免费版全部功能',
      '不限行数，本地大文件极速清洗',
      '导出映射字典 (.json) 支持完整可逆还原',
      '自定义正则表达式脱敏规则',
      '包含后续全部规则包与版本更新',
      '支持商业用途授权',
    ],
    useCasesTitle: '专为隐私敏感的日常工作流打造',
    verifyPrivacyTitle: '无需盲信，5 秒自行验证零上传',
    verifyPrivacySteps: [
      '按 F12（Mac 按 Cmd+Option+I）打开浏览器开发者工具。',
      '切换到 Network（网络）面板并清空记录。',
      '拖入任意敏感 CSV 或日志执行脱敏 — 确认没有任何 XHR / fetch 上传请求。',
    ],
    faqTitle: '常见问题',
    faqs: [
      {
        q: 'ScrubSheet 会把我的表格或 API Key 上传到服务器吗？',
        a: '绝对不会。ScrubSheet 是纯静态前端应用，解析、校验、脱敏和还原全部在你的浏览器标签页内存里完成。',
      },
      {
        q: '为什么要使用“可逆令牌”而不是直接 [REDACTED]？',
        a: '如果把所有客户邮箱都替换成 [REDACTED]，AI 就无法识别复购用户或关联记录。确定性令牌（如 <<EMAIL_001>>）能保留数据关系，分析完还能在本地一键还原。',
      },
      {
        q: '没有后端，Pro 激活码是怎么验证的？',
        a: '使用 Lemon Squeezy / Gumroad 作为合规代收平台（Merchant of Record），浏览器直接调用官方许可证接口校验，并安全存储在你的本地缓存中。',
      },
    ],
    modalTitle: '激活 ScrubSheet Pro',
    modalDesc: '请输入你在 Creem、Lemon Squeezy 或 Gumroad 订单邮件中收到的激活码。',
    modalPlaceholder: 'XXXX-XXXX-XXXX-XXXX',
    modalActivate: '立即激活',
    modalDeactivate: '注销本地授权',
    modalCancel: '关闭',
    modalDevHint: '仅开发环境可用：输入 DEV-PREVIEW 可本地预览 Pro 功能。',
    footerPrivacy: '零后端 · 零数据收集 · 100% 浏览器本地处理。',
    footerBuiltWith: 'ScrubSheet © 2026',
  },
};
