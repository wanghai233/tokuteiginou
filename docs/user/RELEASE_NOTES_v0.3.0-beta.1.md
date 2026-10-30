# MeetingCopilot v0.3.0-beta.1

2026-10-30 · Windows · 外语会议与面试助手

## 中文

- 设置改为紧凑独立置顶窗口，六类配置，底部固定保存操作；切换分类保留草稿。
- 自动中文翻译改为可选开关，默认关闭；手动翻译保留。修复重复请求与跨会话译文错位。
- 提词与翻译支持 DeepSeek、ChatGPT（OpenAI API）、其他 OpenAI 兼容服务；截图支持 ChatGPT 和其他兼容视觉服务。
- DeepSeek 默认预设更新为 `deepseek-flash`，显式关闭思考；OpenAI 文本和图片预设为 `gpt-4.1-mini`，可自行编辑模型 ID。
- 新增最大化／还原按钮；中文界面；识别与回答语种独立设置，包含日语。
- 重写设置中的帮助与诊断，支持生成、复制报告和打开本地数据目录。
- 应用下载、反馈和文档链接改为本仓库。保留原应用标识、用户数据目录、作者署名和许可证。

### 升级与范围

现有会话与 Key 继续从 `%APPDATA%/MeetingCopilot/` 读取。已有配置不会自动替换成新服务商；按需到设置中选择和测试。未设置过自动翻译偏好的用户，本次升级后默认为关闭。

日语识别能力依赖所选模型。其他服务商需提供 OpenAI 兼容接口，不包含原生 Anthropic Messages 适配。本版本未接入新的 Qwen 或 Azure 识别引擎。Windows 采集保护需在实际会议软件中确认。Beta 安装包未签名。

## English

Compact always-on-top settings; optional Chinese transcript translation (off by default); separate provider/model/URL/key controls; DeepSeek and OpenAI-compatible text and screenshot configuration; maximize/restore; rewritten local help and diagnostics. Existing application IDs, data paths and attribution are preserved.

Existing profiles keep their provider choices. Translation is disabled when no preference was stored. Native Anthropic Messages is not supported. No new Qwen or Azure ASR engine is included. Japanese support depends on the selected model; capture protection depends on the sharing application. Windows beta binaries are unsigned.

## 验证 / Validation

- TypeScript typecheck, 367 unit tests, Python sidecar tests, production build and Transformers patch verification.
- Isolated Electron UI checks for translation off/on, provider menus, credential isolation, draft persistence, save feedback and local diagnostics. These checks use mock services, not paid provider requests.
- Windows release workflow builds installer / portable executables and SHA256 files and prepares a draft Release.
