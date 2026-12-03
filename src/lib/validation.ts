import { BoxMon, speciesName } from './pokemon';
import { speciesByValue, moveByValue, abilityByValue, itemByValue, MOVE_BY_ID } from './data';

export type IssueLevel = 'error' | 'warn' | 'info';
export interface Issue {
  level: IssueLevel;
  text: string;
}

const NATURES = [
  '勤奋', '怕寂寞', '勇敢', '固执', '顽皮', '大胆', '坦率', '淘气', '乐天', '悠闲',
  '内敛', '慢吞吞', '冷静', '害羞', '马虎', '沉着', '温和', '温顺', '狂妄', '慎重',
  '浮躁', '急躁', '爽朗', '天真', '认真',
];
export const NATURE_NAMES = NATURES;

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

  const known = new Set<number>(sp.lv.map(([, id]) => moveValue(id)));
  for (const id of sp.tm) known.add(moveValue(id));
  mon.moves.forEach((id, i) => {
    if (!id) return;
    const mv = moveByValue(id);
    if (!mv) out.push({ level: 'error', text: `招式 ${i + 1}（${id}）不存在` });
    else if (!known.has(id)) out.push({ level: 'warn', text: `${mv.zh || mv.name} 不在 ${sp.zh || sp.name} 的可学列表` });
  });
  const ability = abilityByValue(mon.customAbility || 0);
  if (mon.customAbility && !ability) out.push({ level: 'warn', text: `Ability Machine 编号 ${mon.customAbility} 不存在` });
  if (mon.heldItem && !itemByValue(mon.heldItem)) out.push({ level: 'warn', text: `道具 ${mon.heldItem} 不存在` });
  if (!mon.nickname.trim()) out.push({ level: 'warn', text: '昵称为空' });
  if (mon.nickname.length > 10) out.push({ level: 'error', text: '昵称超过 10 个字符' });
  if (mon.isEgg) out.push({ level: 'info', text: '这是一枚蛋' });
  if (mon.shiny) out.push({ level: 'info', text: '异色宝可梦' });
  return out;
}

export function moveValue(id: string) {
  return MOVE_BY_ID.get(id)?.value ?? -1;
}
