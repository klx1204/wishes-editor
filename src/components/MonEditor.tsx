import React from 'react';
import { BoxMon, encodeDefaultNickname } from '../lib/pokemon';
import { SPECIES, ITEMS, ABILITIES, ABILITY_BY_ID, MOVE_BY_ID, speciesByValue, moveByValue, abilityByValue, itemByValue, itemDisplayName, speciesLabel, TYPE_ZH, CAT_ZH, legalMoves, AM_BLACKLIST } from '../lib/data';
import { NATURE_INFO, validateMon } from '../lib/validation';
import { Button, Card, Field, Modal, NumberInput, Picker, Pill, TypeChip } from './ui';

const STAT_LABELS = ['HP', '攻击', '防御', '特攻', '特防', '速度'];

export function MonEditor({ mon, chinese, onChange, onClose }: { mon: BoxMon; chinese: boolean; onChange: () => void; onClose: () => void }) {
  const [pick, setPick] = React.useState<'species' | 'item' | 'ability' | number | null>(null);
  const sp = speciesByValue(mon.species);
  const displayName = sp ? speciesLabel(sp, chinese) : `物种 #${mon.species}`;
  const issues = validateMon(mon, chinese);
  const evTotal = mon.evs.reduce((a, b) => a + b, 0);
  const legal = React.useMemo(() => legalMoves(mon.species), [mon.species]);
  const abilityId = sp?.abilities[mon.abilityNum];
  const defaultAbility = abilityId ? abilityByValue(ABILITY_BY_ID.get(abilityId)?.value ?? 0) : undefined;
  const machineAbility = mon.customAbility ? abilityByValue(mon.customAbility) : undefined;
  const currentAbility = machineAbility ?? defaultAbility;
  const setNature = (n: number) => { mon.pid = mon.pid - (mon.pid % 25) + n; mon.recalcStats(); onChange(); };

  return (
    <Modal title={displayName}
      subtitle={`${mon.isParty ? `队伍 · Lv.${mon.partyLevel}` : '盒子'} · ${mon.nickname || '无昵称'}`}
      onClose={onClose} wide footer={<div className="row-between"><span className="muted">{issues.length ? `${issues.length} 条检查结果` : '未发现问题'}</span><Button variant="primary" onClick={onClose}>完成</Button></div>}>
      <div className="editor-grid">
        <Card>
          <h3>基本信息</h3>
          <Field label="物种">
            <div className="row">
              <span className="readonly grow">{sp ? `${displayName} · #${sp.dex}` : '—'}</span>
              <Button size="sm" onClick={() => setPick('species')}>更换</Button>
            </div>
          </Field>
          <div className="type-row">{sp?.types.map((t: string) => <TypeChip key={t} type={t} />)}</div>
          <Field label={mon.isParty ? '等级' : '等级（盒子按经验值）'}>
            <NumberInput value={mon.partyLevel} min={1} max={100} onChange={(v) => { mon.partyLevel = v; mon.recalcStats(); onChange(); }} />
          </Field>
          <Field label="性格">
            <select className="input" value={mon.nature} onChange={(e) => setNature(Number(e.target.value))}>
              {NATURE_INFO.map((n, i) => <option key={i} value={i}>{n.name}{n.up ? `（+${n.up} -${n.down}）` : '（无修正）'}</option>)}
            </select>
          </Field>
          <p className="muted small">性格效果：{NATURE_INFO[mon.nature].up ? `+${NATURE_INFO[mon.nature].up} / -${NATURE_INFO[mon.nature].down}` : '无修正'}</p>
          <Field label="默认特性" hint="物种有 3 个槽位，选其中一个">
            <select className="input" value={mon.abilityNum} onChange={(e) => { mon.abilityNum = Number(e.target.value); onChange(); }}>
              {(sp?.abilities ?? []).map((a: string, i: number) => {
                const ab = abilityByValue(ABILITY_BY_ID.get(a)?.value ?? 0);
                return <option key={i} value={i} disabled={a === 'ABILITY_NONE'}>
                  {i === 2 ? '隐藏：' : i === 1 ? '特性 2：' : '特性 1：'}{ab?.zh || ab?.name || '无'}
                </option>;
              })}
            </select>
          </Field>
          <p className="muted small">当前生效：{currentAbility ? `${currentAbility.zh || currentAbility.name}${machineAbility ? '（Ability Machine）' : ''}` : '无'}</p>
          <Field label="Ability Machine" hint="0 = 使用上面的默认特性">
            <div className="row">
              <span className="readonly grow">{machineAbility ? (machineAbility.zh || machineAbility.name) : '默认'}</span>
              <Button size="sm" onClick={() => setPick('ability')}>更换</Button>
            </div>
          </Field>
          <Field label="昵称" hint="不提供自由输入，只恢复默认名">
            <div className="row">
              <span className="readonly grow">{mon.nickname || '—'}</span>
              <Button size="sm" onClick={() => { mon.nicknameBytes = encodeDefaultNickname(mon.species, chinese); onChange(); }}>恢复默认</Button>
            </div>
          </Field>
          <div className="row wrap">
            <label className="check-row"><input type="checkbox" checked={mon.shiny} onChange={(e) => { mon.shiny = e.target.checked; onChange(); }} /> 异色（闪光）</label>
            <span className="muted small">Pokérus</span>
            <NumberInput value={mon.pokerusStrain} min={0} max={15} onChange={(v) => { mon.setPokerus(v, mon.pokerusDays); onChange(); }} />
            <span className="muted small">毒株</span>
            <NumberInput value={mon.pokerusDays} min={0} max={15} onChange={(v) => { mon.setPokerus(mon.pokerusStrain, v); onChange(); }} />
            <span className="muted small">剩余天数</span>
          </div>
          <p className="hint">Pokérus 0/0 = 未感染；异色开关只翻转闪光标记，不会改变性格/性别/特性。</p>
          <Field label="持有道具">
            <div className="row">
              <span className="readonly grow">{mon.heldItem ? (mon.heldItem ? itemDisplayName(itemByValue(mon.heldItem)!) : '') : '无'}</span>
              <Button size="sm" onClick={() => setPick('item')}>更换</Button>
            </div>
          </Field>
        </Card>

        <Card>
          <h3>招式</h3>
          {[0, 1, 2, 3].map((i) => {
            const id = mon.moves[i];
            const mv = id ? moveByValue(id) : undefined;
            const isLegal = id ? legal.some((x) => x.move.value === id) : true;
            return (
              <button key={i} className="move-row" onClick={() => setPick(i)}>
                <span className="slot-no">{i + 1}</span>
                {mv ? <div className="move-main">
                  <div><strong>{mv.zh || mv.name}</strong>{!isLegal && <span className="pill pill-red">不在可学列表</span>}<span className="muted"> · {TYPE_ZH[mv.type] ?? mv.type} · {CAT_ZH[mv.cat] ?? mv.cat} · {mv.power || '—'} 威力</span></div>
                  <p className="move-desc">{mv.descZh || mv.desc}</p>
                </div> : <span className="muted">{id ? `#${id}` : '空招式'}</span>}
              </button>
            );
          })}
          <h3 className="mt">个体值 / 努力值</h3>
          <div className="row-btns">
            <Button size="sm" onClick={() => { for (let i = 0; i < 6; i++) mon.setIV(i, 31); mon.recalcStats(); onChange(); }}>一键 6V</Button>
            <Button size="sm" onClick={() => { for (let i = 0; i < 6; i++) mon.setEV(i, 0); mon.recalcStats(); onChange(); }}>清空 EV</Button>
          </div>
          <div className="stat-grid">
            <span />
            {STAT_LABELS.map((s) => <span key={s} className="muted small center">{s}</span>)}
            <span className="muted small">IV</span>
            {mon.ivs.map((v, i) => <NumberInput key={i} value={v} min={0} max={31} onChange={(x) => { mon.setIV(i, x); mon.recalcStats(); onChange(); }} />)}
            <span className="muted small">EV</span>
            {mon.evs.map((v, i) => <NumberInput key={i} value={v} min={0} max={252} onChange={(x) => { const other = evTotal - mon.evs[i]; mon.setEV(i, Math.min(x, Math.max(0, 510 - other))); mon.recalcStats(); onChange(); }} />)}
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
        <p className="hint">检查范围：物种/等级/IV/EV/招式存在性与可学列表、昵称和道具。不做遭遇来源链校验。</p>
      </Card>

      {pick === 'species' && <Picker title="选择物种" items={SPECIES} search={(it, q) => it.name.toLowerCase().includes(q) || (it.zh ?? '').includes(q) || it.id.toLowerCase().includes(q)}
        render={(it) => <span>{speciesLabel(it, chinese)}<span className="muted"> · 图鉴 #{it.dex || it.value}</span></span>}
        onPick={(it) => { mon.species = it.value; if (!mon.nickname) mon.nicknameBytes = encodeDefaultNickname(it.value, chinese); mon.recalcStats(); onChange(); }} onClose={() => setPick(null)} />}
      {pick === 'item' && <Picker title="选择道具" items={ITEMS}
        search={(it, q) => itemDisplayName(it).toLowerCase().includes(q) || it.name.toLowerCase().includes(q) ||
          (it.move ? (MOVE_BY_ID.get(it.move)?.zh ?? '') : '').includes(q)}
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
        onPick={(it) => { mon.heldItem = it.value; onChange(); }} onClose={() => setPick(null)} />}
      {pick === 'ability' && <Picker title="选择 Ability Machine 特性（已排除游戏黑名单）" items={[{ value: 0, id: 'ABILITY_NONE', name: '默认', zh: '默认', descZh: '使用物种默认特性' }, ...ABILITIES.filter((a) => !AM_BLACKLIST.has(a.id))]}
        search={(it, q) => it.name.toLowerCase().includes(q) || (it.zh ?? '').includes(q)}
        render={(it) => <div><strong>{it.zh || it.name}</strong><p className="pick-desc">{it.descZh || (it as { desc?: string }).desc || ''}</p></div>}
        onPick={(it) => { mon.customAbility = it.value; onChange(); }} onClose={() => setPick(null)} />}
      {typeof pick === 'number' && <Picker title="选择招式（仅当前物种可学）" items={legal}
        search={(it, q) => it.move.name.toLowerCase().includes(q) || (it.move.zh ?? '').includes(q)}
        render={(it) => <div>
          <div className="pick-title"><strong>{it.move.zh || it.move.name}</strong>
            <span className="muted"> · {TYPE_ZH[it.move.type] ?? it.move.type} · {CAT_ZH[it.move.cat] ?? it.move.cat} · {it.move.power || '—'} 威力</span>
            <span className="pick-tag">{it.source}{it.level ? ` Lv.${it.level}` : ''}</span>
          </div>
          <p className="pick-desc">{it.move.descZh || it.move.desc}</p>
        </div>}
        onPick={(it) => { mon.setMove(pick, it.move.value); onChange(); }} onClose={() => setPick(null)} />}
    </Modal>
  );
}
