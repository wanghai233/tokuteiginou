# Troubleshooting

## No transcript

Play speech, click Start, check the meeting output device and audio settings, then test the ASR connection. Verify model, endpoint, key, region access and account credits. Local backends need separate models and Python environments; see the Windows setup guide.

## Transcript but no Chinese translation

Automatic translation is off by default. Enable it under 实时转录 and save; it applies to new finalized transcripts. Check the answer provider connection. Manual translation and retries remain available on each segment.

## No answers or failed screenshots

Answers and screenshots use separate configuration slots. Test each endpoint, model and key. Screenshot models need image input. Custom providers require an OpenAI-compatible API, not native Anthropic Messages.

## Japanese recognition or answer language

Recognition language and answer language are independent. Confirm backend language support; local FunASR and cloud Fun-ASR-Realtime do not imply identical capabilities. Avoid overlapping speakers where possible.

## Window behavior and sharing

Settings stay on top; the main stealth switch controls content protection. Verify behavior using your meeting app's preview. Existing data remains under `%APPDATA%/MeetingCopilot/`; do not delete it during an upgrade.

## Reporting issues

Generate a local report under 帮助与诊断 and attach it with reproduction steps to [Issues](https://github.com/wanghai233/tokuteiginou/issues). Do not attach API keys, resumes or meeting contents.
