import React from 'react';
import { SaveFile, PARTY_SIZE } from '../lib/save';
import { BoxMon, speciesName } from '../lib/pokemon';
import { speciesByValue, TYPE_ZH } from '../lib/data';
import { validateMon } from '../lib/validation';
import { Card, Empty, Pill, SectionTitle, TypeChip } from './ui';

export function PartyPanel({ save, chinese, onEdit }: { save: SaveFile; chinese: boolean; onEdit: (i: number) => void }) {
  return (
    <div className="stack">
      <SectionTitle title="队伍" sub="同行最多 6 只" />
      <div className="mon-grid party-grid">
        {Array.from({ length: PARTY_SIZE }, (_, i) => {
          if (i >= save.partyCount) {
            return <Card key={i} className="mon-card empty-card"><Empty>空槽位</Empty></Card>;
          }
          const mon = new BoxMon(save.partyMon(i));
          const sp = speciesByValue(mon.species);
          const issues = validateMon(mon, chinese);
          const errors = issues.filter((x) => x.level === 'error').length;
          const warns = issues.filter((x) => x.level === 'warn').length;
          return (
            <Card key={i} className="mon-card" onClick={() => onEdit(i)}>
              <div className="mon-head">
                <div>
                  <strong>{sp?.zh && chinese ? sp.zh : sp?.name ?? `#${mon.species}`}</strong>
                  <span className="slot-no">#{i + 1}</span>
                </div>
                <span className="level">Lv.{mon.partyLevel}</span>
              </div>
              <div className="type-row">
                {sp?.types.map((t) => <TypeChip key={t} type={t} />)}
                {mon.shiny && <Pill tone="gold">异色</Pill>}
              </div>
              <p className="nick">{mon.nickname || '—'}</p>
              <div className="mon-foot">
                <span>IV {mon.ivs.reduce((a, b) => a + b, 0)}</span>
                <span>EV {mon.evs.reduce((a, b) => a + b, 0)}</span>
                {errors > 0 ? <Pill tone="red">{errors} 错误</Pill> : warns > 0 ? <Pill tone="gold">{warns} 提示</Pill> : <Pill tone="green">正常</Pill>}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
