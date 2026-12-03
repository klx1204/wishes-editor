import React from 'react';
import { SaveFile, POCKETS, O_BAG, u16, w16 } from '../lib/save';
import { ITEMS, itemByValue, POCKET_MAP, itemDisplayName, itemDescription, MOVE_BY_ID, ABILITY_BY_ID, TYPE_ZH, CAT_ZH } from '../lib/data';
import { Card, NumberInput, Button, SectionTitle, Picker, Empty } from './ui';

const POCKET_OFFSET = [0, 30, 60, 76, 140];

export function BagPanel({ save, onChange }: { save: SaveFile; onChange: () => void }) {
  const [tab, setTab] = React.useState(0);
  const [pick, setPick] = React.useState<number | null>(null);
  const [q, setQ] = React.useState('');
  const pocket = POCKETS[tab];
  const base = O_BAG + POCKET_OFFSET[tab] * 4;
  const pocketItems = React.useMemo(() => ITEMS.filter((it) => it.pocket === POCKET_MAP[pocket.key]), [pocket.key]);

  const rows = Array.from({ length: pocket.count }, (_, i) => {
    const id = u16(save.sb1, base + i * 4);
    const qty = save.bagQty(base + i * 4 + 2);
    return { i, id, qty, item: itemByValue(id) };
  });

  return (
    <div className="stack">
      <SectionTitle title="背包" sub="五个口袋，共 186 个槽位" right={
        <input className="input search" placeholder="搜索道具" value={q} onChange={(e) => setQ(e.target.value)} />
      } />
      <div className="box-tabs">
        {POCKETS.map((p, i) => <button key={p.key} className={`box-tab ${tab === i ? 'active' : ''}`} onClick={() => setTab(i)}>{p.label}</button>)}
      </div>
      <Card>
        <div className="bag-list">
          {rows.map(({ i, id, qty, item }) => {
            const label = item ? itemDisplayName(item) : '';
            if (q.trim() && !label.toLowerCase().includes(q.toLowerCase())) return null;
            return (
              <div key={i} className={`bag-row ${id ? '' : 'empty'}`}>
                <button className="bag-item" disabled={pocket.locked} onClick={() => setPick(i)}>
                  {id ? <><strong>{label}</strong><span className="mono muted">#{id}</span></> : <span className="muted">空槽位 · 点击添加</span>}
                </button>
                {id ? (
                  <NumberInput value={qty} min={0} max={pocket.maxQty} disabled={pocket.locked}
                    onChange={(v) => { save.setBagQty(base + i * 4 + 2, v); onChange(); }} />
                ) : <span />}
              </div>
            );
          })}
        </div>
      </Card>
      {pick !== null && (
        <Picker title={`选择${pocket.label}`} items={pocketItems}
          search={(it, query) => {
            const mv = it.move ? MOVE_BY_ID.get(it.move) : undefined;
            const ab = it.ability ? ABILITY_BY_ID.get(it.ability) : undefined;
            return itemDisplayName(it).toLowerCase().includes(query) || it.name.toLowerCase().includes(query) ||
              (mv?.zh ?? '').includes(query) || (ab?.zh ?? '').includes(query);
          }}
          render={(it) => {
            const mv = it.move ? MOVE_BY_ID.get(it.move) : undefined;
            const ab = it.ability ? ABILITY_BY_ID.get(it.ability) : undefined;
            return <div>
              <div className="pick-title"><strong>{itemDisplayName(it)}</strong>
                {mv && <span className="muted"> · {TYPE_ZH[mv.type] ?? mv.type} · {CAT_ZH[mv.cat] ?? mv.cat} · {mv.power || '—'} 威力</span>}
              </div>
              <p className="pick-desc">{mv ? mv.descZh : ab ? ab.descZh : ''}</p>
            </div>;
          }}
          onPick={(it) => { w16(save.sb1, base + pick * 4, it.value); if (save.bagQty(base + pick * 4 + 2) === 0) save.setBagQty(base + pick * 4 + 2, 1); onChange(); }}
          onClose={() => setPick(null)} placeholder="搜索道具名 / 编号" />
      )}
      {pocket.locked && <p className="hint">重要物品口袋不允许在这里添加或修改，避免改坏剧情道具。</p>}
    </div>
  );
}
