# MeetingCopilot · Foreign-language meeting copilot

**v0.3.0-beta.1 · Windows · BYOK · Japanese-focused**

Live system-audio transcription and first-person answers you can read aloud, using your own model API keys. The interface is Chinese; recognition and answer languages are configured separately.

[简体中文](README.zh-CN.md) · [Release notes](docs/user/RELEASE_NOTES_v0.3.0-beta.1.md) · [Releases](https://github.com/wanghai233/tokuteiginou/releases) · [Issues](https://github.com/wanghai233/tokuteiginou/issues)

## What's new

- Compact, always-on-top settings window with separate sections for transcription, answers, audio, window behavior, screenshots and local diagnostics.
- Optional automatic Chinese translation under finalized transcripts. **Off by default**; save the switch to enable it. Per-segment manual translation remains available.
- Answer providers: DeepSeek, ChatGPT (OpenAI API), and custom providers. Screenshot providers: ChatGPT and custom providers.
- Separate provider, model ID, base URL, key and connection testing. Claude / Grok require an OpenAI-compatible endpoint; native Anthropic Messages is not implemented.
- Maximize / restore controls and rewritten help. Existing local settings and sessions remain readable.

## Features

- Streaming partial and final transcripts from system audio, with an independent microphone channel.
- Fun-ASR-Realtime and compatible streaming backends; advanced local FunASR / MOSS / Whisper and segment-based ASR remain available. Language support depends on the selected backend.
- Japanese, English and Chinese recognition / answer settings; optional Chinese translation kept outside answer context.
- Streaming first-person answers, continuous answering, resume and job-description imports (MD / TXT / DOCX / PDF), isolated sessions and rolling interview memory.
- Screenshot questions using image-capable models, window content protection, hide/show shortcuts, tray controls and themes.
- Local diagnostics reports that exclude API keys, transcripts and resume text.

Windows capture protection depends on the recording application. Verify it with the meeting software you use. The initial setup wizard is a normal share-visible window.

## Quick start

Windows 10 / 11 x64. Download the matching installer or portable executable from this repository's Releases page. If assets are not available yet, run from source below. Beta builds are unsigned; verify published SHA256 files.

1. Complete onboarding and open Settings.
2. Under **实时转录**, configure a streaming ASR provider, model, endpoint and key, then test the connection. For Japanese, use a Japanese-capable model and select Japanese recognition.
3. Under **提词与翻译**, configure DeepSeek (`deepseek-flash`, non-thinking), ChatGPT (`gpt-4.1-mini` preset), or a compatible endpoint. Model IDs remain editable. Select the answer language independently.
4. Enable **自动翻译成中文** only if desired, then save.
5. Play meeting audio and click Start. Use the answer button on a transcript sentence or continuous answering. Import your resume / JD for personal context.
6. Configure an image-capable model and key separately for screenshot questions.

ChatGPT here uses an OpenAI API key. All provider charges are billed to your own accounts. No bundled keys are included.

[Quick start](docs/user/QUICK_START.en.md) · [API keys](docs/user/API_KEYS.en.md) · [Troubleshooting](docs/user/TROUBLESHOOTING.en.md)

## Development

Node.js 20+ and npm. Cloud ASR does not require Python. Local backends need additional environments and model weights.

```powershell
git clone https://github.com/wanghai233/tokuteiginou.git
cd tokuteiginou
npm ci
npm run dev
```

Keep `patches/`: installation applies a required Transformers.js patch. To run compiled code, use `npm run build` then `npm start`.

```powershell
npm run typecheck
npm test
npm run test:python
npm run verify
npm run verify:patched
npm run dist:win
```

Windows installers and portable builds are generated under `release/`. Pushing a `v*` tag runs the Windows release workflow and creates a draft GitHub Release. Local backend setup: [Windows guide](docs/windows/SETUP.md). Legacy macOS source paths remain, but this branch focuses on Windows development and validation.

## Architecture and data

Electron manages windows, IPC, credentials, JSON session storage and LLM requests. ASR runs in an isolated utilityProcess; optional Python sidecars run separately. React renders the transcript, answers and settings; AudioWorklet supplies PCM audio. Shared protocols and provider metadata live in `shared/`.

Data remains under `%APPDATA%/MeetingCopilot/`; the application ID and directory are preserved for upgrades. Keys use OS-backed encryption when available. Cloud providers receive the relevant audio, text or screenshots. Documents are parsed locally, and their text can be sent as LLM answer context.

## Attribution and license

Based on [JWM0203/MeetingCopilot](https://github.com/JWM0203/MeetingCopilot). Original attribution and the [Apache-2.0 license](LICENSE) are retained. This branch is maintained at [wanghai233/tokuteiginou](https://github.com/wanghai233/tokuteiginou).
