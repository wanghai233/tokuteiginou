import type { UiLang } from '../shared/protocol';
import type { TrayMenuLabels } from '../shared/trayMenu';

/**
 * Main-process user-facing strings (dialogs, overlay tip, high-visibility
 * errors). The renderer chrome has its own dictionary in src/i18n.tsx; deep
 * engine diagnostics stay untranslated on purpose.
 */
const zh = {
  regionTip: '拖动框选要识别的区域 · Esc 取消',
  kbImportTitle: '导入个人知识库（.md / .txt）',
  docFilter: '文档',
  pickResumeTitle: '导入我的简历（md/txt/docx/pdf）',
  pickJdTitle: '导入岗位JD（md/txt/docx/pdf）',
  noApiKey: '未设置 API Key，请在设置里填入后重试',
  noApiKeyShort: '未设置 API Key',
  noVision: '未配置视觉模型：请在设置里填 Vision Base URL / 模型 / Key（如 MiMo / Gemini）',
  sidecarFail: (msg: string) => `本地 ASR 引擎启动失败：${msg}`,
  /** wraps the ASR worker's own (English, log-friendly) engine diagnostics */
  asrEngineFail: (msg: string) => `语音识别引擎异常：${msg}`,
  setupQuitTitle: '尚未完成配置',
  setupQuitMessage: '配置尚未完成，确定退出吗？可稍后从设置中重新打开向导。',
  setupQuitConfirm: '退出',
  setupQuitCancel: '继续配置',
  tray: {
    brand: 'MeetingCopilot',
    showWindow: '显示窗口',
    hideWindow: '隐藏窗口',
    startCapture: '开始转写',
    stopCapture: '停止转写',
    newSession: '新建会话',
    settings: '设置',
    serviceStatus: '服务状态',
    help: '帮助与教程',
    checkUpdates: '检查更新',
    quit: '退出',
    capturing: '转写中',
  } satisfies TrayMenuLabels,
  trayNoticeTitle: 'MeetingCopilot 仍在运行',
  trayNoticeBody: '窗口已隐藏，可从系统托盘图标重新打开；托盘菜单里也能直接退出。',
};

type MainDict = typeof zh;

const en: MainDict = {
  regionTip: 'Drag to select a region · Esc to cancel',
  kbImportTitle: 'Import personal knowledge base (.md / .txt)',
  docFilter: 'Documents',
  pickResumeTitle: 'Import my resume (md/txt/docx/pdf)',
  pickJdTitle: 'Import the job description (md/txt/docx/pdf)',
  noApiKey: 'API Key not set — add one in Settings and retry',
  noApiKeyShort: 'API Key not set',
  noVision: 'Vision model not configured: set the Vision Base URL / model / key in Settings (e.g. MiMo / Gemini)',
  sidecarFail: (msg: string) => `Local ASR engine failed to start: ${msg}`,
  asrEngineFail: (msg: string) => `Speech recognition engine error: ${msg}`,
  setupQuitTitle: 'Setup is not finished',
  setupQuitMessage:
    'Setup is not finished. Quit anyway? You can reopen the wizard later from Settings.',
  setupQuitConfirm: 'Quit',
  setupQuitCancel: 'Keep setting up',
  tray: {
    brand: 'MeetingCopilot',
    showWindow: 'Show window',
    hideWindow: 'Hide window',
    startCapture: 'Start transcription',
    stopCapture: 'Stop transcription',
    newSession: 'New session',
    settings: 'Settings',
    serviceStatus: 'Service status',
    help: 'Help & guides',
    checkUpdates: 'Check for updates',
    quit: 'Quit',
    capturing: 'transcribing',
  },
  trayNoticeTitle: 'MeetingCopilot is still running',
  trayNoticeBody:
    'The window is hidden — reopen it from the tray icon. The tray menu also has Quit.',
};

const ja: MainDict = {
  regionTip: '認識する領域をドラッグで選択 · Esc でキャンセル',
  kbImportTitle: '個人ナレッジベースをインポート（.md / .txt）',
  docFilter: 'ドキュメント',
  pickResumeTitle: '自分の履歴書をインポート（md/txt/docx/pdf）',
  pickJdTitle: '求人JDをインポート（md/txt/docx/pdf）',
  noApiKey: 'API Key が未設定です。設定で入力してから再試行してください',
  noApiKeyShort: 'API Key 未設定',
  noVision: '視覚モデルが未設定です：設定で Vision Base URL / モデル / Key を入力してください（例：MiMo / Gemini）',
  sidecarFail: (msg: string) => `ローカル ASR エンジンの起動に失敗しました：${msg}`,
  /** wraps the ASR worker's own (English, log-friendly) engine diagnostics */
  asrEngineFail: (msg: string) => `音声認識エンジンの異常：${msg}`,
  setupQuitTitle: '設定が完了していません',
  setupQuitMessage: '設定はまだ完了していません。終了しますか？ 後で設定からウィザードを再度開けます。',
  setupQuitConfirm: '終了',
  setupQuitCancel: '設定を続ける',
  tray: {
    brand: 'MeetingCopilot',
    showWindow: 'ウィンドウを表示',
    hideWindow: 'ウィンドウを隠す',
    startCapture: '文字起こし開始',
    stopCapture: '文字起こし停止',
    newSession: '新しいセッション',
    settings: '設定',
    serviceStatus: 'サービス状態',
    help: 'ヘルプとチュートリアル',
    checkUpdates: '更新を確認',
    quit: '終了',
    capturing: '文字起こし中',
  },
  trayNoticeTitle: 'MeetingCopilot は実行中です',
  trayNoticeBody: 'ウィンドウは非表示です。トレイアイコンから再度開けます。トレイメニューから終了もできます。',
};

const dicts: Record<UiLang, MainDict> = { zh, en, ja };

export function mainStrings(lang: UiLang | undefined, fallback: UiLang): MainDict {
  return dicts[lang ?? fallback];
}
