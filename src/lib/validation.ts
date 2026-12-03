import { BoxMon, speciesName } from './pokemon';
import { speciesByValue, moveByValue, abilityByValue, itemByValue, legalMoves, AM_BLACKLIST } from './data';

export type IssueLevel = 'error' | 'warn' | 'info';
export interface Issue {
  level: IssueLevel;
  text: string;
}

export const NATURE_INFO = [
  { name: '勤奋', up: '', down: '' },
  { name: '怕寂寞', up: '攻击', down: '防御' },
  { name: '勇敢', up: '攻击', down: '速度' },
  { name: '固执', up: '攻击', down: '特攻' },
  { name: '顽皮', up: '攻击', down: '特防' },
  { name: '大胆', up: '防御', down: '攻击' },
  { name: '坦率', up: '', down: '' },
  { name: '悠闲', up: '防御', down: '速度' },
  { name: '淘气', up: '防御', down: '特攻' },
  { name: '乐天', up: '防御', down: '特防' },
  { name: '胆小', up: '速度', down: '攻击' },
  { name: '急躁', up: '速度', down: '防御' },
  { name: '认真', up: '', down: '' },
  { name: '爽朗', up: '速度', down: '特攻' },
  { name: '天真', up: '速度', down: '特防' },
  { name: '内敛', up: '特攻', down: '攻击' },
  { name: '慢吞吞', up: '特攻', down: '防御' },
  { name: '冷静', up: '特攻', down: '速度' },
  { name: '害羞', up: '', down: '' },
  { name: '马虎', up: '特攻', down: '特防' },
  { name: '沉着', up: '特防', down: '攻击' },
  { name: '温和', up: '特防', down: '防御' },
  { name: '狂妄', up: '特防', down: '速度' },
  { name: '慎重', up: '特防', down: '特攻' },
  { name: '浮躁', up: '', down: '' },
];
export const NATURE_NAMES = NATURE_INFO.map((n) => n.name);

export function validateMon(mon: BoxMon, chinese: boolean): Issue[] {
  const out: Issue[] = [];
  const sp = speciesByValue(mon.species);
  if (!sp) {
    out.push({ level: 'error', text: `物种 ${mon.species} 不存在` });
    return out;
  }
  const level = mon.isParty ? mon.partyLevel : 0;
  if (mon.isParty && (level < 1 || level > 100)) out.push({ level: 'error', text: `等级 ${level} 超出 1–100` });
  const ivs = mon.ivs;
  if (ivs.some((v) => v < 0 || v > 31)) out.push({ level: 'error', text: '个体值超出 0–31' });
  const evs = mon.evs;
  const evTotal = evs.reduce((a, b) => a + b, 0);
  if (evs.some((v) => v > 252)) out.push({ level: 'error', text: '单项努力值超过 252' });
  if (evTotal > 510) out.push({ level: 'error', text: `努力值总和 ${evTotal} 超过 510` });

  const known = new Map(legalMoves(sp.value).map((x) => [x.move.value, x]));
  mon.moves.forEach((id, i) => {
    if (!id) return;
    const mv = moveByValue(id);
    if (!mv) out.push({ level: 'error', text: `招式 ${i + 1}（${id}）不存在` });
    else if (!known.has(id)) out.push({ level: 'warn', text: `${mv.zh || mv.name} 不在 ${sp.zh || sp.name} 的可学列表` });
  });
  if (mon.customAbility) {
    const ab = abilityByValue(mon.customAbility);
    const defId = sp.abilities[mon.abilityNum];
    if (!ab) out.push({ level: 'error', text: `Ability Machine 编号 ${mon.customAbility} 不存在` });
    else if (AM_BLACKLIST.has(ab.id)) out.push({ level: 'warn', text: `${ab.zh || ab.name} 在 Ability Machine 黑名单里，游戏内无法生效` });
    else if (defId === ab.id) out.push({ level: 'warn', text: 'Ability Machine 与默认特性相同，游戏内会拒绝使用' });
    else out.push({ level: 'info', text: `Ability Machine 覆盖：${ab.zh || ab.name}（游戏允许任意非黑名单特性）` });
  }
  if (mon.heldItem && !itemByValue(mon.heldItem)) out.push({ level: 'warn', text: `道具 ${mon.heldItem} 不存在` });
  if (!mon.nickname.trim()) out.push({ level: 'warn', text: '昵称为空' });
  if (mon.nickname.length > 10) out.push({ level: 'error', text: '昵称超过 10 个字符' });
  if (mon.isEgg) out.push({ level: 'info', text: '这是一枚蛋' });
  if (mon.shiny) out.push({ level: 'info', text: '异色宝可梦' });
  return out;
}
