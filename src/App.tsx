import React from 'react';
import { SaveFile } from './lib/save';
import { BoxMon, isChineseText } from './lib/pokemon';
import { validateMon } from './lib/validation';
import { BOX_COUNT, BOX_SLOTS } from './lib/save';
import { Overview } from './components/Overview';
import { TrainerPanel } from './components/TrainerPanel';
import { PartyPanel } from './components/PartyPanel';
import { BoxPanel } from './components/BoxPanel';
import { BagPanel } from './components/BagPanel';
import { MonEditor } from './components/MonEditor';
import { Button } from './components/ui';

type Tab = 'overview' | 'trainer' | 'party' | 'boxes' | 'bag';
const TABS: { key: Tab; label: string }[] = [
  { key: 'overview', label: '概览' },
  { key: 'trainer', label: '训练家' },
  { key: 'party', label: '队伍' },
  { key: 'boxes', label: '盒子' },
  { key: 'bag', label: '背包' },
];

type ThemeMode = 'system' | 'light' | 'dark';
const THEME_KEY = 'wishes-theme';

function useTheme() {
  const [mode, setMode] = React.useState<ThemeMode>(() => {
    try { const v = localStorage.getItem(THEME_KEY); if (v === 'light' || v === 'dark') return v; } catch {}
    return 'system';
  });
  const [dark, setDark] = React.useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);
  React.useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const fn = (e: MediaQueryListEvent) => setDark(e.matches);
    mq.addEventListener?.('change', fn);
    return () => mq.removeEventListener?.('change', fn);
  }, []);
  const resolved = mode === 'system' ? (dark ? 'dark' : 'light') : mode;
  React.useEffect(() => {
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.colorScheme = resolved;
    try { localStorage.setItem(THEME_KEY, mode); } catch {}
  }, [mode, resolved]);
  return { mode, resolved, setMode };
}

export type EditTarget =
  | { kind: 'party'; index: number }
  | { kind: 'box'; box: number; slot: number };

