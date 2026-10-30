# API keys and models

Use your own provider accounts. Provider, model ID, base URL and key are configured separately. Keys are not interchangeable between providers; changing the API URL requires the matching key. Connection tests make small real requests; save settings after testing.

| Purpose | Settings section | Providers |
|---|---|---|
| Transcription | 实时转录 | Aliyun streaming, compatible services, local or segment backends |
| Answers / Chinese translation | 提词与翻译 | DeepSeek, ChatGPT, custom |
| Screenshots | 截图问答 | ChatGPT, custom |

- **DeepSeek**: create a key at [the API platform](https://platform.deepseek.com/api_keys). Base URL `https://api.deepseek.com/v1`, default model `deepseek-flash` with thinking disabled.
- **ChatGPT (OpenAI API)**: create a key at [the API platform](https://platform.openai.com/api-keys). Base URL `https://api.openai.com/v1`, editable text / vision preset `gpt-4.1-mini`. This uses an API key rather than a ChatGPT web login.
- **Claude, Grok and custom providers**: supply an OpenAI Chat Completions-compatible base URL, model ID and key. The app appends `/chat/completions`. Native Anthropic `/v1/messages` is not implemented. Screenshot models must accept `image_url` input.
- **Aliyun streaming ASR**: obtain a key from [Model Studio](https://bailian.console.aliyun.com/). The preset uses `wss://dashscope.aliyuncs.com/api-ws/v1/inference` and `fun-asr-realtime`. Workspace-specific URLs may be entered manually. Confirm region access and Japanese support for the model version you choose.

Keys use OS-backed encryption when available. The UI exposes only configuration state and a masked hint. Optional Chinese translation uses the answer provider and its text billing; disable it under 实时转录 when not needed.
