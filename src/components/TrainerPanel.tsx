import React from 'react';
import { SaveFile } from '../lib/save';
import { decodeText } from '../lib/data';
import { Card, Field, NumberInput, SectionTitle } from './ui';

export function TrainerPanel({ save, onChange }: { save: SaveFile; onChange: () => void }) {
  return (
    <div className="stack">
      <SectionTitle title="训练家" sub="名字和 ID 只读，避免改坏存档" />
      <div className="grid-2">
        <Card>
          <h3>身份</h3>
          <Field label="名字"><div className="readonly">{decodeText(save.playerNameBytes) || '—'}</div></Field>
          <Field label="训练家 ID"><div className="readonly mono">{save.trainerId.toString().padStart(10, '0')}</div></Field>
          <Field label="性别" hint="切换后剧情文本/立绘可能不匹配">
            <select className="input" value={save.gender} onChange={(e) => { save.gender = Number(e.target.value); onChange(); }}>
              <option value={0}>男</option>
              <option value={1}>女</option>
            </select>
          </Field>
          <Field label="游戏时间"><div className="readonly">{save.playTime.h} 小时 {save.playTime.m} 分 {save.playTime.s} 秒</div></Field>
        </Card>
        <Card>
          <h3>金钱</h3>
          <Field label="金钱" hint="最大 999,999">
            <NumberInput value={save.money} min={0} max={999999} onChange={(v) => { save.money = v; onChange(); }} />
          </Field>
          <Field label="游戏币" hint="最大 9,999">
            <NumberInput value={save.coins} min={0} max={9999} onChange={(v) => { save.coins = v; onChange(); }} />
          </Field>
          <p className="hint">金钱和游戏币在存档里是异或加密的，保存时会自动重新加密。</p>
        </Card>
      </div>
    </div>
  );
}
