import {
  ComputedHeroStats,
  ElementType,
  EnemyDefinition,
  HeroDefinition,
  OwnedHeroState,
  PlayerSaveData,
  RelicDefinition,
  StageDefinition,
  SynergyDefinition,
} from '../types/game';

const resolveAssetPath = (relativePath: string) =>
  `${import.meta.env.BASE_URL}${relativePath.replace(/^\/+/, '')}`;

export const TITLE_BACKDROP_URL = resolveAssetPath(
  'src/assets/images/octopath_title_backdrop_1795940725154.jpg'
);

export const ELEMENT_META: Record<
  ElementType,
  { label: string; short: string; color: string; bg: string }
> = {
  sword: { label: '剑击', short: '剑', color: '#e2e8f0', bg: '#475569' },
  bow: { label: '弓矢', short: '弓', color: '#86efac', bg: '#166534' },
  fire: { label: '烈焰', short: '火', color: '#fb923c', bg: '#9a3412' },
  ice: { label: '冰霜', short: '冰', color: '#7dd3fc', bg: '#075985' },
  lightning: { label: '雷霆', short: '雷', color: '#fde047', bg: '#854d0e' },
  light: { label: '圣光', short: '光', color: '#fef08a', bg: '#713f12' },
  dark: { label: '暗影', short: '暗', color: '#c4b5fd', bg: '#4c1d95' },
};

export const RARITY_META: Record<
  'R' | 'SR' | 'SSR',
  { label: string; border: string; text: string; glow: string }
> = {
  R: {
    label: '精良 R',
    border: 'rgba(148, 163, 184, 0.45)',
    text: '#cbd5e1',
    glow: 'rgba(148, 163, 184, 0.2)',
  },
  SR: {
    label: '史诗 SR',
    border: 'rgba(192, 132, 252, 0.55)',
    text: '#d8b4fe',
    glow: 'rgba(168, 85, 247, 0.25)',
  },
  SSR: {
    label: '传说 SSR',
    border: 'rgba(229, 185, 92, 0.85)',
    text: '#f5d27a',
    glow: 'rgba(229, 185, 92, 0.35)',
  },
};

