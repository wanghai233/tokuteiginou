# API Key 与模型配置

每项服务使用你自己的账户、API 地址与 Key。不同服务商之间不能混用 Key；切换 API 地址后需填写对应 Key。保存前可以测试连接，测试会发送少量真实请求。

| 用途 | 设置位置 | 服务商 |
|---|---|---|
| 会议转录 | 实时转录 | 阿里云实时识别、兼容流式服务、本地后端或分段后端 |
| 提词与中文翻译 | 提词与翻译 | DeepSeek、ChatGPT、其他服务商 |
| 图片问题 | 截图问答 | ChatGPT、其他服务商 |

## DeepSeek

在 [DeepSeek 平台](https://platform.deepseek.com/api_keys) 创建 Key。API 地址为 `https://api.deepseek.com/v1`，默认模型为 `deepseek-flash`。应用对该模型关闭思考模式，以优先输出答案正文。可根据账户权限填写其他模型。

## ChatGPT（OpenAI API）

在 [OpenAI API 平台](https://platform.openai.com/api-keys) 创建 Key。API 地址为 `https://api.openai.com/v1`。文本和截图预设使用 `gpt-4.1-mini`，模型 ID 可编辑。这里使用 API Key 接入，不使用 ChatGPT 网页登录状态。

## 其他服务商：Claude、Grok 等

填写提供 **OpenAI Chat Completions 兼容接口** 的 Base URL、模型 ID 和 Key。应用会在 Base URL 后添加 `/chat/completions`，不要重复填写该路径。Claude 原生 `/v1/messages` 接口不在当前适配范围内。截图服务需额外支持 `image_url` 图片输入。

## 阿里云实时识别

在 [阿里云百炼](https://bailian.console.aliyun.com/) 获取 Key，确认模型与地域可用。预设 WebSocket 地址为 `wss://dashscope.aliyuncs.com/api-ws/v1/inference`，模型为 `fun-asr-realtime`。使用工作空间地址时填写账户提供的完整地址。日语使用前确认模型版本支持日语。

## 本地保存与测试

Key 优先经系统凭据服务加密保存，界面只显示配置状态和末尾提示。连接测试成功后仍需保存设置。自动中文翻译使用回答模型，会产生该服务商的文本请求费用；可随时在实时转录中关闭并保存。
