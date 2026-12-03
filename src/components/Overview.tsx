import React from 'react';
import { SaveFile, BOX_COUNT, BOX_SLOTS } from '../lib/save';
import { BoxMon } from '../lib/pokemon';
import { decodeText } from '../lib/data';
import { validateMon } from '../lib/validation';
import { Card, Pill, SectionTitle } from './ui';

export function Overview({ save, chinese, onLanguage }: { save: SaveFile; chinese: boolean; onLanguage: (v: boolean) => void }) {
  const party = Array.from({ length: save.partyCount }, (_, i) => new BoxMon(save.partyMon(i)));
  let boxMons = 0;
  let issues = 0;
  for (let b = 0; b < BOX_COUNT; b++) {
    for (let s = 0; s < BOX_SLOTS; s++) {
      const m = new BoxMon(save.boxMon(b, s));
      if (!m.isEmpty) {
        boxMons++;
        issues += validateMon(m, chinese).filter((x) => x.level === 'error').length;
      }
    }
  }
  for (const m of party) issues += validateMon(m, chinese).filter((x) => x.level === 'error').length;
  const t = save.playTime;

  return (
    <div className="stack">
      <SectionTitle title="存档概览" sub="只读摘要，编辑请到对应标签页" />
      <div className="grid-2">
        <Card>
          <h3>训练家</h3>
          <dl className="kv">
            <dt>名字</dt><dd>{decodeText(save.playerNameBytes) || '—'}</dd>
            <dt>ID</dt><dd className="mono">{save.trainerId.toString().padStart(10, '0')}</dd>
            <dt>金钱</dt><dd>₽ {save.money.toLocaleString()}</dd>
            <dt>游戏时间</dt><dd>{t.h} 小时 {t.m} 分 {t.s} 秒</dd>
            <dt>性别</dt><dd>{save.gender === 0 ? '男' : '女'}</dd>
            <dt>存档槽</dt><dd>counter {save.counter}</dd>
          </dl>
        </Card>
        <Card>
          <h3>内容</h3>
          <dl className="kv">
            <dt>队伍</dt><dd>{party.length} / 6</dd>
            <dt>盒子宝可梦</dt><dd>{boxMons} / {BOX_COUNT * BOX_SLOTS}</dd>
            <dt>盒子</dt><dd>{BOX_COUNT} 个</dd>
            <dt>语言</dt><dd>{chinese ? '中文版' : '英文版'}</dd>
            <dt>合法性</dt><dd>{issues ? <Pill tone="red">{issues} 个错误</Pill> : <Pill tone="green">未发现错误</Pill>}</dd>
          </dl>
          <div className="lang-switch">
            <span>文本编码</span>
            <button className={`seg ${chinese ? 'on' : ''}`} onClick={() => onLanguage(true)}>中文</button>
            <button className={`seg ${!chinese ? 'on' : ''}`} onClick={() => onLanguage(false)}>英文</button>
          </div>
          <p className="hint">中文存档的昵称使用双字节汉字编码；英文存档使用单字节字母。导入时会自动识别，识别错了可以手动切换。</p>
        </Card>
      </div>
      <Card>
        <h3>说明</h3>
        <ul className="notes">
          <li>编辑器直接读写 128 KiB 的 GBA 存档，不会上传任何数据。</li>
          <li>导出时会重算 14 个 sector 的 checksum 和 counter，游戏能正常读取。</li>
          <li>只支持 Wishes of Tomorrow v1.3.2 的存档结构；其他版本的存档可能无法正确解析。</li>
          <li>原创剧情、Mega Dimension 新内容仍是英文；这里编辑的是存档数据，不是游戏文本。</li>
        </ul>
      </Card>
    </div>
  );
}