export const HEROES: HeroDefinition[] = [
  {
    id: 'warrior',
    name: '阿尔伯特',
    title: '赤披剑士',
    jobName: '剑士',
    rarity: 'SR',
    role: 'vanguard',
    elements: ['sword'],
    attackPattern: 'cleave',
    portraitUrl: resolveAssetPath('src/assets/images/hero_warrior_pixel_1795940725972.jpg'),
    backdropTone: ['#2c1417', '#13161f'],
    accentColor: '#d9534f',
    deployCost: 70,
    baseAtk: 42,
    atkPerLevel: 5.5,
    baseSpeed: 0.95,
    baseRange: 138,
    splashRadius: 62,
    baseBreakPower: 1,
    critChance: 0.14,
    passive2Star: {
      name: '刚剑追击',
      description: '击碎敌人护盾引发「破防」时，立即追加 160% 剑击斩击伤害。',
    },
    ultimate: {
      name: '雷鸣千本斩',
      description: 'BP 增幅期间攻击速度翻倍，3 BP 释放范围三段重斩，快速削减群敌护盾。',
      awakened4StarDesc: '4★ 觉醒：奥义范围扩大 35%，且每次横扫额外削减 +1 护盾。',
    },
    quote: '「我的剑不为荣耀而拔，只为守住身后灯火。」',
  },
  {
    id: 'scholar',
    name: '赛拉斯',
    title: '真理学者',
    jobName: '学者',
    rarity: 'SR',
    role: 'mage',
    elements: ['fire', 'ice'],
    attackPattern: 'aoe_spell',
    portraitUrl: resolveAssetPath('src/assets/images/hero_scholar_pixel_1795940727065.jpg'),
    backdropTone: ['#16213e', '#11131d'],
    accentColor: '#f59e0b',
    deployCost: 95,
    baseAtk: 48,
    atkPerLevel: 6.4,
    baseSpeed: 0.72,
    baseRange: 188,
    splashRadius: 76,
    baseBreakPower: 1,
    critChance: 0.1,
    passive2Star: {
      name: '双系解析',
      description: '火与冰同时命中弱点时，溅射范围扩大 20% 并提升 18% 元素伤害。',
    },
    ultimate: {
      name: '大魔导二重咏唱',
      description: 'BP 增幅期间连续投掷炎爆与冰陨，3 BP 触发双重元素风暴席卷路径。',
      awakened4StarDesc: '4★ 觉醒：大魔法附加 2.5 秒冻伤减速，破防敌人承受额外 30% 伤害。',
    },
    quote: '「知识如同火种，越是黑暗的夜，越当熊熊燃烧。」',
  },
  {
    id: 'hunter',
    name: '哈妮特',
    title: '密林猎手',
    jobName: '猎人',
    rarity: 'SR',
    role: 'marksman',
    elements: ['bow'],
    attackPattern: 'sniper',
    portraitUrl: resolveAssetPath('src/assets/images/hero_hunter_pixel_1795940727592.jpg'),
    backdropTone: ['#142a1e', '#101616'],
    accentColor: '#4ade80',
    deployCost: 80,
    baseAtk: 50,
    atkPerLevel: 6.2,
    baseSpeed: 1.05,
    baseRange: 255,
    splashRadius: 0,
    baseBreakPower: 1,
    critChance: 0.28,
    passive2Star: {
      name: '鹰眼锁喉',
      description: '暴击伤害由 1.5x 提升至 1.95x，优先瞄准高威胁或残盾首领。',
    },
    ultimate: {
      name: '骤雨箭阵',
      description: 'BP 增幅发射多重穿透箭矢，3 BP 倾泻箭雨对大范围敌群造成连击。',
      awakened4StarDesc: '4★ 觉醒：骤雨箭阵必定暴击，并无视敌人一半护盾抗性。',
    },
    quote: '「林间风声已告诉我猎物的脚步，拉满弓吧。」',
  },
  {
    id: 'cleric',
    name: '奥菲莉娅',
    title: '圣火神官',
    jobName: '神官',
    rarity: 'SR',
    role: 'support',
    elements: ['light'],
    attackPattern: 'beam_slow',
    portraitUrl: resolveAssetPath('src/assets/images/hero_cleric_pixel_1795940728424.jpg'),
    backdropTone: ['#2e2513', '#14151e'],
    accentColor: '#fde68a',
    deployCost: 85,
    baseAtk: 34,
    atkPerLevel: 4.5,
    baseSpeed: 0.88,
    baseRange: 200,
    splashRadius: 56,
    baseBreakPower: 1,
    critChance: 0.08,
    passive2Star: {
      name: '圣灯庇护',
      description: '圣光命中敌人附加 30% 缓速 2.2 秒，每波结束回复 1 点城防耐久。',
    },
    ultimate: {
      name: '圣火净世光',
      description: 'BP 增幅召唤净化圣柱，3 BP 释放全图圣光冲击并立即回复 2 点城防耐久。',
      awakened4StarDesc: '4★ 觉醒：奥义净化同时令全场友军在 6 秒内攻击提升 25%。',
    },
    quote: '「愿原初圣火照亮歧途，护佑旅人安然前行。」',
  },
  {
    id: 'thief',
    name: '泰里翁',
    title: '夜影盗贼',
    jobName: '盗贼',
    rarity: 'R',
    role: 'specialist',
    elements: ['dark', 'sword'],
    attackPattern: 'rapid_steal',
    portraitUrl: resolveAssetPath('src/assets/images/hero_thief_pixel_1795953208549.jpg'),
    backdropTone: ['#1e1633', '#0f111a'],
    accentColor: '#a78bfa',
    deployCost: 60,
    baseAtk: 28,
    atkPerLevel: 3.8,
    baseSpeed: 1.65,
    baseRange: 145,
    splashRadius: 0,
    baseBreakPower: 1,
    critChance: 0.24,
    passive2Star: {
      name: '妙手空空',
      description: '每次命中额外窃取 +3 战场军费，暴击时额外削减 1 点护盾。',
    },
    ultimate: {
      name: '盗公子之怒',
      description: 'BP 增幅大幅提升攻速并连刺弱点，3 BP 触发暗影瞬杀并掠夺大量军费。',
      awakened4StarDesc: '4★ 觉醒：暗影瞬杀直接斩杀生命低于 20% 的普通魔物并回复 1 BP。',
    },
    quote: '「守城？顺便拿点魔物身上的战利品不过分吧。」',
  },
  {
    id: 'apothecary',
    name: '亚芬',
    title: '清流药师',
    jobName: '药师',
    rarity: 'R',
    role: 'support',
    elements: ['ice', 'dark'],
    attackPattern: 'poison_ice',
    portraitUrl: resolveAssetPath('src/assets/images/hero_apothecary_pixel_1795953209149.jpg'),
    backdropTone: ['#11282b', '#0f141c'],
    accentColor: '#38bdf8',
    deployCost: 75,
    baseAtk: 31,
    atkPerLevel: 4.1,
    baseSpeed: 0.84,
    baseRange: 175,
    splashRadius: 72,
    baseBreakPower: 1,
    critChance: 0.1,
    passive2Star: {
      name: '调合冰毒',
      description: '投掷的药剂同时造成 35% 冰霜减速与 4 秒持续剧毒伤害。',
    },
    ultimate: {
      name: '秘药·寒霜蚀骨',
      description: 'BP 增幅扩大药雾范围，3 BP 投掷炼金冰毒瓶冻结路径上的敌群。',
      awakened4StarDesc: '4★ 觉醒：剧毒叠加层数翻倍，并延长敌人破防眩晕时间 +1.0 秒。',
    },
    quote: '「良药救人，奇毒御敌——全看掌药之人的心意。」',
  },
  {
    id: 'dancer',
    name: '普里姆萝洁',
    title: '夜幕舞娘',
    jobName: '舞娘',
    rarity: 'SR',
    role: 'support',
    elements: ['dark', 'light'],
    attackPattern: 'aura_dance',
    portraitUrl: resolveAssetPath('src/assets/images/hero_dancer_pixel_1795953209680.jpg'),
    backdropTone: ['#301528', '#12121b'],
    accentColor: '#f472b6',
    deployCost: 80,
    baseAtk: 30,
    atkPerLevel: 4.0,
    baseSpeed: 0.96,
    baseRange: 185,
    splashRadius: 50,
    baseBreakPower: 1,
    critChance: 0.15,
    passive2Star: {
      name: '孔雀之舞',
      description: '自身光环内的友方旅人攻击力 +22%、攻击速度 +16%。',
    },
    ultimate: {
      name: '月下绯红之舞',
      description: 'BP 增幅强化全体鼓舞光环，3 BP 令光环友军攻速爆发并附加暗光冲击。',
      awakened4StarDesc: '4★ 觉醒：光环增幅效果提升至攻击 +35%、暴击率 +15%。',
    },
    quote: '「纵使身处漫漫长夜，我的舞步也不会停歇。」',
  },
  {
    id: 'merchant',
    name: '特蕾莎',
    title: '海风商人',
    jobName: '商人',
    rarity: 'R',
    role: 'specialist',
    elements: ['lightning', 'bow'],
    attackPattern: 'chain',
    portraitUrl: resolveAssetPath('src/assets/images/hero_merchant_pixel_1795953211962.jpg'),
    backdropTone: ['#2d2412', '#12161e'],
    accentColor: '#facc15',
    deployCost: 65,
    baseAtk: 33,
    atkPerLevel: 4.4,
    baseSpeed: 0.92,
    baseRange: 185,
    splashRadius: 0,
    baseBreakPower: 1,
    critChance: 0.12,
    passive2Star: {
      name: '商道通宝',
      description: '在场时每波结束额外产出 +35 战场军费，攻击可触发 3 目标连锁雷击。',
    },
    ultimate: {
      name: '雇佣兵突击',
      description: 'BP 增幅释放多段雷霆连锁，3 BP 召唤黄金商队全屏弹幕并回复 +1 BP。',
      awakened4StarDesc: '4★ 觉醒：连锁雷击增至 5 目标，且每波开始自动回复 +1 BP。',
    },
    quote: '「等价交换是商人的准则，但守卫家园是无价的宝藏！」',
  },
  {
    id: 'starseer',
    name: '莱拉',
    title: '星咏圣女',
    jobName: '星咏人',
    rarity: 'SSR',
    role: 'mage',
    elements: ['fire', 'ice', 'lightning', 'light'],
    attackPattern: 'meteor',
    portraitUrl: resolveAssetPath('src/assets/images/hero_starseer_pixel_1795953212799.jpg'),
    backdropTone: ['#171c3c', '#0b0e1a'],
    accentColor: '#e5b95c',
    deployCost: 115,
    baseAtk: 62,
    atkPerLevel: 8.0,
    baseSpeed: 0.78,
    baseRange: 235,
    splashRadius: 88,
    baseBreakPower: 2,
    critChance: 0.18,
    passive2Star: {
      name: '星辰共鸣',
      description: '每次陨星同时判定火/冰/雷/光四系弱点，单次命中至多削减 2 点护盾。',
    },
    ultimate: {
      name: '流星群·星辉裁决',
      description: 'BP 增幅召唤连绵星陨，3 BP 降下毁灭星雨覆盖路径并瞬间粉碎大批护盾。',
      awakened4StarDesc: '4★ 觉醒：星陨命中破防敌人时造成 2.6x 伤害并触发连锁星爆。',
    },
    quote: '「群星早已映照出终局，仰望苍穹的时刻到了。」',
  },
  {
    id: 'runelord',
    name: '巴洛克',
    title: '苍炎魔剑',
    jobName: '魔剑士',
    rarity: 'SSR',
    role: 'vanguard',
    elements: ['sword', 'fire', 'lightning'],
    attackPattern: 'cleave',
    portraitUrl: resolveAssetPath('src/assets/images/hero_runelord_pixel_1795953211997.jpg'),
    backdropTone: ['#2d1620', '#0e111a'],
    accentColor: '#f97316',
    deployCost: 110,
    baseAtk: 64,
    atkPerLevel: 8.2,
    baseSpeed: 1.08,
    baseRange: 162,
    splashRadius: 74,
    baseBreakPower: 2,
    critChance: 0.22,
    passive2Star: {
      name: '符文追斩',
      description: '剑击附带烈焰与雷霆双重符文，击碎弱点护盾效率翻倍。',
    },
    ultimate: {
      name: '六芒符文扩散斩',
      description: 'BP 增幅引燃全剑符文，3 BP 斩出横贯战场的苍炎雷光波。',
      awakened4StarDesc: '4★ 觉醒：符文斩击附带 40% 破甲，持续 5 秒提升友军对其伤害。',
    },
    quote: '「以剑为笔，以魔力为墨，在战场刻下不灭符文。」',
  },
];

