import { useId, useState } from 'react';
import { presetsForCapability, type ProviderCapability, type ProviderPreset } from '../../shared/providerCatalog';

const names: Record<string, string> = {
  openai: 'ChatGPT（OpenAI API）', deepseek: 'DeepSeek', mimo: '小米 MiMo', gemini: 'Google Gemini',
  'aliyun-dashscope-cn': '阿里云百炼（中国内地）',
  'aliyun-dashscope-intl': '阿里云百炼（国际）',
};
const normalize = (url: string) => url.trim().replace(/\/+$/, '').toLowerCase();

/** Provider and model are separate choices. Custom URLs and model IDs stay editable. */
export function ProviderFields({ capability, baseUrl, model, onChange }: {
  capability: ProviderCapability;
  baseUrl: string;
  model: string;
  onChange: (baseUrl: string, model: string, preset?: ProviderPreset) => void;
}) {
  const id = useId();
  const [custom, setCustom] = useState(false);
  const presets = presetsForCapability(capability).filter(p => p.baseUrl && p.model
    && (capability !== 'text-llm' || p.providerId !== 'mimo')
    && (capability !== 'vision' || (p.providerId !== 'mimo' && p.providerId !== 'gemini')));
  const matching = presets.find(p => normalize(p.baseUrl) === normalize(baseUrl));
  const provider = custom ? 'custom' : matching?.providerId ?? 'custom';
  const models = presets.filter(p => p.providerId === provider);
  const providers = [...new Set(presets.map(p => p.providerId))];
  const streaming = capability === 'asr-realtime';
  return <div className="provider-fields">
    <div className="settings-row">
      <label htmlFor={`${id}-provider`}>模型服务商</label>
      <select id={`${id}-provider`} value={provider} onChange={e => {
        const next = e.target.value;
        setCustom(next === 'custom');
        if (next !== 'custom') {
          const preset = presets.find(p => p.providerId === next && p.recommended) ?? presets.find(p => p.providerId === next)!;
          onChange(preset.baseUrl, preset.model, preset);
        }
      }}>
        {providers.map(value => <option key={value} value={value}>{names[value] ?? value}</option>)}
        <option value="custom">{streaming ? '其他服务商（DashScope 兼容协议）' : '其他服务商（Claude、Grok 等）'}</option>
      </select>
    </div>
    {provider === 'custom' && !streaming && <p className="settings-inline-hint provider-custom-hint">
      Claude、Grok 等请填写提供 OpenAI 兼容接口的 API 地址与模型 ID。
    </p>}
    <div className="settings-row">
      <label htmlFor={`${id}-model`}>模型名称</label>
      <input id={`${id}-model`} list={`${id}-models`} value={model}
        onChange={e => onChange(baseUrl, e.target.value)} placeholder="选择或填写服务商提供的模型 ID" spellCheck={false} autoComplete="off" />
      <datalist id={`${id}-models`}>{models.map(p => <option key={p.id} value={p.model}>{p.nameZh}</option>)}</datalist>
      <span className="settings-inline-hint">{streaming ? '填写支持实时转录的模型 ID；日语会议请确认模型支持日语。' : '可从候选列表选择，也可填写该服务商的其他兼容模型。'}</span>
    </div>
    <div className="settings-row">
      <label htmlFor={`${id}-url`}>API 地址</label>
      <input id={`${id}-url`} value={baseUrl} onChange={e => onChange(e.target.value, model)} spellCheck={false}
        placeholder={streaming ? 'wss://…/api-ws/v1/inference' : 'https://…/v1'} />
    </div>
  </div>;
}
