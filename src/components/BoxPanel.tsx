import React from 'react';
import { SaveFile, BOX_COUNT, BOX_SLOTS } from '../lib/save';
import { BoxMon, speciesName } from '../lib/pokemon';
import { speciesByValue } from '../lib/data';
import { validateMon } from '../lib/validation';
import { Button, Card, Pill, SectionTitle } from './ui';

export function BoxPanel({ save, chinese, onEdit }: { save: SaveFile; chinese: boolean; onEdit: (box: number, slot: number) => void }) {
  const [box, setBox] = React.useState(0);
  const [q, setQ] = React.useState('');
  const name = (i: number) => speciesName(new BoxMon(save.boxMon(box, i)).species, chinese);
  const rows = Array.from({ length: BOX_SLOTS }, (_, i) => {
    const m = new BoxMon(save.boxMon(box, i));
    const sp = speciesByValue(m.species);
    const label = m.isEmpty ? '' : (chinese && sp?.zh ? sp.zh : sp?.name ?? `#${m.species}`);
    return { i, m, label };
  });
  const filtered = q.trim() ? rows.filter((r) => !r.m.isEmpty && (r.label.toLowerCase().includes(q.toLowerCase()) || r.m.nickname.includes(q))) : rows;

  return (
    <div className="stack">
      <SectionTitle title="盒子" sub={`${BOX_COUNT} 个盒子 × ${BOX_SLOTS} 格`} right={
        <input className="input search" placeholder="搜索当前盒子" value={q} onChange={(e) => setQ(e.target.value)} />
      } />
      <div className="box-tabs">
        {Array.from({ length: BOX_COUNT }, (_, i) => (
          <button key={i} className={`box-tab ${box === i ? 'active' : ''}`} onClick={() => setBox(i)}>盒子 {i + 1}</button>
        ))}
      </div>
      <Card className="box-card">
        <div className="box-grid">
          {(q.trim() ? filtered : rows).map(({ i, m, label }) => {
            if (m.isEmpty) return <button key={i} className="box-slot empty" onClick={() => onEdit(box, i)}><span>+</span></button>;
            const issues = validateMon(m, chinese);
            const errors = issues.filter((x) => x.level === 'error').length;
            return (
              <button key={i} className="box-slot" onClick={() => onEdit(box, i)}>
                <span className="slot-index">{i + 1}</span>
                <strong>{label}</strong><span className="level">Lv.{m.partyLevel}</span>
                <span className="box-nick">{m.nickname}</span>
                {m.shiny && <Pill tone="gold">★</Pill>}
                {errors > 0 && <Pill tone="red">{errors}</Pill>}
              </button>
            );
          })}
        </div>
        {q.trim() && filtered.length === 0 && <p className="hint">当前盒子里没有匹配的宝可梦。</p>}
      </Card>
    </div>
  );
}