export const HERO_MAP: Record<string, HeroDefinition> = Object.fromEntries(
  HEROES.map((h) => [h.id, h])
);

export const RELICS: RelicDefinition[] = [
  {
    id: 'iron_broadsword',
    name: '旅人的铁剑',
    slot: 'weapon',
    rarity: 'R',
    atkPct: 0.14,
    spdPct: 0.04,
    rangeBonus: 0,
    breakBonus: 0,
    critBonus: 0.04,
    specialTag: 'none',
    description: '经由边陲铁匠千锤百炼的佩剑，稳步提升攻击与暴击。',
    craftGold: 180,
    craftEssence: 40,
    pixelIcon: 'sword',
    imageUrl: resolveAssetPath('src/assets/images/relic_iron_broadsword_1795953409447.jpg'),
  },
  {
    id: 'arcane_grimoire',
    name: '星辰残页法典',
    slot: 'weapon',
    rarity: 'SR',
    atkPct: 0.22,
    spdPct: 0.06,
    rangeBonus: 18,
    breakBonus: 0,
    critBonus: 0.05,
    specialTag: 'break_dmg',
    description: '记载古魔导公式的手抄本，对处于「破防」状态的敌人伤害额外 +25%。',
    craftGold: 360,
    craftEssence: 90,
    pixelIcon: 'tome',
    imageUrl: resolveAssetPath('src/assets/images/relic_arcane_grimoire_1795953410270.jpg'),
  },
  {
    id: 'wind_longbow',
    name: '翠林疾风长弓',
    slot: 'weapon',
    rarity: 'SR',
    atkPct: 0.16,
    spdPct: 0.16,
    rangeBonus: 32,
    breakBonus: 0,
    critBonus: 0.12,
    specialTag: 'none',
    description: '以百年松木制成的猎弓，显著延伸射程与攻击频率。',
    craftGold: 380,
    craftEssence: 95,
    pixelIcon: 'bow',
    imageUrl: resolveAssetPath('src/assets/images/relic_wind_longbow_1795953411384.jpg'),
  },
  {
    id: 'breaker_halberd',
    name: '碎盾战刃',
    slot: 'weapon',
    rarity: 'SSR',
    atkPct: 0.28,
    spdPct: 0.08,
    rangeBonus: 12,
    breakBonus: 1,
    critBonus: 0.08,
    specialTag: 'boss_slayer',
    description: '古代破阵名兵，命中弱点时额外削减 +1 护盾，并对首领伤害 +22%。',
    craftGold: 720,
    craftEssence: 200,
    pixelIcon: 'sword',
    imageUrl: resolveAssetPath('src/assets/images/relic_breaker_halberd_1795953411995.jpg'),
  },
  {
    id: 'frost_scepter',
    name: '霜语权杖',
    slot: 'weapon',
    rarity: 'SR',
    atkPct: 0.18,
    spdPct: 0.05,
    rangeBonus: 15,
    breakBonus: 0,
    critBonus: 0.04,
    specialTag: 'chill',
    description: '镶嵌寒冰晶核的魔杖，所有普通攻击皆附加 25% 冰霜减速。',
    craftGold: 420,
    craftEssence: 110,
    pixelIcon: 'staff',
    imageUrl: resolveAssetPath('src/assets/images/relic_frost_scepter_1795953413791.jpg'),
  },
  {
    id: 'shadow_stiletto',
    name: '夜枭短匕',
    slot: 'weapon',
    rarity: 'SR',
    atkPct: 0.15,
    spdPct: 0.22,
    rangeBonus: 0,
    breakBonus: 0,
    critBonus: 0.14,
    specialTag: 'gold_hit',
    description: '漆黑无声的刺客短刃，每次攻击有几率额外获得 +2 战场军费。',
    craftGold: 390,
    craftEssence: 100,
    pixelIcon: 'dagger',
    imageUrl: resolveAssetPath('src/assets/images/relic_shadow_stiletto_1795953414369.jpg'),
  },
  {
    id: 'traveler_lantern',
    name: '守望者提灯',
    slot: 'charm',
    rarity: 'R',
    atkPct: 0.08,
    spdPct: 0.08,
    rangeBonus: 16,
    breakBonus: 0,
    critBonus: 0.04,
    specialTag: 'none',
    description: '温暖明亮的黄铜旅灯，驱散迷雾并小幅增加射程与攻速。',
    craftGold: 160,
    craftEssence: 35,
    pixelIcon: 'lantern',
  },
  {
    id: 'gale_feather',
    name: '疾风之羽',
    slot: 'charm',
    rarity: 'SR',
    atkPct: 0.06,
    spdPct: 0.24,
    rangeBonus: 10,
    breakBonus: 0,
    critBonus: 0.08,
    specialTag: 'none',
    description: '风之精灵遗落的轻羽，令持有者出手迅捷如风。',
    craftGold: 350,
    craftEssence: 85,
    pixelIcon: 'feather',
  },
  {
    id: 'shatter_amulet',
    name: '破防护符',
    slot: 'charm',
    rarity: 'SSR',
    atkPct: 0.14,
    spdPct: 0.08,
    rangeBonus: 0,
    breakBonus: 1,
    critBonus: 0.06,
    specialTag: 'break_dmg',
    description: '刻有八方破阵纹的护符：弱点破盾 +1，且破防伤害额外 +25%。',
    craftGold: 680,
    craftEssence: 185,
    pixelIcon: 'amulet',
  },
  {
    id: 'starlight_crest',
    name: '星辉纹章',
    slot: 'charm',
    rarity: 'SSR',
    atkPct: 0.2,
    spdPct: 0.12,
    rangeBonus: 20,
    breakBonus: 0,
    critBonus: 0.12,
    specialTag: 'bp_kill',
    description: '传说星咏圣殿遗物：击杀敌人时为队伍充能额外 +18% BP 进度。',
    craftGold: 760,
    craftEssence: 220,
    pixelIcon: 'crest',
  },
];

