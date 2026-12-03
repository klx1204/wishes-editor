import React from 'react';
import { BoxMon, encodeDefaultNickname, speciesName } from '../lib/pokemon';
import { SPECIES, MOVES, ITEMS, ABILITIES, ABILITY_BY_ID, speciesByValue, moveByValue, abilityByValue, itemByValue, TYPE_ZH } from '../lib/data';
import { NATURE_NAMES, validateMon } from '../lib/validation';
import { Button, Card, Field, Modal, NumberInput, Picker, Pill, TypeChip } from './ui';

const STAT_LABELS = ['HP', '攻击', '防御', '特攻', '特防', '速度'];

export function MonEditor({ mon, chinese, onChange, onClose }: { mon: BoxMon; chinese: boolean; onChange: () => void; onClose: () => void }) {
  const [pick, setPick] = React.useState<'species' | 'item' | 'ability' | number | null>(null);
  const sp = speciesByValue(mon.species);
  const issues = validateMon(mon, chinese);
  const evTotal = mon.evs.reduce((a, b) => a + b, 0);
  const setNature = (n: number) => { mon.pid = mon.pid - (mon.pid % 25) + n; mon.recalcStats(); onChange(); };

  return (
    <Modal title={sp ? (chinese && sp.zh ? sp.zh : sp.name) : `物种 #${mon.species}`}
      subtitle={`${mon.isParty ? `队伍 · Lv.${mon.partyLevel}` : '盒子'} · ${mon.nickname || '无昵称'}`}
      onClose={onClose} wide footer={<div className="row-between"><span className="muted">{issues.length ? `${issues.length} 条检查结果` : '未发现问题'}</span><Button variant="primary" onClick={onClose}>完成</Button></div>}>
      <div className="editor-grid">
        <Card>
          <h3>基本信息</h3>
          <Field label="物种">
            <div className="row">
              <span className="readonly grow">{sp ? `${sp.zh && chinese ? sp.zh : sp.name} · #${sp.value}` : '—'}</span>
              <Button size="sm" onClick={() => setPick('species')}>更换</Button>
            </div>
          </Field>
          <div className="type-row">{sp?.types.map((t: string) => <TypeChip key={t} type={t} />)}</div>
          {mon.isParty && (
            <Field label="等级">
              <NumberInput value={mon.partyLevel} min={1} max={100} onChange={(v) => { mon.partyLevel = v; mon.recalcStats(); onChange(); }} />
            </Field>
          )}
          <Field label="性格">
            <select className="input" value={mon.nature} onChange={(e) => setNature(Number(e.target.value))}>
              {NATURE_NAMES.map((n, i) => <option key={i} value={i}>{n}</option>)}
            </select>
          </Field>
          <Field label="昵称" hint="不提供自由输入，只恢复默认名">
            <div className="row">
              <span className="readonly grow">{mon.nickname || '—'}</span>
              <Button size="sm" onClick={() => { mon.nicknameBytes = encodeDefaultNickname(mon.species, chinese); onChange(); }}>恢复默认</Button>
            </div>
          </Field>
          <Field label="持有道具">
            <div className="row">
              <span className="readonly grow">{mon.heldItem ? (itemByValue(mon.heldItem)?.zh || itemByValue(mon.heldItem)?.name || `#${mon.heldItem}`) : '无'}</span>
              <Button size="sm" onClick={() => setPick('item')}>更换</Button>
            </div>
          </Field>
          <Field label="Ability Machine" hint="0 = 使用物种默认特性">
            <div className="row">
              <span className="readonly grow">{mon.customAbility ? (abilityByValue(mon.customAbility)?.zh || `#${mon.customAbility}`) : '默认'}</span>
              <Button size="sm" onClick={() => setPick('ability')}>更换</Button>
            </div>
          </Field>
          <p className="muted small">默认特性：{sp?.abilities.map((a: string) => abilityByValue(ABILITY_BY_ID.get(a)?.value ?? 0)?.zh || a).join(' / ') || '—'}</p>
        </Card>

        <Card>
          <h3>招式</h3>
          {[0, 1, 2, 3].map((i) => {
            const mv = moveByValue(mon.moves[i]);
            return (
              <button key={i} className="move-row" onClick={() => setPick(i)}>
                <span className="slot-no">{i + 1}</span>
                {mv ? <><strong>{mv.zh || mv.name}</strong><span className="muted">{TYPE_ZH[mv.type] ?? mv.type} · {mv.cat === 'PHYSICAL' ? '物理' : mv.cat === 'SPECIAL' ? '特殊' : '变化'} · {mv.power || '—'} 威力</span></> : <span className="muted">空招式</span>}
              </button>
            );
          })}
          <h3 className="mt">个体值 / 努力值</h3>
          <div className="stat-grid">
            <span />
            {STAT_LABELS.map((s) => <span key={s} className="muted small center">{s}</span>)}
            <span className="muted small">IV</span>
            {mon.ivs.map((v, i) => <NumberInput key={i} value={v} min={0} max={31} onChange={(x) => { mon.setIV(i, x); mon.recalcStats(); onChange(); }} />)}
            <span className="muted small">EV</span>
            {mon.evs.map((v, i) => <NumberInput key={i} value={v} min={0} max={252} onChange={(x) => { mon.setEV(i, x); mon.recalcStats(); onChange(); }} />)}
          </div>
          <p className={`hint ${evTotal > 510 ? 'error-text' : ''}`}>努力值总和 {evTotal} / 510</p>
        </Card>
      </div>

      <Card className="checks">
        <h3>合法性检查</h3>
        {issues.length === 0 ? <p className="muted">未发现问题。</p> : (
          <ul className="issue-list">
            {issues.map((x, i) => <li key={i} className={`issue ${x.level}`}><Pill tone={x.level === 'error' ? 'red' : x.level === 'warn' ? 'gold' : 'blue'}>{x.level === 'error' ? '错误' : x.level === 'warn' ? '提示' : '信息'}</Pill>{x.text}</li>)}
          </ul>
        )}
        <p className="hint">检查范围：物种/等级/IV/EV/招式存在性、招式是否在可学列表、昵称和道具。不做遭遇来源链校验。</p>
      </Card>

      {pick === 'species' && <Picker title="选择物种" items={SPECIES} search={(it, q) => it.name.toLowerCase().includes(q) || (it.zh ?? '').includes(q) || it.id.toLowerCase().includes(q)}
        render={(it) => <span>{it.zh ? `${it.zh} · ` : ''}{it.name}<span className="muted mono"> #{it.value}</span></span>}
        onPick={(it) => { mon.species = it.value; mon.recalcStats(); onChange(); }} onClose={() => setPick(null)} />}
      {pick === 'item' && <Picker title="选择道具" items={ITEMS} search={(it, q) => it.name.toLowerCase().includes(q) || (it.zh ?? '').includes(q)}
        render={(it) => <span>{it.zh || it.name}<span className="muted mono"> #{it.value}</span></span>}
        onPick={(it) => { mon.heldItem = it.value; onChange(); }} onClose={() => setPick(null)} />}
      {pick === 'ability' && <Picker title="选择特性" items={[{ value: 0, id: 'ABILITY_NONE', name: '默认', zh: '默认' }, ...ABILITIES]} search={(it, q) => it.name.toLowerCase().includes(q) || (it.zh ?? '').includes(q)}
        render={(it) => <span>{it.zh || it.name}<span className="muted mono"> #{it.value}</span></span>}
        onPick={(it) => { mon.customAbility = it.value; onChange(); }} onClose={() => setPick(null)} />}
      {typeof pick === 'number' && <Picker title="选择招式" items={MOVES} search={(it, q) => it.name.toLowerCase().includes(q) || (it.zh ?? '').includes(q)}
        render={(it) => <span>{it.zh || it.name}<span className="muted"> · {TYPE_ZH[it.type] ?? it.type} · {it.power || '—'}</span></span>}
        onPick={(it) => { mon.setMove(pick, it.value); onChange(); }} onClose={() => setPick(null)} />}
    </Modal>
  );
}
