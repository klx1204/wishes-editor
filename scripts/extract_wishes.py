#!/usr/bin/env python3
"""Extract Wishes of Tomorrow data from source into JSON for the editor."""
import json
import os
import re
import sys

SRC = os.path.expanduser('~/Downloads/Wishes-Game')
ZH = os.path.expanduser('~/Downloads/pokeemerald-expansion')
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src', 'data')


def read(p):
    return open(p, encoding='utf-8', errors='ignore').read()


def parse_constant_table(text, prefix, field_res):
    """Yield (const_name, fields dict) for [CONST] = { ... } blocks."""
    entries = re.split(r'\n\s*\[(' + prefix + r'_\w+)\]\s*=', text)
    for i in range(1, len(entries), 2):
        name = entries[i]
        body = entries[i + 1]
        fields = {}
        for key, pat in field_res.items():
            m = re.search(pat, body, re.S)
            if m:
                fields[key] = m.group(1)
        yield name, fields


def species_names(base):
    out = {}
    for root, _, fs in os.walk(os.path.join(base, 'src/data/pokemon/species_info')):
        for f in fs:
            if not f.endswith('.h'):
                continue
            t = read(os.path.join(root, f))
            for name, fld in parse_constant_table(t, 'SPECIES', {'name': r'\.speciesName\s*=\s*_\("([^"]*)"\)'}):
                if 'name' in fld:
                    out[name] = fld['name']
    return out


def name_table(base, path, prefix, field_res):
    p = os.path.join(base, path)
    out = {}
    for name, fld in parse_constant_table(read(p), prefix, field_res):
        out[name] = fld
    return out


def c_string(body):
    parts = re.findall(r'"((?:[^"\\]|\\.)*)"', body)
    s = ''.join(parts)
    return s.replace('\\n', '\n').replace('\\p', '\n\n').replace('\\l', '\n')


def tm_hm_sets():
    t = read(os.path.join(SRC, 'include/constants/tms_hms.h'))
    def block(name):
        m = re.search(r'#define ' + name + r'\(F\)(.*?)(?=\n\n|\Z)', t, re.S)
        return {'MOVE_' + x for x in re.findall(r'F\((\w+)\)', m.group(1))} if m else set()
    return block('FOREACH_TM'), block('FOREACH_HM')


def parse_egg_moves():
    out = {}
    t = read(os.path.join(SRC, 'src/data/pokemon/egg_moves.h'))
    for m in re.finditer(r'static const u16 (s\w+EggMoveLearnset)\[\]\s*=\s*\{(.*?)\n\};', t, re.S):
        out[m.group(1)] = re.findall(r'(MOVE_\w+)', m.group(2))
    return out


def tm_hm_sets():
    t = read(os.path.join(SRC, 'include/constants/tms_hms.h'))
    def block(name):
        m = re.search(r'#define ' + name + r'\(F\)(.*?)(?=\n\n|\Z)', t, re.S)
        return {'MOVE_' + x for x in re.findall(r'F\((\w+)\)', m.group(1))} if m else set()
    return block('FOREACH_TM'), block('FOREACH_HM')


def parse_level_learnsets():
    out = {}
    for root, _, fs in os.walk(os.path.join(SRC, 'src/data/pokemon/level_up_learnsets')):
        for f in fs:
            if not f.endswith('.h'):
                continue
            t = read(os.path.join(root, f))
            for m in re.finditer(r'static const struct LevelUpMove (s\w+LevelUpLearnset)\[\]\s*=\s*\{(.*?)\n\};', t, re.S):
                moves = []
                for mm in re.finditer(r'LEVEL_UP_MOVE\(\s*(\d+)\s*,\s*(MOVE_\w+)\s*\)', m.group(2)):
                    moves.append([int(mm.group(1)), mm.group(2)])
                out[m.group(1)] = moves
    return out


def parse_teachable():
    out = {}
    t = read(os.path.join(SRC, 'src/data/pokemon/teachable_learnsets.h'))
    for m in re.finditer(r'static const u16 (s\w+TeachableLearnset)\[\]\s*=\s*\{(.*?)\n\};', t, re.S):
        moves = re.findall(r'(MOVE_\w+)', m.group(2))
        out[m.group(1)] = moves
    return out


def parse_defines(path, prefix):
    t = read(os.path.join(SRC, path))
    return {m.group(1): int(m.group(2)) for m in re.finditer(r'#define\s+(' + prefix + r'_\w+)\s+(\d+)', t)}


def parse_enum(path, prefix):
    t = read(os.path.join(SRC, path))
    return {m.group(1): int(m.group(2)) for m in re.finditer(r'\b(' + prefix + r'_\w+)\s*=\s*(\d+)', t)}