export const RELIC_MAP: Record<string, RelicDefinition> = Object.fromEntries(
  RELICS.map((r) => [r.id, r])
);

export const SYNERGIES: SynergyDefinition[] = [
  {
    id: 'elemental_resonance',
    name: '元素共鸣',
    requirementText: '编队含 2 位以上法师/星咏角色',
    effectText: '全队元素技能与奥义伤害 +16%',
    checkActive: (ids) =>
      ids.filter((id) => HERO_MAP[id]?.role === 'mage').length >= 2 ||
      ids.filter((id) =>
        HERO_MAP[id]?.elements.some((e) => e === 'fire' || e === 'ice' || e === 'lightning')
      ).length >= 3,
  },
  {
    id: 'iron_vanguard',
    name: '誓约盾阵',
    requirementText: '编队同时含 剑士/魔剑 与 神官/药师',
    effectText: '敌人破防眩晕时间 +0.8 秒，城防上限 +3',
    checkActive: (ids) =>
      ids.some((id) => HERO_MAP[id]?.role === 'vanguard') &&
      ids.some((id) => HERO_MAP[id]?.role === 'support'),
  },
  {
    id: 'guild_caravan',
    name: '旅团商路',
    requirementText: '编队同时含 盗贼 与 商人（或 2 位专家）',
    effectText: '开局战场军费 +45，每波结算军费 +15%',
    checkActive: (ids) =>
      ids.filter((id) => HERO_MAP[id]?.role === 'specialist').length >= 2,
  },
  {
    id: 'shadow_hunt',
    name: '林影奇袭',
    requirementText: '编队同时含 猎人 与 盗贼/舞娘',
    effectText: '全队暴击率 +10%，攻击速度 +8%',
    checkActive: (ids) =>
      ids.includes('hunter') && (ids.includes('thief') || ids.includes('dancer')),
  },
  {
    id: 'starlight_covenant',
    name: '星辉八方',
    requirementText: '编队覆盖至少 5 种不同弱点属性',
    effectText: 'BP 自动充能速度 +25%，全队攻击 +10%',
    checkActive: (ids) => {
      const set = new Set<ElementType>();
      ids.forEach((id) => HERO_MAP[id]?.elements.forEach((e) => set.add(e)));
      return set.size >= 5;
    },
  },
];

