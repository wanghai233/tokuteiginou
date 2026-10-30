import { useEffect, useState } from 'react';
import type { PublicSettings } from '../shared/protocol';
import { I18nProvider } from './i18n';
import { SettingsPanel } from './components/SettingsPanel';

/** Separate renderer entry: never mount capture/session logic in this window. */
export function SettingsApp() {
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const off = window.mc.onSettingsChanged(setSettings);
    void window.mc.getSettings().then(setSettings).catch(() => setError('设置加载失败，请关闭窗口后重试。'));
    return off;
  }, []);
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const theme = settings?.ui.theme ?? 'dark';
      document.documentElement.dataset.theme = (theme === 'system' ? media.matches : theme === 'dark') ? 'dark' : 'light';
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [settings?.ui.theme]);
  return <I18nProvider lang="zh">
    <main className="settings-page">
      <header className="settings-page-header"><h1>设置</h1><p>配置实时转录、中文翻译与第一人称提词。</p></header>
      {error && <p role="alert">{error}</p>}
      {!settings && !error && <p>正在加载设置…</p>}
      {settings && <div className="settings-editor"><SettingsPanel settings={settings}
        onSaved={setSettings} onClose={() => window.close()} /></div>}
    </main>
  </I18nProvider>;
}