def parse_dex_enum():
    t = read(os.path.join(SRC, 'include/constants/pokedex.h'))
    body = t[t.index('enum NationalDexOrder'):]
    out, n = {}, -1
    for line in body.splitlines():
        m = re.match(r'\s*(NATIONAL_DEX_\w+)\s*(?:=\s*(\d+))?', line)
        if m:
            n = int(m.group(2)) if m.group(2) else n + 1
            out[m.group(1)] = n
    return out


def parse_species():
    zh_names = species_names(ZH)
    values = parse_defines('include/constants/species.h', 'SPECIES')
    dex_values = parse_dex_enum()
    eggs = parse_egg_moves()
    tms, hms = tm_hm_sets()
    level = parse_level_learnsets()
    teach = parse_teachable()
    out = []
    for root, _, fs in os.walk(os.path.join(SRC, 'src/data/pokemon/species_info')):
        for f in fs:
            if not f.endswith('.h'):
                continue
            t = read(os.path.join(root, f))
            for name, fld in parse_constant_table(t, 'SPECIES', {
                'name': r'\.speciesName\s*=\s*_\("([^"]*)"\)',
                'hp': r'\.baseHP\s*=\s*(\d+)',
                'atk': r'\.baseAttack\s*=\s*(\d+)',
                'def': r'\.baseDefense\s*=\s*(\d+)',
                'spa': r'\.baseSpAttack\s*=\s*(\d+)',
                'spd': r'\.baseSpDefense\s*=\s*(\d+)',
                'spe': r'\.baseSpeed\s*=\s*(\d+)',
                'types': r'\.types\s*=\s*MON_TYPES\(([^)]*)\)',
                'abilities': r'\.abilities\s*=\s*\{([^}]*)\}',
                'gender': r'\.genderRatio\s*=\s*(PERCENT_FEMALE\([^)]*\)|\d+)',
                'growth': r'\.growthRate\s*=\s*(GROWTH_\w+)',
                'lv': r'\.levelUpLearnset\s*=\s*(s\w+LevelUpLearnset)',
                'tm': r'\.teachableLearnset\s*=\s*(s\w+TeachableLearnset)',
                'evo': r'\.evolutions\s*=\s*EVOLUTION\((.*?)\),',
                'dex': r'\.natDexNum\s*=\s*NATIONAL_DEX_(\w+)',
            }):
                if 'name' not in fld or 'hp' not in fld or name not in values:
                    continue
                types = [x.strip().replace('TYPE_', '') for x in fld.get('types', '').split(',') if x.strip()]
                abilities = [x.strip() for x in fld.get('abilities', '').split(',') if x.strip()][:3]
                while len(abilities) < 3:
                    abilities.append('ABILITY_NONE')
                evos = []
                for em in re.finditer(r'\{(EVO_\w+),\s*([^,]+),\s*(SPECIES_\w+)\}', fld.get('evo', '')):
                    evos.append([em.group(1), em.group(2).strip(), em.group(3)])
                out.append({
                    'id': name,
                    'value': values[name],
                    'dex': dex_values.get('NATIONAL_DEX_' + fld.get('dex', ''), ''),
                    'name': fld['name'],
                    'zh': zh_names.get(name, ''),
                    'types': types,
                    'stats': [int(fld.get('hp', 0)), int(fld.get('atk', 0)), int(fld.get('def', 0)),
                              int(fld.get('spa', 0)), int(fld.get('spd', 0)), int(fld.get('spe', 0))],
                    'abilities': abilities,
                    'gender': fld.get('gender', ''),
                    'growth': fld.get('growth', ''),
                    'lv': level.get(fld.get('lv', ''), []),
                    'tm': [m for m in teach.get(fld.get('tm', ''), []) if m in tms],
                    'hm': [m for m in teach.get(fld.get('tm', ''), []) if m in hms],
                    'tutor': [m for m in teach.get(fld.get('tm', ''), []) if m not in tms and m not in hms and m != 'MOVE_UNAVAILABLE'],
                    'egg': [m for m in eggs.get(fld.get('lv', '').replace('LevelUpLearnset', 'EggMoveLearnset'), []) if m != 'MOVE_UNAVAILABLE'],
                    'evos': evos,
                })
    return out