export const ENEMIES: Record<string, EnemyDefinition> = {
  goblin: {
    id: 'goblin',
    name: '林地哥布林',
    spriteId: 'goblin',
    maxHp: 115,
    speed: 48,
    shieldCount: 2,
    weaknesses: ['sword', 'fire'],
    goldDrop: 14,
    castleDamage: 1,
  },
  wolf: {
    id: 'wolf',
    name: '苍原疾风狼',
    spriteId: 'wolf',
    maxHp: 90,
    speed: 74,
    shieldCount: 2,
    weaknesses: ['bow', 'ice'],
    goldDrop: 16,
    castleDamage: 1,
  },
  orc_guard: {
    id: 'orc_guard',
    name: '铁盾兽人卫兵',
    spriteId: 'knight',
    maxHp: 280,
    speed: 35,
    shieldCount: 4,
    weaknesses: ['fire', 'lightning', 'light'],
    goldDrop: 26,
    castleDamage: 2,
  },
  frost_mage: {
    id: 'frost_mage',
    name: '霜影术士',
    spriteId: 'frost_mage',
    maxHp: 210,
    speed: 46,
    shieldCount: 3,
    weaknesses: ['fire', 'bow', 'dark'],
    goldDrop: 22,
    castleDamage: 1,
  },
  ice_golem: {
    id: 'ice_golem',
    name: '寒晶魔像',
    spriteId: 'golem',
    maxHp: 560,
    speed: 28,
    shieldCount: 6,
    weaknesses: ['fire', 'lightning', 'sword'],
    goldDrop: 40,
    castleDamage: 3,
    scale: 1.25,
  },
  sand_wyrm: {
    id: 'sand_wyrm',
    name: '赤沙巨蜥',
    spriteId: 'wyrm',
    maxHp: 390,
    speed: 55,
    shieldCount: 4,
    weaknesses: ['ice', 'bow', 'sword'],
    goldDrop: 30,
    castleDamage: 2,
  },
  shadow_assassin: {
    id: 'shadow_assassin',
    name: '影刃斥候',
    spriteId: 'shadow_assassin',
    maxHp: 260,
    speed: 78,
    shieldCount: 3,
    weaknesses: ['light', 'bow', 'lightning'],
    goldDrop: 28,
    castleDamage: 2,
  },
  boss_forest_king: {
    id: 'boss_forest_king',
    name: '古林巨魔酋长',
    spriteId: 'boss_overlord',
    maxHp: 1350,
    speed: 30,
    shieldCount: 8,
    weaknesses: ['sword', 'fire', 'bow'],
    goldDrop: 110,
    castleDamage: 6,
    isBoss: true,
    scale: 1.55,
  },
  boss_frost_duke: {
    id: 'boss_frost_duke',
    name: '永冬冰霜公爵',
    spriteId: 'boss_overlord',
    maxHp: 2250,
    speed: 32,
    shieldCount: 10,
    weaknesses: ['fire', 'light', 'sword'],
    goldDrop: 140,
    castleDamage: 7,
    isBoss: true,
    scale: 1.6,
  },
  boss_sun_warden: {
    id: 'boss_sun_warden',
    name: '烈阳巨像守卫',
    spriteId: 'golem',
    maxHp: 3200,
    speed: 27,
    shieldCount: 12,
    weaknesses: ['ice', 'lightning', 'dark'],
    goldDrop: 180,
    castleDamage: 8,
    isBoss: true,
    scale: 1.7,
  },
  boss_obsidian_lord: {
    id: 'boss_obsidian_lord',
    name: '黑曜暗影魔君',
    spriteId: 'boss_overlord',
    maxHp: 4600,
    speed: 31,
    shieldCount: 15,
    weaknesses: ['light', 'sword', 'ice', 'lightning'],
    goldDrop: 240,
    castleDamage: 10,
    isBoss: true,
    scale: 1.8,
  },
};

