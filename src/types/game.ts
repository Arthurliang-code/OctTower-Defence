export type ElementType = 'sword' | 'bow' | 'fire' | 'ice' | 'lightning' | 'light' | 'dark';

export type Rarity = 'R' | 'SR' | 'SSR';

export type RoleType = 'vanguard' | 'mage' | 'marksman' | 'support' | 'specialist';

export type AttackPattern =
  | 'cleave'     // Melee / short-range arc splash
  | 'aoe_spell'  // Elemental blast with splash radius
  | 'sniper'     // Long-range high-crit precision shot
  | 'beam_slow'  // Radiant beam that slows & supports
  | 'rapid_steal'// Ultra-fast strikes that steal gold
  | 'poison_ice' // Frost + DoT cloud
  | 'aura_dance' // Buffs nearby allies + dark notes
  | 'chain'      // Lightning chain across targets
  | 'meteor';    // Multi-element falling starfall

export interface HeroDefinition {
  id: string;
  name: string;
  title: string;
  jobName: string;
  rarity: Rarity;
  role: RoleType;
  elements: ElementType[];
  attackPattern: AttackPattern;
  portraitUrl?: string; // Generated HD-2D pixel portrait path
  backdropTone: [string, string]; // Fallback / pixel card HD-2D gradient
  accentColor: string;
  deployCost: number;
  baseAtk: number;
  atkPerLevel: number;
  baseSpeed: number; // Attacks per second
  baseRange: number; // Pixels on 960x600 logical canvas
  splashRadius: number;
  baseBreakPower: number; // Shields broken per weakness hit
  critChance: number; // 0..1
  passive2Star: {
    name: string;
    description: string;
  };
  ultimate: {
    name: string;
    description: string;
    awakened4StarDesc: string;
  };
  quote: string;
}

export interface OwnedHeroState {
  heroId: string;
  level: number; // 1..30
  stars: number; // 1..5
  shards: number;
  weaponRelicId: string | null;
  charmRelicId: string | null;
}

export interface RelicDefinition {
  id: string;
  name: string;
  slot: 'weapon' | 'charm';
  rarity: Rarity;
  atkPct: number;
  spdPct: number;
  rangeBonus: number;
  breakBonus: number;
  critBonus: number;
  specialTag: 'none' | 'chill' | 'bp_kill' | 'gold_hit' | 'boss_slayer' | 'break_dmg';
  description: string;
  craftGold: number;
  craftEssence: number;
  pixelIcon: 'sword' | 'tome' | 'bow' | 'staff' | 'dagger' | 'crystal' | 'feather' | 'crest' | 'amulet' | 'lantern';
  imageUrl?: string;
}

export interface ComputedHeroStats {
  atk: number;
  speed: number;
  range: number;
  breakPower: number;
  critChance: number;
  deployCost: number;
  splashRadius: number;
  hasChill: boolean;
  hasBpOnKill: boolean;
  hasGoldOnHit: boolean;
  bossDmgMult: number;
  breakDmgBonus: number;
}

export interface SynergyDefinition {
  id: string;
  name: string;
  requirementText: string;
  effectText: string;
  checkActive: (heroIds: string[]) => boolean;
}

export interface EnemyDefinition {
  id: string;
  name: string;
  spriteId: string;
  maxHp: number;
  speed: number; // px/sec
  shieldCount: number;
  weaknesses: ElementType[];
  goldDrop: number;
  castleDamage: number;
  isBoss?: boolean;
  scale?: number;
}

export interface WaveSpawnGroup {
  enemyId: string;
  count: number;
  interval: number; // seconds between spawns
  delay: number; // initial delay in wave
}

export interface WaveDefinition {
  waveNumber: number;
  label: string;
  groups: WaveSpawnGroup[];
  clearGoldBonus: number;
}

export interface GridPoint {
  x: number; // 0..15
  y: number; // 0..9
}

export type BiomeType = 'woodlands' | 'frostlands' | 'sunlands' | 'obsidian';

export interface StageDefinition {
  id: string;
  chapterNumber: number;
  name: string;
  subtitle: string;
  biome: BiomeType;
  recommendedLevel: number;
  startingGold: number;
  castleMaxHp: number;
  path: GridPoint[];
  buildPads: GridPoint[];
  torches: GridPoint[];
  decorations: { x: number; y: number; kind: 'tree' | 'rock' | 'ruin' | 'water' | 'banner' }[];
  waves: WaveDefinition[];
  featuredWeaknesses: ElementType[];
  rewards: {
    firstClearGems: number;
    gold: number;
    essence: number;
    repeatGems: number;
    dropRelicId?: string;
  };
  description: string;
}

export interface PlayerSaveData {
  gold: number;
  essence: number;
  starlightGems: number;
  deck: string[]; // up to 6 heroIds
  ownedHeroes: Record<string, OwnedHeroState>;
  ownedRelics: string[]; // relicIds (each relic instance can be equipped once; craftable duplicates allowed via unique instance or owned count)
  relicCounts: Record<string, number>;
  clearedStages: Record<string, number>; // stageId -> best stars (1..3)
  pityCount: number;
  totalKills: number;
  totalBreaks: number;
  soundEnabled: boolean;
}

export interface BattleResult {
  victory: boolean;
  stageId: string;
  starsEarned: number;
  remainingHp: number;
  maxHp: number;
  kills: number;
  breaks: number;
  goldEarned: number;
  essenceEarned: number;
  gemsEarned: number;
  droppedRelicId?: string;
  isFirstClear: boolean;
}

export type ScreenMode = 'TITLE' | 'CAMP' | 'BATTLE';
export type CampTab = 'CAMPAIGN' | 'ROSTER' | 'FORGE' | 'TAVERN';