def parse_moves():
    values = parse_enum('include/constants/moves.h', 'MOVE')
    zh = name_table(ZH, 'src/data/moves_info.h', 'MOVE', {'name': r'\.name\s*=\s*COMPOUND_STRING\("([^"]*)"\)', 'desc': r'\.description\s*=\s*COMPOUND_STRING\((.*?)\),'})
    out = []
    t = read(os.path.join(SRC, 'src/data/moves_info.h'))
    for name, fld in parse_constant_table(t, 'MOVE', {
        'name': r'\.name\s*=\s*COMPOUND_STRING\("([^"]*)"\)',
        'power': r'\.power\s*=\s*(\d+)',
        'acc': r'\.accuracy\s*=\s*(\d+)',
        'pp': r'\.pp\s*=\s*(\d+)',
        'type': r'\.type\s*=\s*(?:B_UPDATED_MOVE_TYPES[^?]*\?\s*)?(TYPE_\w+)',
        'cat': r'\.category\s*=\s*(DAMAGE_CATEGORY_\w+)',
        'desc': r'\.description\s*=\s*COMPOUND_STRING\((.*?)\),',
    }):
        if 'name' not in fld or name not in values:
            continue
        z = zh.get(name, {})
        out.append({'id': name, 'value': values[name], 'name': fld['name'], 'zh': z.get('name', ''),
                    'power': int(fld.get('power', 0)), 'acc': int(fld.get('acc', 0)),
                    'pp': int(fld.get('pp', 0)), 'type': fld.get('type', '').replace('TYPE_', ''),
                    'cat': fld.get('cat', '').replace('DAMAGE_CATEGORY_', ''),
                    'desc': c_string(fld.get('desc', '')),
                    'descZh': c_string(zh.get(name, {}).get('desc', ''))})
    return out


def parse_items():
    values = parse_enum('include/constants/items.h', 'ITEM')
    zh = name_table(ZH, 'src/data/items.h', 'ITEM',
                    {'name': r'\.name\s*=\s*(?:ITEM_NAME|_)\("([^"]*)"\)'})
    out = []
    t = read(os.path.join(SRC, 'src/data/items.h'))
    for name, fld in parse_constant_table(t, 'ITEM', {
        'name': r'\.name\s*=\s*(?:ITEM_NAME|_)\("([^"]*)"\)',
        'pocket': r'\.pocket\s*=\s*(POCKET_\w+)',
        'sec': r'\.secondaryId\s*=\s*(\w+)',
    }):
        if 'name' not in fld:
            continue
        move = fld.get('sec', '') if fld.get('sec', '').startswith('MOVE_') else ''
        ability = fld.get('sec', '') if fld.get('sec', '').startswith('ABILITY_') else ''
        value = values.get(name)
        if (name.startswith('ITEM_TM_') or name.startswith('ITEM_HM_')) and name != 'ITEM_TM_CASE':
            move = 'MOVE_' + name.split('_', 2)[2]
            value = values.get('ITEM_' + fld['name'])  # TM01 / HM01
        if value is None:
            continue
        out.append({'id': name, 'value': value, 'name': fld['name'], 'zh': zh.get(name, {}).get('name', ''),
                    'pocket': fld.get('pocket', ''), 'move': move, 'ability': ability})
    return out


def parse_abilities():
    values = parse_enum('include/constants/abilities.h', 'ABILITY')
    zh = name_table(ZH, 'src/data/abilities.h', 'ABILITY', {'name': r'\.name\s*=\s*_\("([^"]*)"\)', 'desc': r'\.description\s*=\s*COMPOUND_STRING\((.*?)\),'})
    out = []
    t = read(os.path.join(SRC, 'src/data/abilities.h'))
    for name, fld in parse_constant_table(t, 'ABILITY', {'name': r'\.name\s*=\s*_\("([^"]*)"\)', 'desc': r'\.description\s*=\s*COMPOUND_STRING\((.*?)\),'}):
        if 'name' not in fld or name not in values:
            continue
        out.append({'id': name, 'value': values[name], 'name': fld['name'], 'zh': zh.get(name, {}).get('name', ''), 'desc': c_string(fld.get('desc', '')), 'descZh': c_string(zh.get(name, {}).get('desc', ''))})
    return out


def parse_charmap():
    out = {}
    for line in open(os.path.join(ZH, 'charmap.txt'), encoding='utf-8', errors='ignore'):
        m = re.match(r"'(.)'\s*=\s*([0-9A-Fa-f]{4})\s*$", line)
        if m and '\u4e00' <= m.group(1) <= '\u9fff':
            out[m.group(1)] = m.group(2).upper()
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    data = {
        'species': parse_species(),
        'moves': parse_moves(),
        'items': parse_items(),
        'abilities': parse_abilities(),
        'charmap': parse_charmap(),
    }
    for k, v in data.items():
        p = os.path.join(OUT, k + '.json')
        json.dump(v, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        print(k, len(v), os.path.getsize(p))


if __name__ == '__main__':
    main()