export const STAGES: StageDefinition[] = [
  {
    id: 'stage_1',
    chapterNumber: 1,
    name: '第一章 · 翠林古道',
    subtitle: 'Woodlands Trail',
    biome: 'woodlands',
    recommendedLevel: 1,
    startingGold: 185,
    castleMaxHp: 20,
    path: [
      { x: 0, y: 2 },
      { x: 4, y: 2 },
      { x: 4, y: 7 },
      { x: 10, y: 7 },
      { x: 10, y: 3 },
      { x: 15, y: 3 },
    ],
    buildPads: [
      { x: 2, y: 1 },
      { x: 2, y: 3 },
      { x: 5, y: 3 },
      { x: 3, y: 5 },
      { x: 5, y: 6 },
      { x: 7, y: 6 },
      { x: 7, y: 8 },
      { x: 9, y: 5 },
      { x: 11, y: 5 },
      { x: 12, y: 2 },
      { x: 12, y: 4 },
    ],
    torches: [
      { x: 1, y: 1 },
      { x: 5, y: 2 },
      { x: 6, y: 8 },
      { x: 11, y: 2 },
      { x: 14, y: 4 },
    ],
    decorations: [
      { x: 0, y: 0, kind: 'tree' },
      { x: 1, y: 0, kind: 'tree' },
      { x: 6, y: 1, kind: 'tree' },
      { x: 7, y: 1, kind: 'tree' },
      { x: 8, y: 2, kind: 'rock' },
      { x: 1, y: 6, kind: 'tree' },
      { x: 2, y: 8, kind: 'tree' },
      { x: 13, y: 7, kind: 'tree' },
      { x: 14, y: 8, kind: 'ruin' },
      { x: 8, y: 4, kind: 'water' },
    ],
    featuredWeaknesses: ['sword', 'fire', 'bow', 'ice'],
    waves: [
      {
        waveNumber: 1,
        label: '先锋斥候',
        clearGoldBonus: 40,
        groups: [{ enemyId: 'goblin', count: 6, interval: 1.3, delay: 0.5 }],
      },
      {
        waveNumber: 2,
        label: '密林狼群',
        clearGoldBonus: 45,
        groups: [
          { enemyId: 'goblin', count: 5, interval: 1.2, delay: 0.4 },
          { enemyId: 'wolf', count: 5, interval: 1.0, delay: 4.0 },
        ],
      },
      {
        waveNumber: 3,
        label: '铁盾突进',
        clearGoldBonus: 55,
        groups: [
          { enemyId: 'orc_guard', count: 3, interval: 2.2, delay: 0.6 },
          { enemyId: 'goblin', count: 7, interval: 0.9, delay: 2.5 },
        ],
      },
      {
        waveNumber: 4,
        label: '寒雾袭来',
        clearGoldBonus: 65,
        groups: [
          { enemyId: 'wolf', count: 7, interval: 0.85, delay: 0.5 },
          { enemyId: 'frost_mage', count: 4, interval: 1.6, delay: 3.0 },
          { enemyId: 'orc_guard', count: 3, interval: 2.0, delay: 5.5 },
        ],
      },
      {
        waveNumber: 5,
        label: '古林酋长降临',
        clearGoldBonus: 100,
        groups: [
          { enemyId: 'orc_guard', count: 3, interval: 1.8, delay: 0.5 },
          { enemyId: 'boss_forest_king', count: 1, interval: 1.0, delay: 3.5 },
          { enemyId: 'wolf', count: 6, interval: 0.9, delay: 5.5 },
        ],
      },
    ],
    rewards: {
      firstClearGems: 350,
      gold: 260,
      essence: 85,
      repeatGems: 80,
      dropRelicId: 'traveler_lantern',
    },
    description: '黄昏薄雾笼罩的古林栈道。利用剑士与学者打破哥布林与巨魔的护盾，开启守望之旅。',
  },
  {
    id: 'stage_2',
    chapterNumber: 2,
    name: '第二章 · 霜雪峡谷',
    subtitle: 'Frostlands Pass',
    biome: 'frostlands',
    recommendedLevel: 5,
    startingGold: 210,
    castleMaxHp: 20,
    path: [
      { x: 0, y: 7 },
      { x: 3, y: 7 },
      { x: 3, y: 2 },
      { x: 8, y: 2 },
      { x: 8, y: 7 },
      { x: 12, y: 7 },
      { x: 12, y: 4 },
      { x: 15, y: 4 },
    ],
    buildPads: [
      { x: 2, y: 5 },
      { x: 4, y: 5 },
      { x: 4, y: 3 },
      { x: 6, y: 3 },
      { x: 6, y: 1 },
      { x: 7, y: 5 },
      { x: 9, y: 5 },
      { x: 10, y: 6 },
      { x: 10, y: 8 },
      { x: 11, y: 3 },
      { x: 13, y: 5 },
    ],
    torches: [
      { x: 2, y: 8 },
      { x: 5, y: 1 },
      { x: 9, y: 2 },
      { x: 11, y: 8 },
      { x: 14, y: 3 },
    ],
    decorations: [
      { x: 0, y: 1, kind: 'tree' },
      { x: 1, y: 2, kind: 'rock' },
      { x: 5, y: 7, kind: 'water' },
      { x: 6, y: 7, kind: 'water' },
      { x: 13, y: 1, kind: 'tree' },
      { x: 14, y: 2, kind: 'ruin' },
      { x: 14, y: 8, kind: 'rock' },
    ],
    featuredWeaknesses: ['fire', 'lightning', 'light', 'bow'],
    waves: [
      {
        waveNumber: 1,
        label: '霜狼前哨',
        clearGoldBonus: 50,
        groups: [
          { enemyId: 'wolf', count: 7, interval: 0.95, delay: 0.5 },
          { enemyId: 'frost_mage', count: 3, interval: 1.5, delay: 3.5 },
        ],
      },
      {
        waveNumber: 2,
        label: '冰霜行军',
        clearGoldBonus: 60,
        groups: [
          { enemyId: 'orc_guard', count: 4, interval: 1.8, delay: 0.5 },
          { enemyId: 'frost_mage', count: 5, interval: 1.3, delay: 2.5 },
        ],
      },
      {
        waveNumber: 3,
        label: '寒晶苏醒',
        clearGoldBonus: 70,
        groups: [
          { enemyId: 'ice_golem', count: 2, interval: 3.2, delay: 0.8 },
          { enemyId: 'wolf', count: 8, interval: 0.8, delay: 3.0 },
        ],
      },
      {
        waveNumber: 4,
        label: '暴雪围城',
        clearGoldBonus: 80,
        groups: [
          { enemyId: 'frost_mage', count: 6, interval: 1.1, delay: 0.5 },
          { enemyId: 'ice_golem', count: 3, interval: 2.8, delay: 2.5 },
          { enemyId: 'shadow_assassin', count: 4, interval: 1.1, delay: 5.0 },
        ],
      },
      {
        waveNumber: 5,
        label: '永冬公爵驾临',
        clearGoldBonus: 120,
        groups: [
          { enemyId: 'ice_golem', count: 2, interval: 2.6, delay: 0.5 },
          { enemyId: 'boss_frost_duke', count: 1, interval: 1.0, delay: 3.5 },
          { enemyId: 'frost_mage', count: 6, interval: 1.2, delay: 5.0 },
        ],
      },
    ],
    rewards: {
      firstClearGems: 450,
      gold: 420,
      essence: 145,
      repeatGems: 110,
      dropRelicId: 'frost_scepter',
    },
    description: '寒风呼啸的雪原关隘。高护盾寒晶魔像畏惧烈焰与雷霆，积攒 BP 在弯道处破防集火。',
  },
  {
    id: 'stage_3',
    chapterNumber: 3,
    name: '第三章 · 赤沙遗迹',
    subtitle: 'Sunlands Ruins',
    biome: 'sunlands',
    recommendedLevel: 10,
    startingGold: 235,
    castleMaxHp: 20,
    path: [
      { x: 0, y: 4 },
      { x: 5, y: 4 },
      { x: 5, y: 1 },
      { x: 11, y: 1 },
      { x: 11, y: 8 },
      { x: 6, y: 8 },
      { x: 6, y: 6 },
      { x: 15, y: 6 },
    ],
    buildPads: [
      { x: 2, y: 3 },
      { x: 3, y: 5 },
      { x: 6, y: 2 },
      { x: 8, y: 2 },
      { x: 9, y: 4 },
      { x: 10, y: 3 },
      { x: 8, y: 5 },
      { x: 8, y: 7 },
      { x: 12, y: 4 },
      { x: 13, y: 7 },
      { x: 4, y: 7 },
    ],
    torches: [
      { x: 1, y: 3 },
      { x: 7, y: 0 },
      { x: 12, y: 2 },
      { x: 7, y: 9 },
      { x: 14, y: 5 },
    ],
    decorations: [
      { x: 1, y: 1, kind: 'ruin' },
      { x: 2, y: 8, kind: 'rock' },
      { x: 3, y: 8, kind: 'ruin' },
      { x: 13, y: 1, kind: 'ruin' },
      { x: 14, y: 2, kind: 'rock' },
      { x: 14, y: 8, kind: 'banner' },
    ],
    featuredWeaknesses: ['ice', 'lightning', 'dark', 'bow'],
    waves: [
      {
        waveNumber: 1,
        label: '沙丘潜行者',
        clearGoldBonus: 60,
        groups: [
          { enemyId: 'sand_wyrm', count: 5, interval: 1.4, delay: 0.5 },
          { enemyId: 'shadow_assassin', count: 4, interval: 1.2, delay: 3.5 },
        ],
      },
      {
        waveNumber: 2,
        label: '烈日铁骑',
        clearGoldBonus: 70,
        groups: [
          { enemyId: 'orc_guard', count: 6, interval: 1.5, delay: 0.5 },
          { enemyId: 'sand_wyrm', count: 6, interval: 1.1, delay: 2.5 },
        ],
      },
      {
        waveNumber: 3,
        label: '暗影突袭',
        clearGoldBonus: 80,
        groups: [
          { enemyId: 'shadow_assassin', count: 9, interval: 0.85, delay: 0.4 },
          { enemyId: 'ice_golem', count: 3, interval: 2.6, delay: 2.0 },
        ],
      },
      {
        waveNumber: 4,
        label: '沙暴巨兽群',
        clearGoldBonus: 95,
        groups: [
          { enemyId: 'sand_wyrm', count: 8, interval: 1.0, delay: 0.5 },
          { enemyId: 'frost_mage', count: 6, interval: 1.1, delay: 2.0 },
          { enemyId: 'ice_golem', count: 3, interval: 2.2, delay: 4.5 },
        ],
      },
      {
        waveNumber: 5,
        label: '烈阳巨像苏醒',
        clearGoldBonus: 140,
        groups: [
          { enemyId: 'shadow_assassin', count: 6, interval: 0.9, delay: 0.5 },
          { enemyId: 'boss_sun_warden', count: 1, interval: 1.0, delay: 3.0 },
          { enemyId: 'sand_wyrm', count: 6, interval: 1.2, delay: 5.0 },
        ],
      },
    ],
    rewards: {
      firstClearGems: 550,
      gold: 640,
      essence: 220,
      repeatGems: 140,
      dropRelicId: 'gale_feather',
    },
    description: '黄金夕阳下的失落神庙。路径回环交错，适合配置舞娘光环与冰雷群攻旅人掌控核心高台。',
  },
  {
    id: 'stage_4',
    chapterNumber: 4,
    name: '终章 · 黑曜圣殿',
    subtitle: 'Obsidian Sanctum',
    biome: 'obsidian',
    recommendedLevel: 15,
    startingGold: 270,
    castleMaxHp: 20,
    path: [
      { x: 0, y: 2 },
      { x: 12, y: 2 },
      { x: 12, y: 5 },
      { x: 3, y: 5 },
      { x: 3, y: 8 },
      { x: 15, y: 8 },
    ],
    buildPads: [
      { x: 2, y: 3 },
      { x: 5, y: 3 },
      { x: 8, y: 3 },
      { x: 10, y: 3 },
      { x: 6, y: 1 },
      { x: 10, y: 1 },
      { x: 5, y: 6 },
      { x: 8, y: 6 },
      { x: 11, y: 6 },
      { x: 13, y: 6 },
      { x: 6, y: 9 },
      { x: 11, y: 9 },
    ],
    torches: [
      { x: 1, y: 1 },
      { x: 7, y: 1 },
      { x: 13, y: 1 },
      { x: 2, y: 6 },
      { x: 9, y: 7 },
      { x: 14, y: 7 },
    ],
    decorations: [
      { x: 0, y: 0, kind: 'banner' },
      { x: 4, y: 0, kind: 'ruin' },
      { x: 14, y: 3, kind: 'ruin' },
      { x: 1, y: 8, kind: 'rock' },
      { x: 14, y: 6, kind: 'banner' },
    ],
    featuredWeaknesses: ['light', 'sword', 'ice', 'lightning'],
    waves: [
      {
        waveNumber: 1,
        label: '圣殿先锋',
        clearGoldBonus: 70,
        groups: [
          { enemyId: 'shadow_assassin', count: 8, interval: 0.9, delay: 0.5 },
          { enemyId: 'orc_guard', count: 5, interval: 1.5, delay: 2.5 },
        ],
      },
      {
        waveNumber: 2,
        label: '魔像方阵',
        clearGoldBonus: 85,
        groups: [
          { enemyId: 'ice_golem', count: 4, interval: 2.4, delay: 0.5 },
          { enemyId: 'sand_wyrm', count: 7, interval: 1.1, delay: 2.5 },
        ],
      },
      {
        waveNumber: 3,
        label: '暗影狂潮',
        clearGoldBonus: 95,
        groups: [
          { enemyId: 'shadow_assassin', count: 12, interval: 0.7, delay: 0.4 },
          { enemyId: 'frost_mage', count: 8, interval: 1.0, delay: 2.5 },
        ],
      },
      {
        waveNumber: 4,
        label: '双首领试炼',
        clearGoldBonus: 120,
        groups: [
          { enemyId: 'boss_forest_king', count: 1, interval: 1.0, delay: 0.8 },
          { enemyId: 'ice_golem', count: 4, interval: 2.2, delay: 2.5 },
          { enemyId: 'boss_frost_duke', count: 1, interval: 1.0, delay: 7.0 },
        ],
      },
      {
        waveNumber: 5,
        label: '黑曜魔君降世',
        clearGoldBonus: 200,
        groups: [
          { enemyId: 'shadow_assassin', count: 8, interval: 0.85, delay: 0.5 },
          { enemyId: 'boss_obsidian_lord', count: 1, interval: 1.0, delay: 3.5 },
          { enemyId: 'ice_golem', count: 3, interval: 2.5, delay: 6.0 },
          { enemyId: 'sand_wyrm', count: 6, interval: 1.1, delay: 9.0 },
        ],
      },
    ],
    rewards: {
      firstClearGems: 800,
      gold: 980,
      essence: 340,
      repeatGems: 200,
      dropRelicId: 'starlight_crest',
    },
    description: '熔火与星辉交织的黑曜圣殿。魔君坐拥 15 层护盾，唯有高星旅人与满额 BP 奥义方能击溃！',
  },
];

