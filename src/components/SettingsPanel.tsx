import { useEffect, useRef, useState } from 'react';
import type {
  AnswerLang,
  AsrLanguage,
  FontScale,
  ProviderSlot,
  ProviderTestResult,
  ProviderVerification,
  PublicSettings,
  ThemeMode,
} from '../../shared/protocol';
import {
  LOCAL_REALTIME_MODELS,
  PROVIDER_HELP,
  findPresetByEndpoint,
  providerIdForEndpoint,
  type ProviderCapability,
  type ProviderPreset,
} from '../../shared/providerCatalog';
import {
  candidateKeyTest,
  isTestableTarget,
  storedKeyTest,
  type EndpointTarget,
} from '../../shared/providerTestRequests';
import { sanitizeApiKeyInput } from '../../shared/keyInput';
import { listMics } from '../audio/micCapture';
import { useT } from '../i18n';
import { SettingsHelp } from './SettingsHelp';
import { ProviderFields } from './ProviderFields';
import { ConnectionResult } from './providers/ConnectionResult';
import { connectionResultCopy } from './providers/copy';

type AsrBackend = 'local' | 'cloud' | 'cloud-realtime' | 'local-realtime';

/**
 * One API-key slot in the panel. Keys are write-only: the renderer never sees
 * a stored key, only whether one exists plus its last-4 hint. Three outcomes
 * feed the save patch — leave alone (undefined), replace (the new plaintext),
 * delete (`''`, which SettingsStore.applyPatch treats as "clear this slot").
 */
function useKeySlot() {
  const [value, setValue] = useState('');
  const [editing, setEditing] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const reset = (): void => {
    setValue('');
    setEditing(false);
    setPendingDelete(false);
    setConfirming(false);
  };

  /** the `apiKey` field for the settings patch, or undefined to keep it */
  const patchValue = (): string | undefined => {
    if (pendingDelete) return '';
    const clean = sanitizeApiKeyInput(value).value;
    return clean || undefined;
  };

  return {
    value,
    setValue,
    editing,
    setEditing,
    pendingDelete,
    setPendingDelete,
    confirming,
    setConfirming,
    reset,
    patchValue,
  };
}

type KeySlot = ReturnType<typeof useKeySlot>;

/** in-flight / finished connection test for one provider slot */
interface SlotTest {
  testing: boolean;
  result?: ProviderTestResult;
  at?: number;
  /** the IPC itself failed (provider failures arrive as a result, not a throw) */
  error?: string;
  /** the verdict belongs to a key that is typed but not saved yet */
  candidate?: boolean;
}

/** the public (secret-free) view of one credential slot */
function publicSlot(
  s: PublicSettings,
  slot: ProviderSlot,
): { apiKeySet: boolean; apiKeyHint?: string; verification?: ProviderVerification } {
  switch (slot) {
    case 'llm':
      return s.llm;
    case 'vision':
      return s.vision;
    case 'asr-cloud':
      return s.asr.cloud;
    case 'asr-realtime':
    default:
      return s.asr.realtime;
  }
}

/**
 * BYOK settings (R7). Reorganised in Phase 2 into 常用 / 高级 (SPEC §G) and
 * Provider metadata is shared with onboarding; the settings UI filters
 * choices by capability and keeps legacy configurations readable.
 * baseUrl/model keep being stored in settings for compatibility; providerId is
 * derived from them at save time.
 */
