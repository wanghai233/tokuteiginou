# MeetingCopilot · 外语会议与面试助手

**v0.3.0-beta.1 · Windows · BYOK · 日语方向**

实时转录对方声音，以自己的 API Key 调用大模型，生成可直接朗读的第一人称提词答案。支持日语、英语和中文识别设置、可选中文对照翻译，以及 Windows 窗口采集保护。

[English](README.md) · [版本说明](docs/user/RELEASE_NOTES_v0.3.0-beta.1.md) · [下载与历史版本](https://github.com/wanghai233/tokuteiginou/releases) · [问题反馈](https://github.com/wanghai233/tokuteiginou/issues)

## 本次更新

- 设置改为宽度约 720 像素的独立置顶窗口，按实时转录、提词与翻译、音频、窗口、截图、帮助分类。
- 实时转录新增“自动翻译成中文”开关，默认关闭；开启并保存后，原文下方显示中文译文。关闭时仍可逐条点击“译”。
- 提词模型服务商：DeepSeek、ChatGPT（OpenAI API）、其他服务商；截图问答：ChatGPT、其他服务商。
- 服务商、模型 ID、API 地址和 Key 分开配置。Claude、Grok 等需提供 OpenAI 兼容接口，未实现 Claude 原生 Messages 接口。
- 主窗口新增最大化／还原；帮助与诊断重新编写。界面使用中文，识别语言与答案语言独立设置。

## 主要功能

| 功能 | 说明 |
|---|---|
| 实时转录 | 系统回环采集对方声音，可独立启用麦克风通道；支持临时字幕和最终句子 |
| ASR 后端 | 阿里云 Fun-ASR-Realtime、兼容流式服务、本地 FunASR / MOSS、Whisper 和分段识别 |
| 日语使用 | 可将会议识别语言、答案语言分别设为日语；具体语种能力取决于所选后端 |
| 中文翻译 | 可选自动翻译，或逐条手动翻译；译文不加入回答上下文 |
| 第一人称提词 | 按句回答、持续答、自由提问；简历与 JD 按会话导入，支持 MD / TXT / DOCX / PDF |
| 会话管理 | 独立转录、问答、资料和滚动备忘，本地持久化 |
| 截图问答 | 框选截图交给支持图片输入的模型 |
| 窗口操作 | 隐身开关、隐藏／呼出快捷键、最大化／还原、托盘和深浅主题 |
| 本地诊断 | 生成、复制诊断报告，打开本地数据目录；不包含 Key、转录和简历正文 |

Windows 采集保护依赖录屏和会议软件的采集方式。请在实际共享软件中预览确认；首次配置向导是普通窗口，方便协助配置。

## 安装与快速开始

Windows 10 / 11 x64。下载本仓库 Releases 中对应版本的安装版或免安装版；未看到该版本资产时，可按下节从源码运行。Beta 安装包未签名，文件以发布页和 SHA256 校验值为准。

1. 首次启动完成配置向导，随后点击主界面的设置。
2. **实时转录**：选择云端实时流式，配置阿里云服务地址、模型和自己的 API Key，测试连接。日语场景选择支持日语的模型，例如 `fun-asr-realtime`，将会议识别语言设为日语。
3. **提词与翻译**：配置 DeepSeek、ChatGPT 或兼容接口。DeepSeek 默认 `deepseek-flash`（非思考），ChatGPT 预设 `gpt-4.1-mini`，也可填写账户支持的其他模型 ID。答案语言可设为日语。
4. 需要中文对照时，在实时转录中开启“自动翻译成中文”，然后保存。
5. 播放会议声音，点击“开始”。左侧显示原文，在一句话上点击“答”，右侧流式生成答案；可导入简历与 JD。
6. 截图问答使用单独的模型与 Key 配置；模型必须支持图片输入。

所有模型费用由你的服务商账户结算，应用不提供内置 Key。ChatGPT 选项接入 OpenAI API，而不是登录 ChatGPT 网页账户。

[快速开始](docs/user/QUICK_START.zh-CN.md) · [API Key 指南](docs/user/API_KEYS.zh-CN.md) · [故障排查](docs/user/TROUBLESHOOTING.zh-CN.md)

## 从源码运行

需要 Node.js 20+ 和 npm。云端后端不需要安装 Python；本地识别需要额外模型和环境。

```powershell
git clone https://github.com/wanghai233/tokuteiginou.git
cd tokuteiginou
npm ci
npm run dev
```

`npm ci` 会自动应用 `patches/` 中的 Transformers.js 补丁，请保留。运行编译版使用 `npm run build` 后执行 `npm start`。

```powershell
npm run typecheck
npm test
npm run test:python
npm run verify
npm run verify:patched
npm run dist:win
```

`dist:win` 生成 `release/MeetingCopilot-0.3.0-beta.1-win-x64.exe` 与对应 portable 版本。推送 `v*` 标签会触发 GitHub Actions 构建 Windows 资产并创建草稿 Release。

本地模型部署：[Windows 指南](docs/windows/SETUP.zh-CN.md)。原有 macOS 源码路径保留，但本分支当前开发与验证重点为 Windows。

## 技术结构与数据

- `electron/`：窗口、托盘、IPC、设置、会话、模型请求与 ASR 宿主。
- `electron/asr/`：独立 utilityProcess 中的识别、VAD 与协议适配；不要将推理移入主进程。
- `src/`：React 界面、AudioWorklet 音频采集、设置和帮助。
- `shared/`：公共类型、IPC 协议、服务商目录与转录逻辑。
- `tools/`、`test/`：Python 侧车、验证脚本和测试。

设置、Key 和会话位于 `%APPDATA%/MeetingCopilot/`。保留原应用标识与数据路径，升级可继续读取已有数据。Key 优先通过系统凭据服务加密；云端 ASR、翻译与回答会向所配置服务商发送对应音频、文本或图片。文档在本地解析，其内容会作为回答背景发送给所选 LLM。

## 来源与协议

本分支基于 [JWM0203/MeetingCopilot](https://github.com/JWM0203/MeetingCopilot)，保留原作者署名与 [Apache-2.0 许可证](LICENSE)。本仓库维护地址为 [wanghai233/tokuteiginou](https://github.com/wanghai233/tokuteiginou)。