export default function App() {
  const [save, setSave] = React.useState<SaveFile | null>(null);
  const [fileName, setFileName] = React.useState('');
  const [tab, setTab] = React.useState<Tab>(() => {
    const v = new URLSearchParams(location.search).get('tab') as Tab | null;
    return v && TABS.some((t) => t.key === v) ? v : 'overview';
  });
  const [edit, setEdit] = React.useState<EditTarget | null>(null);
  const [chinese, setChinese] = React.useState(true);
  const [tick, setTick] = React.useState(0);
  const [error, setError] = React.useState('');
  const [dirty, setDirty] = React.useState(false);
  const [drag, setDrag] = React.useState(false);
  const theme = useTheme();
  const inputRef = React.useRef<HTMLInputElement>(null);

  const loadBytes = (bytes: Uint8Array, name: string) => {
    setError('');
    try {
      const s = new SaveFile(bytes);
      let cn = isChineseText(s.playerNameBytes);
      for (let i = 0; i < s.partyCount && !cn; i++) cn = isChineseText(new BoxMon(s.partyMon(i)).nicknameBytes);
      setChinese(cn);
      setSave(s);
      setFileName(name);
      setDirty(false);
      const ed = new URLSearchParams(location.search).get('edit');
      if (ed?.startsWith('party:')) setEdit({ kind: 'party', index: Number(ed.split(':')[1]) || 0 });
      else if (ed?.startsWith('box:')) {
        const [, b, s] = ed.split(':');
        setEdit({ kind: 'box', box: Number(b) || 0, slot: Number(s) || 0 });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const load = async (file: File) => loadBytes(new Uint8Array(await file.arrayBuffer()), file.name);

  React.useEffect(() => {
    const src = new URLSearchParams(location.search).get('save');
    if (!src) return;
    fetch(src).then((r) => r.arrayBuffer()).then((b) => loadBytes(new Uint8Array(b), src.split('/').pop() || 'save.srm')).catch(() => {});
  }, []);

  const download = () => {
    if (!save) return;
    let errors = 0;
    for (let i = 0; i < save.partyCount; i++) errors += validateMon(new BoxMon(save.partyMon(i)), chinese).filter((x) => x.level === 'error').length;
    for (let b = 0; b < BOX_COUNT; b++) for (let s = 0; s < BOX_SLOTS; s++) {
      const m = new BoxMon(save.boxMon(b, s));
      if (!m.isEmpty) errors += validateMon(m, chinese).filter((x) => x.level === 'error').length;
    }
    if (errors > 0) {
      window.alert(`存档里还有 ${errors} 个合法性错误，请先在宝可梦编辑页修正后再导出。`);
      return;
    }
    const bytes = save.export();
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/octet-stream' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = fileName.replace(/\.(srm|sav)$/i, '') + '_edited.srm';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    setDirty(false);
  };

  const touch = () => { setTick((v) => v + 1); setDirty(true); };
  React.useEffect(() => { void tick; }, [tick]);

  const editingMon = React.useMemo(() => {
    if (!save || !edit) return null;
    if (edit.kind === 'party') return new BoxMon(save.partyMon(edit.index));
    return new BoxMon(save.boxMon(edit.box, edit.slot));
  }, [save, edit, tick]);

  return (
    <div className={`app ${drag ? 'dragging' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) load(f); }}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">W</span>
          <div>
            <h1>Wishes of Tomorrow 存档编辑器</h1>
            <p>Mega Dimension · v1.3.2 · 支持中英文存档</p>
          </div>
        </div>
        <div className="top-actions">
          {save && <span className={`lang-badge ${chinese ? 'zh' : 'en'}`}>{chinese ? '中文存档' : '英文存档'}</span>}
          <button className="icon-btn" title="切换主题" onClick={() => {
            const order: ThemeMode[] = theme.resolved === 'dark' ? ['light', 'system', 'dark'] : ['dark', 'system', 'light'];
            theme.setMode(order[(order.indexOf(theme.mode) + 1) % 3]);
          }}>{theme.resolved === 'dark' ? '☀' : '☾'}</button>
          <input ref={inputRef} type="file" accept=".srm,.sav" hidden
            onChange={(e) => { const f = e.target.files?.[0]; if (f) load(f); e.currentTarget.value = ''; }} />
          <Button variant="primary" onClick={() => inputRef.current?.click()}>导入存档</Button>
          {save && <Button onClick={download}>导出{dirty ? ' *' : ''}</Button>}
        </div>
      </header>

      {!save ? (
        <main className="landing">
          <div className="drop-card" onClick={() => inputRef.current?.click()}>
            <div className="drop-icon">🗂</div>
            <h2>拖入 .srm / .sav 存档</h2>
            <p>128 KiB 的 GBA 存档，全部在本地解析，不会上传。</p>
            <p className="muted">中文版和英文版的 Wishes of Tomorrow v1.3.2 都支持。</p>
            {error && <p className="error-text">{error}</p>}
          </div>
        </main>
      ) : (
        <>
          <nav className="tabs">
            {TABS.map((t) => (
              <button key={t.key} className={`tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>{t.label}</button>
            ))}
          </nav>
          <main className="content">
            {tab === 'overview' && <Overview save={save} chinese={chinese} onLanguage={setChinese} />}
            {tab === 'trainer' && <TrainerPanel save={save} onChange={touch} />}
            {tab === 'party' && <PartyPanel save={save} chinese={chinese} onEdit={(index) => setEdit({ kind: 'party', index })} />}
            {tab === 'boxes' && <BoxPanel save={save} chinese={chinese} onEdit={(box, slot) => setEdit({ kind: 'box', box, slot })} />}
            {tab === 'bag' && <BagPanel save={save} onChange={touch} />}
          </main>
        </>
      )}

      {editingMon && save && edit && (
        <MonEditor mon={editingMon} chinese={chinese} onChange={touch} onClose={() => setEdit(null)} />
      )}
      {drag && <div className="drop-overlay">松开导入存档</div>}
    </div>
  );
}
