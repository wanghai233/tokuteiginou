import { useState } from 'react';

export function SettingsHelp({ onConfigure }: { onConfigure: (category: string) => void }) {
  const [report, setReport] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const generate = async () => {
    setBusy(true); setNotice('');
    try { setReport(await window.mc.getDiagnostics()); }
    catch { setNotice('诊断报告生成失败，请稍后重试。'); }
    finally { setBusy(false); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(report); setNotice('诊断报告已复制。'); }
    catch { setNotice('复制失败，请选中下方报告手动复制。'); }
  };
  return <div className="settings-help">
    <article><h3>第一次使用</h3>
      <ol>
        <li><button className="help-link" onClick={() => onConfigure('asr')}>配置实时转录</button>：选择识别模式、服务商和会议语种，填写 API Key 后测试连接。</li>
        <li><button className="help-link" onClick={() => onConfigure('llm')}>配置提词与翻译</button>：填写回答模型的服务商、模型名称和 API Key；选择希望朗读的答案语言。</li>
        <li>保存设置，回到主界面点击“开始”。播放对方声音，确认左侧出现原文。</li>
        <li>点击转录中的“答”，或开启“持续答”；右侧显示可直接朗读的第一人称答案。导入简历与 JD 可让回答贴合你的资料。</li>
      </ol>
    </article>
    <article><h3>外语会议怎么设置</h3>
      <p>识别语言对应对方说话的语言，答案语言对应你准备朗读的语言，两者可以不同。日语会议可将两者都设为日语。</p>
      <p>需要中文对照时，在“实时转录”打开“自动翻译成中文”并保存。关闭后仍可点击单条原文的“译”手动翻译。翻译使用“提词与翻译”配置的模型。</p>
      <p>“截图问答”单独配置支持图片输入的模型。ChatGPT 选项使用 OpenAI API Key；其他服务商需提供兼容接口。</p>
    </article>
    <article><h3>遇到问题时</h3>
      <details><summary>没有转录文字</summary><p>先确认已经点击“开始”，且电脑正在播放人声。在“音频设备”检查对方声音来源；需要识别自己的发言时，再启用主界面的麦克风。随后检查识别服务连接测试结果。</p><button className="btn btn-sm" onClick={() => onConfigure('audio')}>检查音频设备</button></details>
      <details><summary>转录正常，但没有翻译或答案</summary><p>检查自动翻译开关是否已保存，并测试回答模型连接。核对模型 ID、API 地址、Key 与账户额度；语音识别的 Key 不一定能用于回答模型。</p><button className="btn btn-sm" onClick={() => onConfigure('llm')}>检查回答模型</button></details>
      <details><summary>日语识别不准或答案语言不对</summary><p>将会议识别语言设为日语，确认选中的识别模型支持日语；在“提词与翻译”单独选择答案语言。电脑系统音量过小、多人同时说话也会影响识别。</p></details>
      <details><summary>窗口显示与屏幕共享</summary><p>主界面的隐身开关控制采集保护，快捷键可隐藏或呼出窗口。开始共享前，可用实际会议软件预览确认窗口显示效果；设置窗口跟随隐身开关。</p><button className="btn btn-sm" onClick={() => onConfigure('appearance')}>查看窗口与快捷键</button></details>
    </article>
    <article><h3>本地诊断</h3>
      <p>报告用于检查应用版本、识别后端和配置状态，不包含 API Key、转录文字或简历内容。生成报告不会调用模型服务。</p>
      <div className="settings-help-actions">
        <button className="btn" disabled={busy} onClick={() => void generate()}>{busy ? '正在生成…' : report ? '重新生成报告' : '生成诊断报告'}</button>
        <button className="btn" disabled={!report} onClick={() => void copy()}>复制报告</button>
        <button className="btn" onClick={() => {
          void window.mc.openLogsFolder().then(ok => setNotice(ok ? '' : '无法打开本地数据目录。')).catch(() => setNotice('无法打开本地数据目录。'));
        }}>打开本地数据目录</button>
      </div>
      {notice && <p role="status">{notice}</p>}
      {report && <textarea aria-label="本地诊断报告" className="diagnostics-report" readOnly value={report} spellCheck={false} />}
    </article>
  </div>;
}