export const LEVEL_UP_COST = (level: number) => ({
  gold: Math.round(55 + level * 42 + level * level * 3.5),
  essence: Math.round(18 + level * 14 + level * level * 1.1),
});

export const STAR_ASCEND_SHARDS: Record<number, number> = {
  1: 20, // 1 -> 2
  2: 40, // 2 -> 3
  3: 70, // 3 -> 4
  4: 110, // 4 -> 5
};

export function getActiveSynergies(deckIds: string[]): SynergyDefinition[] {
  return SYNERGIES.filter((s) => s.checkActive(deckIds));
}

export function getHeroCombatStats(
  heroId: string,
  owned: OwnedHeroState,
  activeSynergyIds: string[] = []
): ComputedHeroStats {
  const def = HERO_MAP[heroId];
  const starMult = 1 + (owned.stars - 1) * 0.18;
  const levelAtk = (def.baseAtk + (owned.level - 1) * def.atkPerLevel) * starMult;

  const weapon = owned.weaponRelicId ? RELIC_MAP[owned.weaponRelicId] : null;
  const charm = owned.charmRelicId ? RELIC_MAP[owned.charmRelicId] : null;

  let atkPct = 0;
  let spdPct = (owned.stars - 1) * 0.04;
  let rangeBonus = 0;
  let breakBonus = 0;
  let critBonus = 0;
  let hasChill = false;
  let hasBpOnKill = false;
  let hasGoldOnHit = false;
  let bossDmgMult = 1;
  let breakDmgBonus = 0;

  for (const relic of [weapon, charm]) {
    if (!relic) continue;
    atkPct += relic.atkPct;
    spdPct += relic.spdPct;
    rangeBonus += relic.rangeBonus;
    breakBonus += relic.breakBonus;
    critBonus += relic.critBonus;
    if (relic.specialTag === 'chill') hasChill = true;
    if (relic.specialTag === 'bp_kill') hasBpOnKill = true;
    if (relic.specialTag === 'gold_hit') hasGoldOnHit = true;
    if (relic.specialTag === 'boss_slayer') bossDmgMult += 0.22;
    if (relic.specialTag === 'break_dmg') breakDmgBonus += 0.25;
  }

  // Apply Deck Synergies
  if (activeSynergyIds.includes('starlight_covenant')) {
    atkPct += 0.1;
  }
  if (
    activeSynergyIds.includes('elemental_resonance') &&
    (def.role === 'mage' ||
      def.elements.some((e) => e === 'fire' || e === 'ice' || e === 'lightning'))
  ) {
    atkPct += 0.16;
  }
  if (activeSynergyIds.includes('shadow_hunt')) {
    critBonus += 0.1;
    spdPct += 0.08;
  }

  return {
    atk: Math.round(levelAtk * (1 + atkPct)),
    speed: Number((def.baseSpeed * (1 + spdPct)).toFixed(2)),
    range: Math.round(def.baseRange + rangeBonus),
    breakPower: def.baseBreakPower + breakBonus,
    critChance: Math.min(0.85, def.critChance + critBonus),
    deployCost: def.deployCost,
    splashRadius: def.splashRadius,
    hasChill,
    hasBpOnKill,
    hasGoldOnHit,
    bossDmgMult,
    breakDmgBonus,
  };
}

