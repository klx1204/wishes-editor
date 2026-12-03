# Wishes of Tomorrow 存档编辑器

网页版存档编辑器，部署在 GitHub Pages：

**https://klx1204.github.io/wishes-editor/**

支持《Wishes of Tomorrow: The Mega Dimension v1.3.2》的中文版和英文版存档（128 KiB `.srm` / `.sav`）。所有解析和修改都在浏览器本地完成，不会上传存档。

## 功能

- 导入 / 导出 128 KiB GBA 存档，导出时重算 14 个 sector 的 checksum、counter 和 signature
- 训练家：金钱、游戏币（自动处理异或加密）、性别切换（提示剧情可能不匹配）、名字 / ID / 时间只读
- 队伍：6 只，等级、性格、招式、IV / EV、持有道具、默认特性、Ability Machine
- 性格：下拉选项直接标注能力修正（如「固执（+攻击 -特攻）」）
- 异色 / Pokérus：异色开关只翻转闪光标记，Pokérus 可设置毒株和剩余天数
- 招式：只列出当前物种 + 进化前形态的合法可学招式，标注来源（升级 Lv.X / TM / HM / 定点教学 / 蛋招）和中文效果说明；显示物理/特殊/变化
- IV / EV：一键 6V、一键清空 EV，改动后自动重算六项能力值
- 默认特性：物种的 3 个特性槽都能选，隐藏特性有标注；Ability Machine 可覆盖并显示中文效果
- 背包：按口袋过滤（精灵球页只列球、TM 页只列 TM），数量有上限，重要物品口袋禁止修改；TM 会显示对应招式的属性/威力/类别/说明，Ability Machine 道具显示「AM + 特性中文名」和效果
- 盒子：14 个盒子 × 30 格
- 背包：5 个口袋、186 个槽位，数量自动解密
- 昵称：不提供自由输入，只支持“恢复默认名”（中文版用中文名，英文版用英文名）
- 搜索：物种、招式、道具都支持中英文名和编号搜索；盒子可按名字筛选
- 合法性检查：物种 / 等级 / IV / EV / 招式存在性、招式是否在可学列表（等级 + TM/定点教学）、昵称和道具
- 深色 / 浅色 / 跟随系统
- 手机、平板、桌面响应式布局

## 不做什么

- 只支持 v1.3.2 的存档结构，其他版本可能无法正确解析
- 不做遭遇来源链（met location / level / ball / 事件）级别的合法性
- 不做宝可梦图片
- 不做任务、剧情 Flags / Vars 的编辑
- 不提供中文昵称自由输入（避免字库缺字）

## 本地开发

```bash
bun install
bun run dev
bun run build
```

数据结构在 `src/data/*.json`，由 `scripts/extract_wishes.py` 从 Wishes 源码和中文汉化分支提取：

```bash
python3 scripts/extract_wishes.py
```

脚本默认读取 `~/Downloads/Wishes-Game` 和 `~/Downloads/pokeemerald-expansion`，可以按需改路径。

## 技术栈

React 19 + Vite 6 + TypeScript，纯 CSS + CSS 变量，无 UI 库。存档解析在 `src/lib/save.ts` 和 `src/lib/pokemon.ts`，合法性检查在 `src/lib/validation.ts`。

## 说明

这是非商业的粉丝工具，不包含 ROM 或存档数据。Pokémon 及相关名称是 Nintendo / Creatures / GAME FREAK 的商标。