export function SettingsPanel({
  settings,
  onSaved,
  onClose,
}: {
  settings: PublicSettings;
  onSaved: (s: PublicSettings) => void;
  onClose: () => void;
}) {
  const t = useT();
  const [baseUrl, setBaseUrl] = useState(settings.llm.baseUrl);
  const [model, setModel] = useState(
    settings.llm.model === 'deepseek-chat' && settings.llm.baseUrl.replace(/\/+$/, '') === 'https://api.deepseek.com/v1'
      ? 'deepseek-flash' : settings.llm.model,
  );
  const [answerLang, setAnswerLang] = useState<AnswerLang>(settings.llm.answerLang);
  const [language, setLanguage] = useState<AsrLanguage>(settings.asr.language);
  const [autoTranslate, setAutoTranslate] = useState(settings.asr.autoTranslate ?? false);
  const [hotkey, setHotkey] = useState(settings.ui.hotkeyToggle);
  const [visionBaseUrl, setVisionBaseUrl] = useState(settings.vision.baseUrl ?? '');
  const [visionModel, setVisionModel] = useState(settings.vision.model ?? '');
  const [visionProxy, setVisionProxy] = useState(settings.vision.proxyUrl ?? '');
  const [asrBackend, setAsrBackend] = useState<AsrBackend>(settings.asr.backend);
  const [cloudBaseUrl, setCloudBaseUrl] = useState(settings.asr.cloud.baseUrl ?? '');
  const [cloudModel, setCloudModel] = useState(settings.asr.cloud.model ?? '');
  const [rtBaseUrl, setRtBaseUrl] = useState(settings.asr.realtime.baseUrl ?? '');
  const [rtModel, setRtModel] = useState(settings.asr.realtime.model ?? '');
  const [rtLocalModel, setRtLocalModel] = useState(
    settings.asr.localRealtime.model ?? 'fun-asr-nano',
  );
  const [hotkeyShot, setHotkeyShot] = useState(settings.ui.hotkeyShot);
  const [autoLaunch, setAutoLaunch] = useState(settings.ui.autoLaunch);
  const [fontScale, setFontScale] = useState<FontScale>(settings.ui.fontScale ?? 'medium');
  const [theme, setTheme] = useState<ThemeMode>(settings.ui.theme ?? 'dark');
  const [themDeviceId, setThemDeviceId] = useState(settings.audio.themDeviceId ?? '');
  const [micDeviceId, setMicDeviceId] = useState(settings.audio.micDeviceId ?? '');
  const [devices, setDevices] = useState<{ deviceId: string; label: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [category, setCategory] = useState('asr');
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => { contentRef.current?.scrollTo(0, 0); }, [category]);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  /** weak-crypto confirmation is pending; nothing has been sent to main yet */
  const [confirmWeak, setConfirmWeak] = useState(false);

  const llmKey = useKeySlot();
  const visionKey = useKeySlot();
  const cloudKey = useKeySlot();
  const rtKey = useKeySlot();

  /**
   * Live secret-free snapshot. The props seed the form once (uncontrolled by
   * design: the panel is a draft the user commits with 保存), but 已配置 flags
   * and connection-test verdicts must reflect what the main process just
   * recorded — a test writes `verification` through a dedicated store write.
   */
  const [live, setLive] = useState<PublicSettings>(settings);
  const [tests, setTests] = useState<Partial<Record<ProviderSlot, SlotTest>>>({});
  const anyTesting = Object.values(tests).some((s) => s?.testing);
  const resultCopy = connectionResultCopy(t);

  useEffect(() => {
    void listMics()
      .then(setDevices)
      .catch(() => setDevices([]));
  }, []);

  /**
   * One real provider round-trip on an explicit click. A key typed above wins
   * over the stored one — that is the 更换 Key flow's whole question — and the
   * candidate is NOT saved by the test: 保存 still commits the form.
   */
  const runSlotTest = async (slot: ProviderSlot, target: EndpointTarget, candidate: string) => {
    setTests((s) => ({ ...s, [slot]: { testing: true, candidate: candidate !== '' } }));
    try {
      const result = await window.mc.providerTest(
        candidate ? candidateKeyTest(target, candidate) : storedKeyTest(target),
      );
      setTests((s) => ({
        ...s,
        [slot]: { testing: false, result, at: Date.now(), candidate: candidate !== '' },
      }));
    } catch (e) {
      setTests((s) => ({
        ...s,
        [slot]: { testing: false, error: t.settings.testCrashed((e as Error).message) },
      }));
    }
    try {
      // main recorded the verdict into the slot — re-read so 上次测试… is current
      setLive(await window.mc.getSettings());
    } catch {
      /* the verdict is already on screen; a stale snapshot is not worth failing */
    }
  };

  /** the provider's own key page, for the failure path */
  const keyPageFor = (target: EndpointTarget): string | undefined =>
    findPresetByEndpoint(target.baseUrl, target.model, target.capability)?.help.keyUrl ??
    PROVIDER_HELP[target.providerId].keyUrl;

  const verificationSummary = (v: ProviderVerification | undefined): string => {
    if (!v?.lastTestAt) return t.settings.testNever;
    const when = new Date(v.lastTestAt).toLocaleString(t.locale);
    return v.lastTestOk ? t.settings.testLastOk(when, v.latencyMs) : t.settings.testLastFail(when);
  };

  /** a save that would persist at least one NEW plaintext key (a deletion is
   * `''`, which never writes a secret and therefore needs no warning) */
  const savesAKey = (): boolean =>
    [llmKey, visionKey, cloudKey, rtKey].some((s) => {
      const v = s.patchValue();
      return v !== undefined && v !== '';
    });

  /** pre-flight: ask before the plaintext leaves the renderer, so 「返回」
   * really means the key was never persisted */
  const requestSave = () => {
    if (settings.weakCrypto && savesAKey()) {
      setConfirmWeak(true);
      return;
    }
    void save();
  };

  const save = async () => {
    setConfirmWeak(false);
    setSaving(true);
    setSaveError('');
    setSaveMessage('');
    try {
      for (const [slotId, key, target] of [
        ['llm', llmKey, llmTarget()], ['vision', visionKey, visionTarget()],
        ['asr-cloud', cloudKey, cloudTarget()], ['asr-realtime', rtKey, rtTarget()],
      ] as const) {
        if (publicSlot(live, slotId).apiKeySet && !credentialMatches(slotId, target) && key.patchValue() === undefined) {
          setSaveError('切换 API 地址后，请填写对应服务商的 API Key，或先恢复原地址。');
          return;
        }
      }
      const llmApiKey = llmKey.patchValue();
      const visionApiKey = visionKey.patchValue();
      const cloudApiKey = cloudKey.patchValue();
      const rtApiKey = rtKey.patchValue();
      const next = await window.mc.setSettings({
        llm: {
          baseUrl: baseUrl.trim(),
          model: model.trim(),
          answerLang,
          providerId: providerIdForEndpoint(baseUrl.trim(), model.trim(), 'text-llm'),
          ...(llmApiKey !== undefined ? { apiKey: llmApiKey } : {}),
        },
        vision: {
          baseUrl: visionBaseUrl.trim(),
          model: visionModel.trim(),
          proxyUrl: visionProxy.trim(),
          providerId: providerIdForEndpoint(visionBaseUrl.trim(), visionModel.trim(), 'vision'),
          ...(visionApiKey !== undefined ? { apiKey: visionApiKey } : {}),
        },
        asr: {
          autoTranslate,
          language,
          backend: asrBackend,
          // local backends have no cloud provider; leave the stored value alone
          ...(asrBackend === 'cloud-realtime'
            ? {
                providerId: providerIdForEndpoint(
                  rtBaseUrl.trim(),
                  rtModel.trim(),
                  'asr-realtime',
                ),
              }
            : asrBackend === 'cloud'
              ? {
                  providerId: providerIdForEndpoint(
                    cloudBaseUrl.trim(),
                    cloudModel.trim(),
                    'asr-segment',
                  ),
                }
              : {}),
          cloud: {
            baseUrl: cloudBaseUrl.trim(),
            model: cloudModel.trim(),
            ...(cloudApiKey !== undefined ? { apiKey: cloudApiKey } : {}),
          },
          realtime: {
            baseUrl: rtBaseUrl.trim(),
            model: rtModel.trim(),
            ...(rtApiKey !== undefined ? { apiKey: rtApiKey } : {}),
          },
          localRealtime: { model: rtLocalModel },
        },
        ui: {
          hotkeyToggle: hotkey.trim(),
          hotkeyShot: hotkeyShot.trim(),
          fontScale,
          theme,
          lang: 'zh',
          autoLaunch,
        },
        audio: {
          themDeviceId: themDeviceId || undefined,
          micDeviceId: micDeviceId || undefined,
        },
      });
      llmKey.reset();
      visionKey.reset();
      cloudKey.reset();
      rtKey.reset();
      setLive(next);
      setSaveMessage('设置已保存，并已同步到主界面。');
      onSaved(next);
    } catch {
      setSaveError('保存失败，请检查配置后重试。你的输入已保留。');
    } finally {
      setSaving(false);
    }
  };

  const providerSelect = (
    capability: ProviderCapability,
    currentBaseUrl: string,
    currentModel: string,
    onPick: (p: Pick<ProviderPreset, 'id' | 'baseUrl' | 'model' | 'defaultProxyUrl'>) => void,
  ) => <ProviderFields capability={capability} baseUrl={currentBaseUrl} model={currentModel}
    onChange={(url, nextModel, preset) => {
      if (url !== currentBaseUrl) {
        const key = capability === 'text-llm' ? llmKey : capability === 'vision' ? visionKey
          : capability === 'asr-realtime' ? rtKey : cloudKey;
        key.reset();
      }
      onPick(preset ?? { id: '', baseUrl: url, model: nextModel });
    }} />;

  const credentialMatches = (slot: ProviderSlot, target: EndpointTarget) => {
    const original = slot === 'llm' ? live.llm : slot === 'vision' ? live.vision
      : slot === 'asr-cloud' ? live.asr.cloud : live.asr.realtime;
    return (original.baseUrl ?? '').trim().replace(/\/+$/, '').toLowerCase()
      === target.baseUrl.trim().replace(/\/+$/, '').toLowerCase();
  };

  const keyRow = (label: string, slot: KeySlot, slotId: ProviderSlot, target: EndpointTarget) => {
    const pub = publicSlot(live, slotId);
    const apiKeySet = pub.apiKeySet && credentialMatches(slotId, target);
    const hint = pub.apiKeyHint;
    const state = tests[slotId];
    const candidate = sanitizeApiKeyInput(slot.value).value;
    const canTest =
      isTestableTarget(target) && !slot.pendingDelete && (candidate !== '' || apiKeySet);
    const keyUrl = keyPageFor(target);
    return (
      <div className="settings-row">
        <label>{label}</label>
        {apiKeySet && !slot.editing && !slot.pendingDelete ? (
          <div className="key-status">
            <span className="tag tag-ok">{t.settings.keyConfigured}</span>
            {hint && <span className="key-mask">{`••••${hint}`}</span>}
            <button className="btn btn-sm" onClick={() => slot.setEditing(true)}>
              {t.settings.keyReplace}
            </button>
            {slot.confirming ? (
              <>
                <span className="settings-inline-hint">{t.settings.keyDeleteConfirm}</span>
                <button
                  className="btn btn-sm"
                  onClick={() => {
                    slot.setPendingDelete(true);
                    slot.setConfirming(false);
                  }}
                >
                  {t.settings.keyDeleteYes}
                </button>
                <button className="btn btn-sm" onClick={() => slot.setConfirming(false)}>
                  {t.settings.keyDeleteNo}
                </button>
              </>
            ) : (
              <button className="btn btn-sm" onClick={() => slot.setConfirming(true)}>
                {t.settings.keyDelete}
              </button>
            )}
          </div>
        ) : slot.pendingDelete ? (
          <div className="key-status">
            <span className="tag tag-err">{t.settings.keyPendingDelete}</span>
            <button className="btn btn-sm" onClick={slot.reset}>
              {t.settings.keyUndoDelete}
            </button>
          </div>
        ) : (
          <>
            <input
              type="password"
              value={slot.value}
              spellCheck={false}
              autoComplete="off"
              onChange={(e) => slot.setValue(e.target.value)}
              placeholder={apiKeySet ? t.settings.keyNewPlaceholder : 'sk-…'}
            />
            <span className="settings-inline-hint">
              {apiKeySet ? t.settings.keyKeepPlaceholder : t.settings.keyMissing} ·{' '}
              {t.settings.keySanitizedHint}
            </span>
          </>
        )}

        <div className="key-status">
          <button
            className="btn btn-sm"
            disabled={!canTest || anyTesting}
            title={canTest ? undefined : t.settings.testNoKey}
            onClick={() => void runSlotTest(slotId, target, candidate)}
          >
            {state?.testing ? t.settings.testing : t.settings.testConnection}
          </button>
          <span className="settings-inline-hint">{verificationSummary(pub.verification)}</span>
        </div>

        <ConnectionResult
          copy={resultCopy}
          result={state?.result ?? null}
          testing={state?.testing}
          message={
            state?.result
              ? t.uiLang === 'zh'
                ? state.result.messageZh
                : state.result.messageEn
              : undefined
          }
          hint={state?.result ? t.settings.testHints[state.result.code] : undefined}
          at={state?.at}
        >
          {keyUrl && (
            <button className="btn btn-sm" onClick={() => void window.mc.openExternal(keyUrl)}>
              {t.settings.testOpenKeyPage}
            </button>
          )}
        </ConnectionResult>
        {state?.result?.ok && state.candidate && (
          <span className="settings-inline-hint">{t.settings.testCandidateOk}</span>
        )}
        {state?.error && <div className="settings-warn">{state.error}</div>}
      </div>
    );
  };

  /** where each key row points its connection test */
  const llmTarget = (): EndpointTarget => ({
    capability: 'text-llm',
    providerId: providerIdForEndpoint(baseUrl.trim(), model.trim(), 'text-llm'),
    baseUrl,
    model,
    slot: 'llm',
  });
  const visionTarget = (): EndpointTarget => ({
    capability: 'vision',
    providerId: providerIdForEndpoint(visionBaseUrl.trim(), visionModel.trim(), 'vision'),
    baseUrl: visionBaseUrl,
    model: visionModel,
    slot: 'vision',
    ...(visionProxy.trim() ? { proxyUrl: visionProxy.trim() } : {}),
  });
  const cloudTarget = (): EndpointTarget => ({
    capability: 'asr-segment',
    providerId: providerIdForEndpoint(cloudBaseUrl.trim(), cloudModel.trim(), 'asr-segment'),
    baseUrl: cloudBaseUrl,
    model: cloudModel,
    slot: 'asr-cloud',
  });
  const rtTarget = (): EndpointTarget => ({
    capability: 'asr-realtime',
    providerId: providerIdForEndpoint(rtBaseUrl.trim(), rtModel.trim(), 'asr-realtime'),
    baseUrl: rtBaseUrl,
    model: rtModel,
    slot: 'asr-realtime',
  });

  const deviceOptions = (
    <>
      <option value="">{t.settings.deviceDefault}</option>
      {devices.map((d) => (
        <option key={d.deviceId} value={d.deviceId}>
          {d.label || d.deviceId}
        </option>
      ))}
    </>
  );

  const categories = [
    { id: 'asr', title: '实时转录', description: '配置会议声音的识别服务商、模型与语种。' },
    { id: 'llm', title: '提词与翻译', description: '配置提词答案和自动中文翻译使用的大模型。' },
    { id: 'audio', title: '音频设备', description: '设置对方声音与自己的麦克风输入。' },
    { id: 'appearance', title: '窗口与快捷键', description: '调整阅读体验、全局快捷键及启动行为。' },
    { id: 'vision', title: '截图问答', description: '为框选截图配置视觉模型。' },
    { id: 'help', title: '帮助与诊断', description: '查看使用教程、连接诊断或重新配置。' },
  ];
  const selected = categories.find((item) => item.id === category)!;
  return (
    <div className="settings settings-workspace">
      <div className="settings-layout">
        <nav className="settings-nav" aria-label="设置分类">
          {categories.map((item) => <button key={item.id} type="button"
            aria-current={category === item.id ? 'page' : undefined}
            onClick={() => setCategory(item.id)}>{item.title}</button>)}

        </nav>
        <div className="settings-content" ref={contentRef}>
          <header className="settings-category-header"><h2>{selected.title}</h2><p>{selected.description}</p></header>
          <fieldset className="settings-fields" disabled={saving}
            onChangeCapture={() => { setSaveMessage(''); setSaveError(''); }}>
            <section hidden={category !== 'asr'}>
              <div className="settings-toggle-row">
                <div><strong>自动翻译成中文</strong><p>开启后，新转录的原文下方将显示中文译文。</p></div>
                <button type="button" role="switch" aria-checked={autoTranslate} aria-label="自动翻译成中文"
                  className={autoTranslate ? 'btn btn-on' : 'btn'} onClick={() => {
                    setAutoTranslate(value => !value); setSaveMessage('');
                  }}>{autoTranslate ? '已开启' : '已关闭'}</button>
              </div>
      <div className="settings-row">
        <label>识别模式</label>
        <select value={asrBackend} onChange={(e) => setAsrBackend(e.target.value as AsrBackend)}>
          <optgroup label={t.settings.asrLocalGroup}>
            <option value="local-realtime">本地识别服务（离线，实时，需部署后端引擎识别）</option>
            <option value="local">本地 Whisper（离线，非实时，点击即用）</option>
          </optgroup>
          <optgroup label={t.settings.asrCloudGroup}>
            <option value="cloud-realtime">云端实时流式（边说边出字，低延迟，推荐）</option>
            <option value="cloud">云端分段识别（切片上传，延迟高）</option>
          </optgroup>
        </select>
      </div>
      {asrBackend === 'local-realtime' && (
        <div className="settings-row">
          <label>{t.settings.localRtModel}</label>
          <select value={rtLocalModel} onChange={(e) => setRtLocalModel(e.target.value)}>
            {LOCAL_REALTIME_MODELS.map((m) => (
              <option key={m.value} value={m.value}>
                {t.uiLang === 'zh' ? m.nameZh : m.nameEn}
              </option>
            ))}
          </select>
        </div>
      )}
      {asrBackend === 'cloud-realtime' && (
        <>
          <div className="settings-row">
            {providerSelect('asr-realtime', rtBaseUrl, rtModel, (p) => {
              setRtBaseUrl(p.baseUrl);
              setRtModel(p.model);
            })}
          </div>
          {keyRow(t.settings.rtApiKey, rtKey, 'asr-realtime', rtTarget())}
        </>
      )}
      {asrBackend === 'cloud' && (
        <>
          <div className="settings-row">
            {providerSelect('asr-segment', cloudBaseUrl, cloudModel, (p) => {
              setCloudBaseUrl(p.baseUrl);
              setCloudModel(p.model);
            })}
          </div>
          {keyRow(t.settings.cloudApiKey, cloudKey, 'asr-cloud', cloudTarget())}
        </>
      )}
      <div className="settings-row">
        <label>会议识别语言</label>
        <select value={language} onChange={(e) => setLanguage(e.target.value as AsrLanguage)}>
          <option value="auto">{t.settings.asrLangAuto}</option>
          <option value="chinese">{t.settings.asrLangZh}</option>
          <option value="english">{t.settings.asrLangEn}</option>
          <option value="japanese">{t.settings.asrLangJa}</option>
        </select>
      </div>


            </section>
            <section hidden={category !== 'llm'}>

      <div className="settings-row">
        {providerSelect('text-llm', baseUrl, model, (p) => {
          setBaseUrl(p.baseUrl);
          setModel(p.model);
        })}
      </div>
      {keyRow(t.settings.apiKey, llmKey, 'llm', llmTarget())}
      <div className="settings-row">
        <label>{t.settings.answerLangLabel}</label>
        <select value={answerLang} onChange={(e) => setAnswerLang(e.target.value as AnswerLang)}>
          <option value="chinese">{t.settings.answerLangZh}</option>
          <option value="english">{t.settings.answerLangEn}</option>
          <option value="japanese">{t.settings.answerLangJa}</option>
        </select>
      </div>


            </section>
            <section hidden={category !== 'appearance'}>
      <div className="settings-row">
        <label>{t.settings.theme}</label>
        <select value={theme} onChange={(e) => setTheme(e.target.value as ThemeMode)}>
          <option value="dark">{t.settings.themeDark}</option>
          <option value="light">{t.settings.themeLight}</option>
          <option value="system">{t.settings.themeSystem}</option>
        </select>
      </div>
      <div className="settings-row">
        <label>{t.settings.fontScaleLabel}</label>
        <select value={fontScale} onChange={(e) => setFontScale(e.target.value as FontScale)}>
          <option value="small">{t.settings.fontSmall}</option>
          <option value="medium">{t.settings.fontMedium}</option>
          <option value="large">{t.settings.fontLarge}</option>
        </select>
      </div>

      <div className="settings-row">
        <label>{t.settings.hotkeyToggle}</label>
        <input value={hotkey} onChange={(e) => setHotkey(e.target.value)} spellCheck={false} />
      </div>
      <div className="settings-row">
        <label>{t.settings.hotkeyShot}</label>
        <input
          value={hotkeyShot}
          onChange={(e) => setHotkeyShot(e.target.value)}
          spellCheck={false}
        />
      </div>
      <div className="settings-row">
        <label>{t.settings.autoLaunch}</label>
        <select
          value={autoLaunch ? 'on' : 'off'}
          onChange={(e) => setAutoLaunch(e.target.value === 'on')}
        >
          <option value="off">{t.settings.autoLaunchOff}</option>
          <option value="on">{t.settings.autoLaunchOn}</option>
        </select>
        <span className="settings-inline-hint">{t.settings.autoLaunchHint}</span>
      </div>

            </section>
            <section hidden={category !== 'audio'}>
      <div className="settings-section">{t.settings.audioSection}</div>
      <div className="settings-row">
        <label>{t.settings.themDevice}</label>
        <select value={themDeviceId} onChange={(e) => setThemDeviceId(e.target.value)}>
          {deviceOptions}
        </select>
      </div>
      <div className="settings-row">
        <label>{t.settings.micDevice}</label>
        <select value={micDeviceId} onChange={(e) => setMicDeviceId(e.target.value)}>
          {deviceOptions}
        </select>
      </div>
      <div className="settings-hint">{t.settings.otherHint}</div>

            </section>
            <section hidden={category !== 'vision'}>
        <div className="settings-section">{t.settings.visionSection}</div>
        <div className="settings-hint">{t.settings.visionHint}</div>
        <div className="settings-row">
          {providerSelect('vision', visionBaseUrl, visionModel, (p) => {
            setVisionBaseUrl(p.baseUrl);
            setVisionModel(p.model);
            if (p.id) setVisionProxy(p.defaultProxyUrl ?? '');
          })}
        </div>
        {keyRow(t.settings.visionApiKey, visionKey, 'vision', visionTarget())}
        <div className="settings-row">
          <label>{t.settings.visionProxy}</label>
          <input
            value={visionProxy}
            onChange={(e) => setVisionProxy(e.target.value)}
            spellCheck={false}
            placeholder={t.settings.visionProxyPlaceholder}
          />
        </div>

            </section>
            <section hidden={category !== 'help'}>
              <SettingsHelp onConfigure={(next) => setCategory(next)} />
            </section>
          </fieldset>
        </div>
      </div>
      <footer className="settings-footer">
        <div className="settings-feedback">
          {saveError ? <p role="alert" className="settings-save-error">{saveError}</p>
            : <p role="status">{saveMessage || '修改后点击保存设置，切换分类会保留尚未保存的输入。'}</p>}
          <small>{t.settings.testFeeNote}</small>
      {confirmWeak && (
        <div className="settings-warn">
          <div>{t.settings.weakCryptoWarning}</div>
          <div className="settings-actions" style={{ marginTop: 6 }}>
            <button className="btn btn-sm" onClick={() => setConfirmWeak(false)}>
              {t.settings.weakCryptoBack}
            </button>
            <button className="btn btn-sm" onClick={() => void save()}>
              {t.settings.weakCryptoContinue}
            </button>
          </div>
        </div>
      )}

        </div>
        <div className="settings-actions">
          <button className="btn" onClick={onClose} disabled={saving}>关闭</button>
          <button className="btn btn-primary" onClick={requestSave} disabled={saving || anyTesting}>
            {saving ? t.settings.saving : '保存设置'}
          </button>
        </div>
      </footer>
    </div>
  );
}