export function createInitialSaveData(): PlayerSaveData {
  return {
    gold: 420,
    essence: 140,
    starlightGems: 750,
    deck: ['warrior', 'scholar', 'hunter', 'cleric', 'thief', 'apothecary'],
    ownedHeroes: {
      warrior: {
        heroId: 'warrior',
        level: 2,
        stars: 1,
        shards: 10,
        weaponRelicId: 'iron_broadsword',
        charmRelicId: null,
      },
      scholar: {
        heroId: 'scholar',
        level: 2,
        stars: 1,
        shards: 10,
        weaponRelicId: null,
        charmRelicId: 'traveler_lantern',
      },
      hunter: {
        heroId: 'hunter',
        level: 1,
        stars: 1,
        shards: 5,
        weaponRelicId: null,
        charmRelicId: null,
      },
      cleric: {
        heroId: 'cleric',
        level: 1,
        stars: 1,
        shards: 5,
        weaponRelicId: null,
        charmRelicId: null,
      },
      thief: {
        heroId: 'thief',
        level: 1,
        stars: 1,
        shards: 15,
        weaponRelicId: null,
        charmRelicId: null,
      },
      apothecary: {
        heroId: 'apothecary',
        level: 1,
        stars: 1,
        shards: 10,
        weaponRelicId: null,
        charmRelicId: null,
      },
    },
    ownedRelics: ['iron_broadsword', 'traveler_lantern'],
    relicCounts: {
      iron_broadsword: 1,
      traveler_lantern: 1,
    },
    clearedStages: {},
    pityCount: 0,
    totalKills: 0,
    totalBreaks: 0,
    soundEnabled: true,
  };
}
