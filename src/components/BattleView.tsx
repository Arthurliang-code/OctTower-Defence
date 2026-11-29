import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FastForward,
  Flame,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ELEMENT_META,
  ENEMIES,
  getActiveSynergies,
  getHeroCombatStats,
  HERO_MAP,
  RARITY_META,
  RELIC_MAP,
} from '../data/gameData';
import {
  BattleResult,
  BiomeType,
  ElementType,
  GridPoint,
  PlayerSaveData,
  StageDefinition,
} from '../types/game';
import { getEnemySpriteCanvas, getHeroSpriteCanvas } from '../utils/pixelSprites';
import { sound } from '../utils/sound';
import { HeroPortrait } from './HeroCardVisual';
import { VictoryCelebrationOverlay } from './VictoryCelebrationOverlay';

const CANVAS_W = 960;
const CANVAS_H = 600;
const TILE = 60;
const COLS = 16;
const ROWS = 10;

interface DeployedUnit {
  uid: string;
  heroId: string;
  padIndex: number;
  x: number;
  y: number;
  fieldLevel: number; // 1..3 in-battle upgrade
  investedGold: number;
  attackTimer: number;
  attackAnim: number; // 0..1 lunge visual
  facingLeft: boolean;
  boostTimer: number; // >0 when BP boosted
  boostTier: number; // 1 or 3
  kills: number;
  totalDamage: number;
}

interface ActiveEnemy {
  id: string;
  defId: string;
  name: string;
  spriteId: string;
  x: number;
  y: number;
  pathIndex: number;
  hp: number;
  maxHp: number;
  baseSpeed: number;
  shield: number;
  maxShield: number;
  weaknesses: ElementType[];
  goldDrop: number;
  castleDamage: number;
  isBoss: boolean;
  scale: number;
  breakTimer: number;
  slowTimer: number;
  slowFactor: number;
  poisonTimer: number;
  poisonDps: number;
  armorBreakTimer: number;
  hitFlash: number;
  walkPhase: number;
  facingLeft: boolean;
  progress: number; // distance traveled along path
}

interface Projectile {
  id: string;
  x: number;
  y: number;
  targetId: string;
  targetX: number;
  targetY: number;
  speed: number;
  damage: number;
  elements: ElementType[];
  breakPower: number;
  splashRadius: number;
  color: string;
  kind: 'arrow' | 'fire' | 'ice' | 'light' | 'dark' | 'lightning' | 'meteor' | 'slash';
  sourceUid: string;
  isCrit: boolean;
  applyChill: boolean;
  applyPoison: boolean;
  stealGold: boolean;
  breakDmgBonus: number;
  bossDmgMult: number;
  isUltimate?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  size: number;
}

interface SpawnEntry {
  time: number;
  enemyId: string;
}

interface BattleViewProps {
  stage: StageDefinition;
  saveData: PlayerSaveData;
  onFinish: (result: BattleResult) => void;
  onRetreat: () => void;
  onToggleSound: () => void;
}

const BIOME_PALETTES: Record<
  BiomeType,
  {
    groundA: string;
    groundB: string;
    pathFill: string;
    pathBorder: string;
    pathBrick: string;
    ambientTint: string;
    moteColor: string;
    sunbeamColor: string;
    treePrimary: string;
    treeShadow: string;
  }
> = {
  woodlands: {
    groundA: '#1d2b1f',
    groundB: '#18241a',
    pathFill: '#4a3d2e',
    pathBorder: '#2b2218',
    pathBrick: '#5c4c39',
    ambientTint: 'rgba(255, 198, 105, 0.06)',
    moteColor: '#f6df8b',
    sunbeamColor: 'rgba(255, 214, 130, 0.08)',
    treePrimary: '#234229',
    treeShadow: '#122416',
  },
  frostlands: {
    groundA: '#1d2838',
    groundB: '#182230',
    pathFill: '#3b4a5e',
    pathBorder: '#1d2734',
    pathBrick: '#52657d',
    ambientTint: 'rgba(130, 195, 255, 0.07)',
    moteColor: '#d8f1ff',
    sunbeamColor: 'rgba(170, 220, 255, 0.07)',
    treePrimary: '#2c4c63',
    treeShadow: '#162938',
  },
  sunlands: {
    groundA: '#3b2b1d',
    groundB: '#322317',
    pathFill: '#694d32',
    pathBorder: '#3b2919',
    pathBrick: '#7d5d3e',
    ambientTint: 'rgba(255, 175, 85, 0.09)',
    moteColor: '#fcd386',
    sunbeamColor: 'rgba(255, 196, 110, 0.1)',
    treePrimary: '#6b4d2b',
    treeShadow: '#3d2a16',
  },
  obsidian: {
    groundA: '#1a1721',
    groundB: '#14121a',
    pathFill: '#312b3b',
    pathBorder: '#15121c',
    pathBrick: '#433b52',
    ambientTint: 'rgba(255, 105, 65, 0.08)',
    moteColor: '#fb923c',
    sunbeamColor: 'rgba(245, 158, 11, 0.07)',
    treePrimary: '#3c2538',
    treeShadow: '#1c111c',
  },
};

function tileCenter(pt: GridPoint): { x: number; y: number } {
  return { x: pt.x * TILE + TILE / 2, y: pt.y * TILE + TILE / 2 };
}

function buildPathTiles(path: GridPoint[]): Set<string> {
  const set = new Set<string>();
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const dx = Math.sign(b.x - a.x);
    const dy = Math.sign(b.y - a.y);
    let cx = a.x;
    let cy = a.y;
    set.add(`${cx},${cy}`);
    while (cx !== b.x || cy !== b.y) {
      cx += dx;
      cy += dy;
      set.add(`${cx},${cy}`);
    }
  }
  return set;
}

export const BattleView: React.FC<BattleViewProps> = ({
  stage,
  saveData,
  onFinish,
  onRetreat,
  onToggleSound,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeSynergies = useMemo(() => getActiveSynergies(saveData.deck), [saveData.deck]);
  const synergyIds = useMemo(() => activeSynergies.map((s) => s.id), [activeSynergies]);

  const maxCastleHp =
    stage.castleMaxHp + (synergyIds.includes('iron_vanguard') ? 3 : 0);
  const initialBattleGold =
    stage.startingGold + (synergyIds.includes('guild_caravan') ? 45 : 0);

  // React UI state synced cleanly from engine ref
  const [gold, setGold] = useState(initialBattleGold);
  const [castleHp, setCastleHp] = useState(maxCastleHp);
  const [bp, setBp] = useState(2);
  const [bpCharge, setBpCharge] = useState(0); // 0..1
  const [waveIndex, setWaveIndex] = useState(-1); // -1 = prep before wave 1
  const [waveCountdown, setWaveCountdown] = useState(6);
  const [speedMult, setSpeedMult] = useState<1 | 2>(1);
  const [paused, setPaused] = useState(false);
  const [selectedDeckHeroId, setSelectedDeckHeroId] = useState<string | null>(
    saveData.deck[0] || null
  );
  const [selectedUnitUid, setSelectedUnitUid] = useState<string | null>(null);
  const [deployedHeroIds, setDeployedHeroIds] = useState<string[]>([]);
  const [selectedUnitSnapshot, setSelectedUnitSnapshot] = useState<DeployedUnit | null>(null);
  const [battleBanner, setBattleBanner] = useState<string | null>(
    `${stage.name} · 部署旅人准备迎敌`
  );
  const [summaryResult, setSummaryResult] = useState<BattleResult | null>(null);
  const [statsCounter, setStatsCounter] = useState({ kills: 0, breaks: 0 });

  // Mutable simulation state held inside ref for smooth 60fps loop
  const simRef = useRef<{
    gold: number;
    castleHp: number;
    bp: number;
    bpCharge: number;
    waveIndex: number;
    waveActive: boolean;
    waveElapsed: number;
    waveCountdown: number;
    spawnQueue: SpawnEntry[];
    units: DeployedUnit[];
    enemies: ActiveEnemy[];
    projectiles: Projectile[];
    particles: Particle[];
    floatTexts: FloatingText[];
    shockwaves: Shockwave[];
    ambientMotes: AmbientMote[];
    hoverPadIndex: number | null;
    kills: number;
    breaks: number;
    globalBuffTimer: number;
    hitStopFlash: number;
    ended: boolean;
    clock: number;
  }>({
    gold: initialBattleGold,
    castleHp: maxCastleHp,
    bp: 2,
    bpCharge: 0,
    waveIndex: -1,
    waveActive: false,
    waveElapsed: 0,
    waveCountdown: 7,
    spawnQueue: [],
    units: [],
    enemies: [],
    projectiles: [],
    particles: [],
    floatTexts: [],
    shockwaves: [],
    ambientMotes: Array.from({ length: 34 }, () => ({
      x: Math.random() * CANVAS_W,
      y: Math.random() * CANVAS_H,
      vx: (Math.random() - 0.5) * 14,
      vy: -4 - Math.random() * 12,
      phase: Math.random() * Math.PI * 2,
      size: Math.random() > 0.65 ? 3 : 2,
    })),
    hoverPadIndex: null,
    kills: 0,
    breaks: 0,
    globalBuffTimer: 0,
    hitStopFlash: 0,
    ended: false,
    clock: 0,
  });

  const speedRef = useRef(speedMult);
  const pausedRef = useRef(paused);
  const selectedDeckRef = useRef(selectedDeckHeroId);
  const selectedUnitRef = useRef(selectedUnitUid);

  useEffect(() => {
    speedRef.current = speedMult;
  }, [speedMult]);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    selectedDeckRef.current = selectedDeckHeroId;
  }, [selectedDeckHeroId]);
  useEffect(() => {
    selectedUnitRef.current = selectedUnitUid;
  }, [selectedUnitUid]);

  const pathTiles = useMemo(() => buildPathTiles(stage.path), [stage.path]);
  const pathPixelPoints = useMemo(() => stage.path.map(tileCenter), [stage.path]);

  const showBanner = useCallback((msg: string) => {
    setBattleBanner(msg);
  }, []);

  useEffect(() => {
    if (!battleBanner) return;
    const t = window.setTimeout(() => setBattleBanner(null), 3200);
    return () => window.clearTimeout(t);
  }, [battleBanner]);

  const syncHud = useCallback(() => {
    const s = simRef.current;
    setGold(Math.floor(s.gold));
    setCastleHp(s.castleHp);
    setBp(s.bp);
    setBpCharge(s.bpCharge);
    setWaveIndex(s.waveIndex);
    setWaveCountdown(Math.ceil(s.waveCountdown));
    setDeployedHeroIds(s.units.map((u) => u.heroId));
    setStatsCounter({ kills: s.kills, breaks: s.breaks });
    if (selectedUnitRef.current) {
      const found = s.units.find((u) => u.uid === selectedUnitRef.current) || null;
      setSelectedUnitSnapshot(found ? { ...found } : null);
    } else {
      setSelectedUnitSnapshot(null);
    }
  }, []);

  const getUnitStats = useCallback(
    (unit: DeployedUnit) => {
      const owned = saveData.ownedHeroes[unit.heroId];
      const base = getHeroCombatStats(unit.heroId, owned, synergyIds);
      const fieldAtkMult = 1 + (unit.fieldLevel - 1) * 0.28;
      const fieldSpdMult = 1 + (unit.fieldLevel - 1) * 0.12;

      // Check Dancer aura nearby
      let auraAtkBonus = 0;
      let auraSpdBonus = 0;
      let auraCritBonus = 0;
      for (const ally of simRef.current.units) {
        if (ally.heroId === 'dancer' && ally.uid !== unit.uid) {
          const dist = Math.hypot(ally.x - unit.x, ally.y - unit.y);
          const dancerOwned = saveData.ownedHeroes.dancer;
          const dancerRange = getHeroCombatStats('dancer', dancerOwned, synergyIds).range;
          if (dist <= dancerRange) {
            const awakened = dancerOwned.stars >= 4;
            const boosted = ally.boostTimer > 0 ? 1.35 : 1;
            auraAtkBonus = Math.max(auraAtkBonus, (awakened ? 0.35 : 0.22) * boosted);
            auraSpdBonus = Math.max(auraSpdBonus, (awakened ? 0.22 : 0.16) * boosted);
            if (awakened) auraCritBonus = Math.max(auraCritBonus, 0.15);
          }
        }
      }

      const globalBonus = simRef.current.globalBuffTimer > 0 ? 0.25 : 0;
      const boostAtkMult =
        unit.boostTimer > 0 ? (unit.boostTier >= 3 ? 1.65 : 1.35) : 1;
      const boostSpdMult =
        unit.boostTimer > 0 ? (unit.boostTier >= 3 ? 1.9 : 1.55) : 1;
      const boostBreakBonus =
        unit.boostTimer > 0 ? (unit.boostTier >= 3 ? 2 : 1) : 0;

      return {
        ...base,
        atk: Math.round(
          base.atk * fieldAtkMult * (1 + auraAtkBonus + globalBonus) * boostAtkMult
        ),
        speed: Number(
          (base.speed * fieldSpdMult * (1 + auraSpdBonus) * boostSpdMult).toFixed(2)
        ),
        critChance: Math.min(0.95, base.critChance + auraCritBonus),
        breakPower: base.breakPower + boostBreakBonus,
        stars: owned.stars,
      };
    },
    [saveData.ownedHeroes, synergyIds]
  );

  const startNextWave = useCallback(
    (earlyCall = false) => {
      const s = simRef.current;
      if (s.ended) return;
      const nextIdx = s.waveIndex + 1;
      if (nextIdx >= stage.waves.length) return;

      if (earlyCall && !s.waveActive && s.waveCountdown > 1) {
        const earlyGold = Math.round(s.waveCountdown * 3 + 12);
        s.gold += earlyGold;
        s.floatTexts.push({
          x: CANVAS_W * 0.5,
          y: 90,
          vy: -25,
          text: `提前迎战 +${earlyGold}G`,
          color: '#f5d27a',
          life: 1.4,
          maxLife: 1.4,
          scale: 1.1,
        });
      }

      const wave = stage.waves[nextIdx];
      s.waveIndex = nextIdx;
      s.waveActive = true;
      s.waveElapsed = 0;
      s.waveCountdown = 0;

      // Build sorted spawn queue
      const queue: SpawnEntry[] = [];
      for (const g of wave.groups) {
        for (let i = 0; i < g.count; i++) {
          queue.push({ time: g.delay + i * g.interval, enemyId: g.enemyId });
        }
      }
      queue.sort((a, b) => a.time - b.time);
      s.spawnQueue = queue;

      // Merchant 4★ wave start BP bonus
      const merchantUnit = s.units.find((u) => u.heroId === 'merchant');
      if (merchantUnit && saveData.ownedHeroes.merchant?.stars >= 4) {
        s.bp = Math.min(5, s.bp + 1);
      }

      sound.playClick();
      showBanner(`第 ${wave.waveNumber} / ${stage.waves.length} 波 · ${wave.label}`);
      syncHud();
    },
    [stage.waves, saveData.ownedHeroes, showBanner, syncHud]
  );

  const finishBattle = useCallback(
    (victory: boolean) => {
      const s = simRef.current;
      if (s.ended) return;
      s.ended = true;

      const hpRatio = s.castleHp / maxCastleHp;
      const starsEarned = !victory ? 0 : hpRatio >= 0.85 ? 3 : hpRatio >= 0.45 ? 2 : 1;

      if (victory) {
        if (starsEarned >= 2) {
          sound.playLevelUpCelebration(starsEarned);
        } else {
          sound.playVictory();
        }
      } else {
        sound.playDefeat();
      }
      const isFirstClear = victory && !saveData.clearedStages[stage.id];

      const goldEarned = victory
        ? stage.rewards.gold + starsEarned * 35
        : Math.round(stage.rewards.gold * 0.25);
      const essenceEarned = victory
        ? stage.rewards.essence + starsEarned * 12
        : Math.round(stage.rewards.essence * 0.25);
      const gemsEarned = victory
        ? isFirstClear
          ? stage.rewards.firstClearGems
          : stage.rewards.repeatGems
        : 20;

      const droppedRelicId =
        victory && isFirstClear ? stage.rewards.dropRelicId : undefined;

      const res: BattleResult = {
        victory,
        stageId: stage.id,
        starsEarned,
        remainingHp: s.castleHp,
        maxHp: maxCastleHp,
        kills: s.kills,
        breaks: s.breaks,
        goldEarned,
        essenceEarned,
        gemsEarned,
        droppedRelicId,
        isFirstClear,
      };
      setSummaryResult(res);
    },
    [maxCastleHp, saveData.clearedStages, stage]
  );

  const handlePlaceHero = useCallback(
    (padIndex: number) => {
      const s = simRef.current;
      if (s.ended) return;

      const existing = s.units.find((u) => u.padIndex === padIndex);
      if (existing) {
        setSelectedUnitUid(existing.uid);
        setSelectedDeckHeroId(null);
        sound.playClick();
        syncHud();
        return;
      }

      const heroId = selectedDeckRef.current;
      if (!heroId) return;
      if (s.units.some((u) => u.heroId === heroId)) {
        showBanner('该旅人已在战场坚守中');
        return;
      }
      const def = HERO_MAP[heroId];
      if (!def) return;
      if (s.gold < def.deployCost) {
        showBanner(`军费不足（需要 ${def.deployCost} G）`);
        return;
      }

      const pt = tileCenter(stage.buildPads[padIndex]);
      s.gold -= def.deployCost;
      const newUnit: DeployedUnit = {
        uid: `${heroId}_${Date.now()}`,
        heroId,
        padIndex,
        x: pt.x,
        y: pt.y,
        fieldLevel: 1,
        investedGold: def.deployCost,
        attackTimer: 0.15,
        attackAnim: 0,
        facingLeft: false,
        boostTimer: 0,
        boostTier: 0,
        kills: 0,
        totalDamage: 0,
      };
      s.units.push(newUnit);

      // Placement sparkles
      for (let i = 0; i < 14; i++) {
        const ang = (Math.PI * 2 * i) / 14;
        s.particles.push({
          x: pt.x,
          y: pt.y,
          vx: Math.cos(ang) * (40 + Math.random() * 45),
          vy: Math.sin(ang) * (40 + Math.random() * 45),
          life: 0.45,
          maxLife: 0.45,
          size: 3,
          color: '#f5d27a',
        });
      }
      s.shockwaves.push({
        x: pt.x,
        y: pt.y,
        radius: 8,
        maxRadius: 48,
        color: '#f5d27a',
        life: 0.35,
        maxLife: 0.35,
      });

      sound.playPlace();
      setSelectedUnitUid(newUnit.uid);
      // Automatically pick next undeployed hero or clear
      const nextUndeployed = saveData.deck.find(
        (id) => id !== heroId && !s.units.some((u) => u.heroId === id)
      );
      setSelectedDeckHeroId(nextUndeployed || null);
      syncHud();
    },
    [stage.buildPads, saveData.deck, showBanner, syncHud]
  );

  const handleUpgradeUnit = useCallback(() => {
    const s = simRef.current;
    const unit = s.units.find((u) => u.uid === selectedUnitRef.current);
    if (!unit || unit.fieldLevel >= 3) return;
    const cost = unit.fieldLevel === 1 ? 75 : 130;
    if (s.gold < cost) {
      showBanner(`军费不足（战地强化需要 ${cost} G）`);
      return;
    }
    s.gold -= cost;
    unit.fieldLevel += 1;
    unit.investedGold += cost;
    sound.playUpgrade();
    s.shockwaves.push({
      x: unit.x,
      y: unit.y,
      radius: 10,
      maxRadius: 56,
      color: '#fde047',
      life: 0.4,
      maxLife: 0.4,
    });
    s.floatTexts.push({
      x: unit.x,
      y: unit.y - 34,
      vy: -28,
      text: `战地 Lv.${unit.fieldLevel}!`,
      color: '#fde047',
      life: 1.1,
      maxLife: 1.1,
      scale: 1.05,
    });
    syncHud();
  }, [showBanner, syncHud]);

  const handleWithdrawUnit = useCallback(() => {
    const s = simRef.current;
    const idx = s.units.findIndex((u) => u.uid === selectedUnitRef.current);
    if (idx === -1) return;
    const unit = s.units[idx];
    const refund = Math.round(unit.investedGold * 0.7);
    s.gold += refund;
    s.units.splice(idx, 1);
    s.floatTexts.push({
      x: unit.x,
      y: unit.y - 20,
      vy: -24,
      text: `+${refund}G`,
      color: '#f5d27a',
      life: 1.0,
      maxLife: 1.0,
      scale: 1,
    });
    sound.playClick();
    setSelectedUnitUid(null);
    syncHud();
  }, [syncHud]);

  const triggerBpBoost = useCallback(
    (cost: 1 | 3) => {
      const s = simRef.current;
      const unit = s.units.find((u) => u.uid === selectedUnitRef.current);
      if (!unit) return;
      if (s.bp < cost) {
        showBanner(`BP 不足（需要 ${cost} 点 BP）`);
        return;
      }

      s.bp -= cost;
      unit.boostTier = Math.max(unit.boostTier, cost);
      unit.boostTimer = cost === 3 ? 8.5 : 6.0;
      sound.playBoost(cost);

      const def = HERO_MAP[unit.heroId];
      const stats = getUnitStats(unit);
      const awakened = stats.stars >= 4;

      s.shockwaves.push({
        x: unit.x,
        y: unit.y,
        radius: 12,
        maxRadius: cost === 3 ? 130 : 75,
        color: '#f5d27a',
        life: 0.5,
        maxLife: 0.5,
      });

      s.floatTexts.push({
        x: unit.x,
        y: unit.y - 42,
        vy: -26,
        text: cost === 3 ? `MAX BOOST · ${def.ultimate.name}!` : `BP 增幅!`,
        color: '#fef08a',
        life: 1.6,
        maxLife: 1.6,
        scale: cost === 3 ? 1.25 : 1.05,
      });

      // Immediate Ultimate Skill burst on MAX 3 BP!
      if (cost === 3) {
        s.hitStopFlash = 0.22;
        showBanner(`${def.name} 释放奥义【${def.ultimate.name}】!`);

        if (unit.heroId === 'cleric') {
          s.castleHp = Math.min(maxCastleHp, s.castleHp + 2);
          if (awakened) s.globalBuffTimer = 6.5;
          s.floatTexts.push({
            x: CANVAS_W - 80,
            y: 120,
            vy: -22,
            text: '城防回复 +2!',
            color: '#4ade80',
            life: 1.6,
            maxLife: 1.6,
            scale: 1.15,
          });
        } else if (unit.heroId === 'merchant') {
          s.bp = Math.min(5, s.bp + 1);
          s.gold += 35;
        }

        // Fire ultimate projectiles/effects at enemies in range (or global for Cleric/Starseer/Merchant)
        const isGlobal =
          unit.heroId === 'cleric' ||
          unit.heroId === 'starseer' ||
          unit.heroId === 'merchant';
        const ultRange = isGlobal
          ? 1200
          : stats.range * (unit.heroId === 'warrior' && awakened ? 1.7 : 1.45);
        const targets = s.enemies
          .filter((e) => Math.hypot(e.x - unit.x, e.y - unit.y) <= ultRange)
          .slice(0, isGlobal ? 12 : 7);

        for (const t of targets) {
          s.projectiles.push({
            id: `ult_${Date.now()}_${Math.random()}`,
            x: unit.heroId === 'starseer' ? t.x - 40 : unit.x,
            y: unit.heroId === 'starseer' ? t.y - 160 : unit.y - 14,
            targetId: t.id,
            targetX: t.x,
            targetY: t.y,
            speed: 540,
            damage: Math.round(stats.atk * (unit.heroId === 'starseer' ? 2.5 : 2.1)),
            elements: def.elements,
            breakPower: stats.breakPower + (awakened ? 1 : 0),
            splashRadius: Math.max(64, stats.splashRadius),
            color: def.accentColor,
            kind:
              unit.heroId === 'starseer'
                ? 'meteor'
                : unit.heroId === 'cleric'
                ? 'light'
                : unit.heroId === 'merchant'
                ? 'lightning'
                : unit.heroId === 'hunter'
                ? 'arrow'
                : 'fire',
            sourceUid: unit.uid,
            isCrit: unit.heroId === 'hunter' && awakened ? true : true,
            applyChill: unit.heroId === 'apothecary' || (unit.heroId === 'scholar' && awakened),
            applyPoison: unit.heroId === 'apothecary',
            stealGold: unit.heroId === 'thief',
            breakDmgBonus: stats.breakDmgBonus + (unit.heroId === 'starseer' && awakened ? 0.6 : 0.2),
            bossDmgMult: stats.bossDmgMult,
            isUltimate: true,
          });
        }
      }

      syncHud();
    },
    [getUnitStats, maxCastleHp, showBanner, syncHud]
  );

  // Keyboard shortcuts (1-6 deck, Space pause, B boost)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (summaryResult) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key >= '1' && e.key <= '6') {
        const idx = Number(e.key) - 1;
        const heroId = saveData.deck[idx];
        if (heroId) {
          setSelectedDeckHeroId(heroId);
          setSelectedUnitUid(null);
        }
      } else if (e.key.toLowerCase() === 'b' && selectedUnitRef.current) {
        triggerBpBoost(simRef.current.bp >= 3 ? 3 : 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [saveData.deck, summaryResult, triggerBpBoost]);

  // Main 60FPS Game Loop + HD-2D Canvas Renderer
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;

    const applyHitToEnemy = (
      enemy: ActiveEnemy,
      proj: Projectile,
      unit: DeployedUnit | undefined,
      isSplash = false
    ) => {
      const s = simRef.current;
      const hitWeak = proj.elements.some((el) => enemy.weaknesses.includes(el));
      let dmg = proj.damage * (isSplash ? 0.72 : 1);

      if (proj.isCrit) {
        const isHunter2Star =
          unit?.heroId === 'hunter' && (saveData.ownedHeroes.hunter?.stars || 1) >= 2;
        dmg *= isHunter2Star ? 1.95 : 1.5;
      }

      if (enemy.isBoss) {
        dmg *= proj.bossDmgMult;
      }
      if (enemy.armorBreakTimer > 0) {
        dmg *= 1.4;
      }

      let triggeredBreak = false;
      if (hitWeak && enemy.breakTimer <= 0) {
        const beforeShield = enemy.shield;
        enemy.shield = Math.max(0, enemy.shield - proj.breakPower);
        if (beforeShield > 0 && enemy.shield === 0) {
          triggeredBreak = true;
          const extraBreakTime =
            (synergyIds.includes('iron_vanguard') ? 0.8 : 0) +
            (unit?.heroId === 'apothecary' && (saveData.ownedHeroes.apothecary?.stars || 1) >= 4
              ? 1.0
              : 0);
          enemy.breakTimer = 3.2 + extraBreakTime;
          s.breaks += 1;
          s.hitStopFlash = 0.14;
          sound.playBreak();

          // Dramatic BREAK! shatter particles & shockwave
          s.shockwaves.push({
            x: enemy.x,
            y: enemy.y,
            radius: 6,
            maxRadius: 68,
            color: '#f5d27a',
            life: 0.45,
            maxLife: 0.45,
          });
          for (let i = 0; i < 16; i++) {
            const ang = (Math.PI * 2 * i) / 16 + Math.random() * 0.2;
            const spd = 65 + Math.random() * 85;
            s.particles.push({
              x: enemy.x,
              y: enemy.y - 8,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 20,
              life: 0.55,
              maxLife: 0.55,
              size: 4,
              color: i % 2 === 0 ? '#fde047' : '#7dd3fc',
            });
          }
          s.floatTexts.push({
            x: enemy.x,
            y: enemy.y - 36,
            vy: -32,
            text: 'BREAK!',
            color: '#fde047',
            life: 1.25,
            maxLife: 1.25,
            scale: 1.35,
          });

          // Warrior 2★ Passive: bonus 160% cleave on Break!
          if (
            unit?.heroId === 'warrior' &&
            (saveData.ownedHeroes.warrior?.stars || 1) >= 2
          ) {
            dmg *= 2.2;
          }
        } else if (beforeShield > 0) {
          sound.playShieldCrack();
          if (!isSplash) {
            s.floatTexts.push({
              x: enemy.x + (Math.random() - 0.5) * 14,
              y: enemy.y - 28,
              vy: -24,
              text: 'WEAK',
              color: '#7dd3fc',
              life: 0.65,
              maxLife: 0.65,
              scale: 0.88,
            });
          }
        }
      }

      // Break vulnerability 2.0x!
      if (enemy.breakTimer > 0) {
        dmg *= 2.0 + proj.breakDmgBonus;
      }

      if (proj.applyChill) {
        enemy.slowTimer = Math.max(enemy.slowTimer, 2.4);
        enemy.slowFactor = 0.64;
      }
      if (proj.applyPoison) {
        enemy.poisonTimer = Math.max(enemy.poisonTimer, 4.0);
        enemy.poisonDps = Math.max(enemy.poisonDps, Math.round(proj.damage * 0.34));
      }
      if (
        unit?.heroId === 'runelord' &&
        proj.isUltimate &&
        (saveData.ownedHeroes.runelord?.stars || 1) >= 4
      ) {
        enemy.armorBreakTimer = 5.0;
      }
      if (proj.stealGold && !isSplash && Math.random() < 0.45) {
        s.gold += 3;
      }

      // Thief 4★ execute low-HP normal mobs on ultimate
      if (
        proj.isUltimate &&
        unit?.heroId === 'thief' &&
        !enemy.isBoss &&
        enemy.hp / enemy.maxHp <= 0.22 &&
        (saveData.ownedHeroes.thief?.stars || 1) >= 4
      ) {
        dmg = enemy.hp + 10;
        s.bp = Math.min(5, s.bp + 1);
      }

      const finalDmg = Math.max(1, Math.round(dmg));
      enemy.hp -= finalDmg;
      enemy.hitFlash = 0.14;
      if (unit) unit.totalDamage += finalDmg;

      if (!isSplash || triggeredBreak) {
        s.floatTexts.push({
          x: enemy.x + (Math.random() - 0.5) * 16,
          y: enemy.y - 16,
          vy: -30,
          text: `${finalDmg}${proj.isCrit ? '!' : ''}`,
          color:
            enemy.breakTimer > 0
              ? '#fde047'
              : proj.isCrit
              ? '#fb923c'
              : '#f8fafc',
          life: 0.72,
          maxLife: 0.72,
          scale: proj.isCrit || enemy.breakTimer > 0 ? 1.08 : 0.9,
        });
      }

      if (enemy.hp <= 0) {
        s.kills += 1;
        s.gold += enemy.goldDrop;
        if (unit) {
          unit.kills += 1;
          const uStats = getUnitStats(unit);
          if (uStats.hasBpOnKill && s.bp < 5) {
            s.bpCharge += 0.18;
          }
        }
        for (let i = 0; i < 10; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 30 + Math.random() * 60;
          s.particles.push({
            x: enemy.x,
            y: enemy.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0.45,
            maxLife: 0.45,
            size: 3,
            color: enemy.isBoss ? '#f5d27a' : '#e2e8f0',
          });
        }
        s.floatTexts.push({
          x: enemy.x,
          y: enemy.y - 26,
          vy: -22,
          text: `+${enemy.goldDrop}G`,
          color: '#f5d27a',
          life: 0.95,
          maxLife: 0.95,
          scale: 0.9,
        });
      }
    };

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const s = simRef.current;

      if (!pausedRef.current && !s.ended) {
        const dt = rawDt * speedRef.current;
        s.clock += dt;
        if (s.hitStopFlash > 0) s.hitStopFlash = Math.max(0, s.hitStopFlash - rawDt);
        if (s.globalBuffTimer > 0) s.globalBuffTimer = Math.max(0, s.globalBuffTimer - dt);

        // BP auto charge during active waves
        if (s.waveActive && s.bp < 5) {
          const bpRate = synergyIds.includes('starlight_covenant') ? 0.175 : 0.14;
          s.bpCharge += dt * bpRate;
          if (s.bpCharge >= 1) {
            s.bpCharge -= 1;
            s.bp = Math.min(5, s.bp + 1);
          }
        }

        // Wave countdown & spawning
        if (!s.waveActive) {
          if (s.waveIndex < stage.waves.length - 1) {
            s.waveCountdown -= dt;
            if (s.waveCountdown <= 0) {
              startNextWave(false);
            }
          }
        } else {
          s.waveElapsed += dt;
          while (s.spawnQueue.length > 0 && s.spawnQueue[0].time <= s.waveElapsed) {
            const entry = s.spawnQueue.shift()!;
            const def = ENEMIES[entry.enemyId];
            if (def) {
              const startPt = pathPixelPoints[0];
              s.enemies.push({
                id: `en_${Date.now()}_${Math.random()}`,
                defId: def.id,
                name: def.name,
                spriteId: def.spriteId,
                x: startPt.x - 18,
                y: startPt.y,
                pathIndex: 1,
                hp: def.maxHp,
                maxHp: def.maxHp,
                baseSpeed: def.speed,
                shield: def.shieldCount,
                maxShield: def.shieldCount,
                weaknesses: [...def.weaknesses],
                goldDrop: def.goldDrop,
                castleDamage: def.castleDamage,
                isBoss: Boolean(def.isBoss),
                scale: def.scale || 1,
                breakTimer: 0,
                slowTimer: 0,
                slowFactor: 1,
                poisonTimer: 0,
                poisonDps: 0,
                armorBreakTimer: 0,
                hitFlash: 0,
                walkPhase: Math.random() * Math.PI * 2,
                facingLeft: false,
                progress: 0,
              });
            }
          }

          // Check wave completion
          if (s.spawnQueue.length === 0 && s.enemies.length === 0) {
            const finishedWave = stage.waves[s.waveIndex];
            const caravanMult = synergyIds.includes('guild_caravan') ? 1.15 : 1;
            let bonusGold = Math.round(finishedWave.clearGoldBonus * caravanMult);
            if (s.units.some((u) => u.heroId === 'merchant')) {
              bonusGold += 35;
            }
            s.gold += bonusGold;

            // Cleric 2★ wave clear castle heal
            if (
              s.units.some((u) => u.heroId === 'cleric') &&
              (saveData.ownedHeroes.cleric?.stars || 1) >= 2 &&
              s.castleHp < maxCastleHp
            ) {
              s.castleHp = Math.min(maxCastleHp, s.castleHp + 1);
            }

            s.waveActive = false;
            if (s.waveIndex >= stage.waves.length - 1) {
              finishBattle(true);
            } else {
              s.waveCountdown = 8;
              showBanner(`第 ${finishedWave.waveNumber} 波击退！获得波次军费 +${bonusGold}G`);
            }
          }
        }

        // Update enemies
        for (let i = s.enemies.length - 1; i >= 0; i--) {
          const e = s.enemies[i];
          if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
          if (e.armorBreakTimer > 0) e.armorBreakTimer = Math.max(0, e.armorBreakTimer - dt);

          // Poison DoT
          if (e.poisonTimer > 0) {
            e.poisonTimer -= dt;
            e.hp -= e.poisonDps * dt;
            if (e.hp <= 0) {
              s.kills += 1;
              s.gold += e.goldDrop;
              s.enemies.splice(i, 1);
              continue;
            }
          }

          if (e.slowTimer > 0) {
            e.slowTimer -= dt;
            if (e.slowTimer <= 0) e.slowFactor = 1;
          }

          if (e.breakTimer > 0) {
            e.breakTimer -= dt;
            if (e.breakTimer <= 0) {
              // Recover shield after Break (classic Octopath)
              e.shield = e.maxShield;
            }
            continue;
          }

          const targetPt = pathPixelPoints[e.pathIndex];
          if (!targetPt) {
            // Reached castle!
            s.castleHp = Math.max(0, s.castleHp - e.castleDamage);
            s.floatTexts.push({
              x: CANVAS_W - 70,
              y: e.y - 20,
              vy: -26,
              text: `城防 -${e.castleDamage}`,
              color: '#f87171',
              life: 1.2,
              maxLife: 1.2,
              scale: 1.15,
            });
            s.enemies.splice(i, 1);
            if (s.castleHp <= 0) {
              finishBattle(false);
            }
            continue;
          }

          const dx = targetPt.x - e.x;
          const dy = targetPt.y - e.y;
          const dist = Math.hypot(dx, dy);
          const step = e.baseSpeed * e.slowFactor * dt;
          e.walkPhase += dt * 9 * e.slowFactor;
          if (Math.abs(dx) > 1) e.facingLeft = dx < 0;

          if (dist <= step) {
            e.x = targetPt.x;
            e.y = targetPt.y;
            e.progress += dist;
            e.pathIndex += 1;
          } else {
            e.x += (dx / dist) * step;
            e.y += (dy / dist) * step;
            e.progress += step;
          }
        }

        // Update deployed units & attacks
        for (const u of s.units) {
          if (u.attackAnim > 0) u.attackAnim = Math.max(0, u.attackAnim - dt * 4.5);
          if (u.boostTimer > 0) {
            u.boostTimer = Math.max(0, u.boostTimer - dt);
            if (u.boostTimer <= 0) u.boostTier = 0;
          }

          const stats = getUnitStats(u);
          const def = HERO_MAP[u.heroId];
          u.attackTimer -= dt;

          if (u.attackTimer <= 0 && s.enemies.length > 0) {
            // Find best target in range
            const inRange = s.enemies.filter(
              (e) => Math.hypot(e.x - u.x, e.y - u.y) <= stats.range
            );
            if (inRange.length > 0) {
              // Smart targeting: Hunter prefers Boss/lowest shield; others prefer enemy closest to castle (highest progress)
              inRange.sort((a, b) => {
                if (u.heroId === 'hunter') {
                  if (a.isBoss !== b.isBoss) return a.isBoss ? -1 : 1;
                  return b.progress - a.progress;
                }
                return b.progress - a.progress;
              });

              const primary = inRange[0];
              u.facingLeft = primary.x < u.x;
              u.attackAnim = 1;
              u.attackTimer = 1 / stats.speed;

              const isCrit = Math.random() < stats.critChance;
              const isChilling =
                stats.hasChill || u.heroId === 'apothecary' || u.heroId === 'cleric';
              const isPoison = u.heroId === 'apothecary';
              const isGoldHit = stats.hasGoldOnHit || u.heroId === 'thief';

              if (def.attackPattern === 'cleave') {
                sound.playSword();
                // Instant melee/rune cleave arc
                const cleaveR = Math.max(66, stats.splashRadius);
                s.shockwaves.push({
                  x: primary.x,
                  y: primary.y,
                  radius: 10,
                  maxRadius: cleaveR,
                  color: def.accentColor,
                  life: 0.25,
                  maxLife: 0.25,
                });
                const fakeProj: Projectile = {
                  id: 'cleave',
                  x: primary.x,
                  y: primary.y,
                  targetId: primary.id,
                  targetX: primary.x,
                  targetY: primary.y,
                  speed: 0,
                  damage: stats.atk,
                  elements: def.elements,
                  breakPower: stats.breakPower,
                  splashRadius: cleaveR,
                  color: def.accentColor,
                  kind: 'slash',
                  sourceUid: u.uid,
                  isCrit,
                  applyChill: isChilling,
                  applyPoison: isPoison,
                  stealGold: isGoldHit,
                  breakDmgBonus: stats.breakDmgBonus,
                  bossDmgMult: stats.bossDmgMult,
                };
                for (let k = s.enemies.length - 1; k >= 0; k--) {
                  const en = s.enemies[k];
                  if (Math.hypot(en.x - primary.x, en.y - primary.y) <= cleaveR) {
                    applyHitToEnemy(en, fakeProj, u, en.id !== primary.id);
                    if (en.hp <= 0) s.enemies.splice(k, 1);
                  }
                }
              } else if (def.attackPattern === 'chain') {
                // Merchant chain lightning
                sound.playMagic();
                const maxChains = stats.stars >= 4 ? 5 : 3;
                const chainTargets = inRange.slice(0, maxChains);
                chainTargets.forEach((ct, idx) => {
                  s.projectiles.push({
                    id: `p_${Date.now()}_${Math.random()}`,
                    x: idx === 0 ? u.x : chainTargets[idx - 1].x,
                    y: idx === 0 ? u.y - 12 : chainTargets[idx - 1].y,
                    targetId: ct.id,
                    targetX: ct.x,
                    targetY: ct.y,
                    speed: 620,
                    damage: Math.round(stats.atk * (idx === 0 ? 1 : 0.78)),
                    elements: def.elements,
                    breakPower: stats.breakPower,
                    splashRadius: 0,
                    color: '#fde047',
                    kind: 'lightning',
                    sourceUid: u.uid,
                    isCrit: idx === 0 && isCrit,
                    applyChill: isChilling,
                    applyPoison: false,
                    stealGold: isGoldHit,
                    breakDmgBonus: stats.breakDmgBonus,
                    bossDmgMult: stats.bossDmgMult,
                  });
                });
              } else {
                if (def.attackPattern === 'sniper' || def.attackPattern === 'rapid_steal') {
                  sound.playArrow();
                } else {
                  sound.playMagic();
                }
                const kind: Projectile['kind'] =
                  def.attackPattern === 'sniper'
                    ? 'arrow'
                    : def.attackPattern === 'meteor'
                    ? 'meteor'
                    : def.attackPattern === 'beam_slow'
                    ? 'light'
                    : def.attackPattern === 'poison_ice'
                    ? 'ice'
                    : def.attackPattern === 'aura_dance' || def.attackPattern === 'rapid_steal'
                    ? 'dark'
                    : 'fire';

                s.projectiles.push({
                  id: `p_${Date.now()}_${Math.random()}`,
                  x: kind === 'meteor' ? primary.x - 36 : u.x,
                  y: kind === 'meteor' ? primary.y - 140 : u.y - 12,
                  targetId: primary.id,
                  targetX: primary.x,
                  targetY: primary.y,
                  speed: kind === 'arrow' ? 560 : 420,
                  damage: stats.atk,
                  elements: def.elements,
                  breakPower: stats.breakPower,
                  splashRadius: stats.splashRadius,
                  color: def.accentColor,
                  kind,
                  sourceUid: u.uid,
                  isCrit,
                  applyChill: isChilling,
                  applyPoison: isPoison,
                  stealGold: isGoldHit,
                  breakDmgBonus: stats.breakDmgBonus,
                  bossDmgMult: stats.bossDmgMult,
                });
              }
            }
          }
        }

        // Update projectiles
        for (let i = s.projectiles.length - 1; i >= 0; i--) {
          const p = s.projectiles[i];
          const target = s.enemies.find((e) => e.id === p.targetId);
          if (target) {
            p.targetX = target.x;
            p.targetY = target.y;
          }
          const dx = p.targetX - p.x;
          const dy = p.targetY - p.y;
          const dist = Math.hypot(dx, dy);
          const step = p.speed * dt;

          // Trail particles
          if (Math.random() < 0.6) {
            s.particles.push({
              x: p.x,
              y: p.y,
              vx: (Math.random() - 0.5) * 18,
              vy: (Math.random() - 0.5) * 18,
              life: 0.22,
              maxLife: 0.22,
              size: p.kind === 'meteor' ? 4 : 2.5,
              color: p.color,
            });
          }

          if (dist <= step + 8) {
            const sourceUnit = s.units.find((u) => u.uid === p.sourceUid);
            if (p.splashRadius > 0) {
              s.shockwaves.push({
                x: p.targetX,
                y: p.targetY,
                radius: 8,
                maxRadius: p.splashRadius,
                color: p.color,
                life: 0.28,
                maxLife: 0.28,
              });
              for (let k = s.enemies.length - 1; k >= 0; k--) {
                const en = s.enemies[k];
                if (Math.hypot(en.x - p.targetX, en.y - p.targetY) <= p.splashRadius) {
                  applyHitToEnemy(en, p, sourceUnit, en.id !== p.targetId);
                  if (en.hp <= 0) s.enemies.splice(k, 1);
                }
              }
            } else if (target) {
              applyHitToEnemy(target, p, sourceUnit, false);
              if (target.hp <= 0) {
                const idx = s.enemies.findIndex((e) => e.id === target.id);
                if (idx !== -1) s.enemies.splice(idx, 1);
              }
            }
            s.projectiles.splice(i, 1);
          } else {
            p.x += (dx / dist) * step;
            p.y += (dy / dist) * step;
          }
        }

        // Update particles, shockwaves, floatTexts, ambient motes
        for (let i = s.particles.length - 1; i >= 0; i--) {
          const pt = s.particles[i];
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.life -= dt;
          if (pt.life <= 0) s.particles.splice(i, 1);
        }
        for (let i = s.shockwaves.length - 1; i >= 0; i--) {
          const sw = s.shockwaves[i];
          sw.life -= dt;
          sw.radius = sw.maxRadius * (1 - sw.life / sw.maxLife);
          if (sw.life <= 0) s.shockwaves.splice(i, 1);
        }
        for (let i = s.floatTexts.length - 1; i >= 0; i--) {
          const ft = s.floatTexts[i];
          ft.y += ft.vy * dt;
          ft.life -= dt;
          if (ft.life <= 0) s.floatTexts.splice(i, 1);
        }
        for (const m of s.ambientMotes) {
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.phase += dt * 2.2;
          if (m.y < -10) {
            m.y = CANVAS_H + 10;
            m.x = Math.random() * CANVAS_W;
          }
          if (m.x < -10) m.x = CANVAS_W + 10;
          if (m.x > CANVAS_W + 10) m.x = -10;
        }
      }

      // Sync React HUD at ~12Hz to avoid React render overhead
      hudTimer += rawDt;
      if (hudTimer >= 0.085) {
        hudTimer = 0;
        syncHud();
      }

      // ========== RENDER HD-2D CANVAS ==========
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const pal = BIOME_PALETTES[stage.biome];
        ctx.imageSmoothingEnabled = false;

        // 1. Tiled Pixel Terrain
        for (let ty = 0; ty < ROWS; ty++) {
          for (let tx = 0; tx < COLS; tx++) {
            const isPath = pathTiles.has(`${tx},${ty}`);
            const x = tx * TILE;
            const y = ty * TILE;
            if (isPath) {
              ctx.fillStyle = pal.pathBorder;
              ctx.fillRect(x, y, TILE, TILE);
              ctx.fillStyle = pal.pathFill;
              ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 6);
              // Cobblestone pixel blocks
              ctx.fillStyle = pal.pathBrick;
              ctx.fillRect(x + 8, y + 10, 18, 10);
              ctx.fillRect(x + 32, y + 14, 16, 10);
              ctx.fillRect(x + 14, y + 34, 20, 10);
              ctx.fillRect(x + 38, y + 38, 12, 9);
            } else {
              ctx.fillStyle = (tx + ty) % 2 === 0 ? pal.groundA : pal.groundB;
              ctx.fillRect(x, y, TILE, TILE);
              // Subtle pixel grass/stone texture dots
              ctx.fillStyle = 'rgba(255,255,255,0.03)';
              if ((tx * 7 + ty * 13) % 3 === 0) {
                ctx.fillRect(x + 12, y + 18, 4, 4);
                ctx.fillRect(x + 40, y + 42, 4, 4);
              }
            }
          }
        }

        // 2. Biome Decorations (Trees, Ruins, Water, Banners)
        for (const dec of stage.decorations) {
          const x = dec.x * TILE;
          const y = dec.y * TILE;
          if (dec.kind === 'tree') {
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(x + 30, y + 50, 18, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#4a321f';
            ctx.fillRect(x + 25, y + 36, 10, 14);
            ctx.fillStyle = pal.treeShadow;
            ctx.fillRect(x + 10, y + 22, 40, 18);
            ctx.fillStyle = pal.treePrimary;
            ctx.fillRect(x + 14, y + 12, 32, 16);
            ctx.fillRect(x + 20, y + 4, 20, 10);
          } else if (dec.kind === 'water') {
            ctx.fillStyle = '#14324a';
            ctx.fillRect(x + 4, y + 8, TILE - 8, TILE - 16);
            ctx.fillStyle = '#255a7d';
            const shimmer = Math.sin(s.clock * 2.5 + dec.x) * 4;
            ctx.fillRect(x + 12 + shimmer, y + 20, 16, 4);
            ctx.fillRect(x + 26 - shimmer, y + 34, 14, 4);
          } else if (dec.kind === 'ruin') {
            ctx.fillStyle = '#2c2f3a';
            ctx.fillRect(x + 12, y + 16, 12, 34);
            ctx.fillRect(x + 34, y + 24, 12, 26);
            ctx.fillStyle = '#474c5c';
            ctx.fillRect(x + 10, y + 12, 16, 6);
          } else if (dec.kind === 'rock') {
            ctx.fillStyle = '#2c303b';
            ctx.fillRect(x + 14, y + 28, 30, 18);
            ctx.fillStyle = '#464d5e';
            ctx.fillRect(x + 18, y + 24, 20, 8);
          } else if (dec.kind === 'banner') {
            ctx.fillStyle = '#5c4632';
            ctx.fillRect(x + 28, y + 8, 4, 44);
            ctx.fillStyle = '#991b1b';
            ctx.fillRect(x + 16, y + 12, 28, 20);
            ctx.fillStyle = '#e5b95c';
            ctx.fillRect(x + 26, y + 18, 8, 8);
          }
        }

        // 3. Spawn Portal & Castle Gatehouse
        const startPt = pathPixelPoints[0];
        ctx.fillStyle = 'rgba(217, 70, 70, 0.25)';
        ctx.beginPath();
        ctx.arc(startPt.x - 10, startPt.y, 24 + Math.sin(s.clock * 4) * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f87171';
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('敌袭', startPt.x - 6, startPt.y + 4);

        const endPt = pathPixelPoints[pathPixelPoints.length - 1];
        // Pixel Watchtower Gatehouse
        ctx.fillStyle = '#1f2433';
        ctx.fillRect(endPt.x - 24, endPt.y - 28, 48, 56);
        ctx.fillStyle = '#363d52';
        ctx.fillRect(endPt.x - 20, endPt.y - 24, 40, 48);
        ctx.fillStyle = '#e5b95c';
        ctx.fillRect(endPt.x - 24, endPt.y - 28, 12, 8);
        ctx.fillRect(endPt.x - 6, endPt.y - 28, 12, 8);
        ctx.fillRect(endPt.x + 12, endPt.y - 28, 12, 8);
        ctx.fillStyle = '#0f121a';
        ctx.fillRect(endPt.x - 10, endPt.y - 4, 20, 28);
        ctx.fillStyle = '#f5d27a';
        ctx.fillRect(endPt.x - 16, endPt.y - 16, 6, 8);
        ctx.fillRect(endPt.x + 10, endPt.y - 16, 6, 8);

        // 4. Watchtower Build Pads
        stage.buildPads.forEach((pad, idx) => {
          const cx = pad.x * TILE + TILE / 2;
          const cy = pad.y * TILE + TILE / 2;
          const occupied = s.units.some((u) => u.padIndex === idx);
          const isHover = s.hoverPadIndex === idx;
          const placing = Boolean(selectedDeckRef.current) && !occupied;

          // Stone watchtower pedestal
          ctx.fillStyle = 'rgba(0,0,0,0.42)';
          ctx.fillRect(pad.x * TILE + 8, pad.y * TILE + 12, TILE - 16, TILE - 16);
          ctx.fillStyle = occupied ? '#2c3142' : '#242938';
          ctx.fillRect(pad.x * TILE + 10, pad.y * TILE + 10, TILE - 20, TILE - 20);

          ctx.strokeStyle =
            isHover && placing
              ? '#f5d27a'
              : placing
              ? `rgba(229, 185, 92, ${0.45 + Math.sin(s.clock * 4) * 0.25})`
              : 'rgba(200, 164, 93, 0.24)';
          ctx.lineWidth = isHover ? 2 : 1.5;
          ctx.strokeRect(pad.x * TILE + 11, pad.y * TILE + 11, TILE - 22, TILE - 22);

          if (!occupied) {
            ctx.fillStyle = placing ? '#f5d27a' : 'rgba(200, 164, 93, 0.45)';
            ctx.fillRect(cx - 4, cy - 1, 8, 2);
            ctx.fillRect(cx - 1, cy - 4, 2, 8);
          }

          // Hover placement range preview
          if (isHover && placing && selectedDeckRef.current) {
            const owned = saveData.ownedHeroes[selectedDeckRef.current];
            const previewStats = getHeroCombatStats(
              selectedDeckRef.current,
              owned,
              synergyIds
            );
            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, previewStats.range, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(229, 185, 92, 0.08)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(229, 185, 92, 0.55)';
            ctx.setLineDash([6, 4]);
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.restore();
          }
        });

        // 5. Selected Unit Range Ring & Dancer Aura Links
        for (const u of s.units) {
          if (u.heroId === 'dancer') {
            const dStats = getUnitStats(u);
            ctx.save();
            ctx.beginPath();
            ctx.arc(u.x, u.y, dStats.range, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(244, 114, 182, 0.22)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.restore();
          }
          if (u.uid === selectedUnitRef.current) {
            const uStats = getUnitStats(u);
            ctx.save();
            ctx.beginPath();
            ctx.arc(u.x, u.y, uStats.range, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(229, 185, 92, 0.09)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(229, 185, 92, 0.65)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.restore();
          }
        }

        // 6. Deployed Pixel Heroes
        for (const u of s.units) {
          const bob = Math.sin(s.clock * 4.2 + u.padIndex) * 2;
          const lungeX = u.attackAnim * (u.facingLeft ? -6 : 6);

          // BP Boost Golden Aura
          if (u.boostTimer > 0) {
            ctx.save();
            const auraR = 26 + Math.sin(s.clock * 12) * 4;
            const grad = ctx.createRadialGradient(u.x, u.y, 4, u.x, u.y, auraR);
            grad.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
            grad.addColorStop(1, 'rgba(229, 185, 92, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(u.x, u.y, auraR, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.52)';
          ctx.beginPath();
          ctx.ellipse(u.x, u.y + 18, 16, 5, 0, 0, Math.PI * 2);
          ctx.fill();

          const sprite = getHeroSpriteCanvas(u.heroId, 3, u.facingLeft);
          ctx.drawImage(
            sprite,
            Math.round(u.x - sprite.width / 2 + lungeX),
            Math.round(u.y - sprite.height / 2 - 4 + bob)
          );

          // Field Level gold pips
          for (let lv = 0; lv < u.fieldLevel; lv++) {
            ctx.fillStyle = '#f5d27a';
            ctx.fillRect(u.x - 10 + lv * 8, u.y + 20, 5, 3);
          }
        }

        // 7. Animated Pixel Enemies + Octopath Shield & Weakness HUD
        const sortedEnemies = [...s.enemies].sort((a, b) => a.y - b.y);
        for (const e of sortedEnemies) {
          const hop = e.breakTimer > 0 ? 0 : Math.abs(Math.sin(e.walkPhase)) * 4;
          const spriteScale = Math.round(3 * e.scale);
          const sprite = getEnemySpriteCanvas(e.spriteId, spriteScale, e.facingLeft);

          // Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.beginPath();
          ctx.ellipse(e.x, e.y + 16 * e.scale, 15 * e.scale, 5 * e.scale, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          if (e.breakTimer > 0) {
            ctx.globalAlpha = 0.85;
          }
          ctx.drawImage(
            sprite,
            Math.round(e.x - sprite.width / 2),
            Math.round(e.y - sprite.height / 2 - hop)
          );
          if (e.hitFlash > 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.fillRect(
              Math.round(e.x - sprite.width / 2),
              Math.round(e.y - sprite.height / 2 - hop),
              sprite.width,
              sprite.height
            );
          }
          ctx.restore();

          // Status tint indicators
          if (e.slowTimer > 0) {
            ctx.strokeStyle = '#7dd3fc';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(e.x, e.y + 12, 13 * e.scale, 0, Math.PI * 2);
            ctx.stroke();
          }

          // HP Bar
          const barW = e.isBoss ? 58 : 36;
          const barY = e.y - sprite.height / 2 - 14;
          ctx.fillStyle = 'rgba(10, 12, 18, 0.85)';
          ctx.fillRect(e.x - barW / 2 - 1, barY - 1, barW + 2, 6);
          ctx.fillStyle = e.breakTimer > 0 ? '#f59e0b' : e.isBoss ? '#ef4444' : '#dc2626';
          ctx.fillRect(e.x - barW / 2, barY, Math.max(0, (e.hp / e.maxHp) * barW), 4);

          // Octopath Shield Crest + Weakness Badges above HP bar
          if (e.breakTimer > 0) {
            ctx.fillStyle = '#fde047';
            ctx.font = 'bold 10px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`破防 ${e.breakTimer.toFixed(1)}s`, e.x, barY - 5);
          } else {
            // Blue Shield Box
            const sx = e.x - barW / 2 - 15;
            const sy = barY - 6;
            ctx.fillStyle = '#0f294a';
            ctx.fillRect(sx, sy, 13, 13);
            ctx.strokeStyle = '#60a5fa';
            ctx.lineWidth = 1;
            ctx.strokeRect(sx, sy, 13, 13);
            ctx.fillStyle = '#e0f2fe';
            ctx.font = 'bold 9px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(String(e.shield), sx + 6.5, sy + 10);

            // Weakness mini squares
            const totalW = e.weaknesses.length * 12;
            const startWx = e.x - totalW / 2 + 4;
            e.weaknesses.forEach((w, wi) => {
              const meta = ELEMENT_META[w];
              const wx = startWx + wi * 12;
              const wy = barY - 13;
              ctx.fillStyle = meta.bg;
              ctx.fillRect(wx, wy, 11, 11);
              ctx.fillStyle = meta.color;
              ctx.font = 'bold 8px "Noto Serif SC", serif';
              ctx.textAlign = 'center';
              ctx.fillText(meta.short, wx + 5.5, wy + 9);
            });
          }
        }

        // 8. Projectiles & Shockwaves & Particles
        for (const sw of s.shockwaves) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife) * 0.75;
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        for (const p of s.projectiles) {
          ctx.save();
          ctx.fillStyle = p.color;
          if (p.kind === 'meteor') {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fffbeb';
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === 'lightning') {
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(
              (p.x + p.targetX) / 2 + (Math.random() - 0.5) * 14,
              (p.y + p.targetY) / 2 + (Math.random() - 0.5) * 14
            );
            ctx.lineTo(p.targetX, p.targetY);
            ctx.stroke();
          } else {
            ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
          }
          ctx.restore();
        }

        for (const pt of s.particles) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
          ctx.restore();
        }

        // 9. HD-2D Dynamic Lantern Torch Blooms + Sunbeams + Ambient Motes
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const torch of stage.torches) {
          const tx = torch.x * TILE + TILE / 2;
          const ty = torch.y * TILE + TILE / 2;
          const flicker = Math.sin(s.clock * 7 + torch.x * 3) * 6;
          const grad = ctx.createRadialGradient(tx, ty, 3, tx, ty, 78 + flicker);
          grad.addColorStop(0, 'rgba(255, 198, 102, 0.36)');
          grad.addColorStop(0.45, 'rgba(245, 145, 55, 0.14)');
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(tx, ty, 78 + flicker, 0, Math.PI * 2);
          ctx.fill();

          // Torch pixel flame
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(tx - 2, ty - 4, 4, 5);
        }

        // Slanted HD-2D sunbeams
        ctx.fillStyle = pal.sunbeamColor;
        ctx.beginPath();
        ctx.moveTo(120, 0);
        ctx.lineTo(290, 0);
        ctx.lineTo(130, CANVAS_H);
        ctx.lineTo(-40, CANVAS_H);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(560, 0);
        ctx.lineTo(740, 0);
        ctx.lineTo(560, CANVAS_H);
        ctx.lineTo(380, CANVAS_H);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Ambient floating fireflies / snow / embers
        for (const m of s.ambientMotes) {
          const alpha = 0.25 + (Math.sin(m.phase) * 0.5 + 0.5) * 0.55;
          ctx.fillStyle = pal.moteColor;
          ctx.globalAlpha = alpha;
          ctx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
        }
        ctx.globalAlpha = 1;

        // Subtle HD-2D Tilt-Shift Top & Bottom Depth Vignette
        const topVig = ctx.createLinearGradient(0, 0, 0, 68);
        topVig.addColorStop(0, 'rgba(7, 9, 14, 0.62)');
        topVig.addColorStop(1, 'rgba(7, 9, 14, 0)');
        ctx.fillStyle = topVig;
        ctx.fillRect(0, 0, CANVAS_W, 68);

        const botVig = ctx.createLinearGradient(0, CANVAS_H - 68, 0, CANVAS_H);
        botVig.addColorStop(0, 'rgba(7, 9, 14, 0)');
        botVig.addColorStop(1, 'rgba(7, 9, 14, 0.65)');
        ctx.fillStyle = botVig;
        ctx.fillRect(0, CANVAS_H - 68, CANVAS_W, 68);

        // Hit-stop / Ultimate flash
        if (s.hitStopFlash > 0) {
          ctx.fillStyle = `rgba(254, 240, 138, ${s.hitStopFlash * 0.55})`;
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        }

        // 10. Floating Combat Text (Damage, BREAK!, Gold)
        for (const ft of s.floatTexts) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
          ctx.font = `bold ${Math.round(13 * ft.scale)}px "JetBrains Mono", "Noto Serif SC", sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#07090e';
          ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x, ft.y);
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    finishBattle,
    getUnitStats,
    maxCastleHp,
    pathPixelPoints,
    pathTiles,
    saveData.ownedHeroes,
    showBanner,
    stage,
    startNextWave,
    syncHud,
    synergyIds,
  ]);

  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getCanvasCoords(e);
    if (!pos) return;
    const padIdx = stage.buildPads.findIndex((p) => {
      const c = tileCenter(p);
      return Math.hypot(c.x - pos.x, c.y - pos.y) <= TILE * 0.52;
    });
    simRef.current.hoverPadIndex = padIdx !== -1 ? padIdx : null;
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getCanvasCoords(e);
    if (!pos) return;
    const padIdx = stage.buildPads.findIndex((p) => {
      const c = tileCenter(p);
      return Math.hypot(c.x - pos.x, c.y - pos.y) <= TILE * 0.54;
    });
    if (padIdx !== -1) {
      handlePlaceHero(padIdx);
    } else {
      setSelectedUnitUid(null);
    }
  };

  const selectedUnitDef = selectedUnitSnapshot
    ? HERO_MAP[selectedUnitSnapshot.heroId]
    : null;
  const selectedUnitStats = selectedUnitSnapshot
    ? getUnitStats(selectedUnitSnapshot)
    : null;

  return (
    <div className="min-h-screen bg-[#0c0e14] text-[#ede7d9] flex flex-col">
      {/* Top Unobtrusive Battle HUD Strip */}
      <header className="w-full border-b border-[#c8a45d]/25 bg-[#12151f]/95 px-4 lg:px-6 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <h1 className="text-base font-bold text-[#f5e6c4] whitespace-nowrap truncate">
            {stage.name}
          </h1>
          <div className="hidden md:flex items-center gap-3 text-xs text-[#b8b0a0] font-num">
            <span>
              波次 {Math.max(1, waveIndex + 1)}/{stage.waves.length}
            </span>
            <span aria-hidden="true">·</span>
            <span>击破 {statsCounter.kills}</span>
            <span aria-hidden="true">·</span>
            <span>破防 {statsCounter.breaks}</span>
          </div>
        </div>

        {/* Core Battle Meters: Castle HP, Gold, Octopath BP Diamonds */}
        <div className="flex items-center gap-5 shrink-0">
          <div className="flex items-center gap-1.5 text-sm font-num">
            <Heart className="w-4 h-4 text-[#ef4444]" />
            <span className="font-semibold text-[#fca5a5]">
              {castleHp}/{maxCastleHp}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-sm font-num">
            <span className="text-[#e5b95c] font-semibold">{gold} G</span>
          </div>

          {/* BP Diamonds Gauge */}
          <div className="flex items-center gap-2 border-l border-[#c8a45d]/25 pl-4">
            <span className="text-xs font-cinzel font-semibold text-[#e5b95c] tracking-wider">
              BP
            </span>
            <div className="flex items-center gap-1">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className={`w-3.5 h-3.5 rotate-45 border transition-colors ${
                    idx < bp
                      ? 'bg-[#f5d27a] border-[#fef08a] shadow-[0_0_8px_rgba(245,210,122,0.75)]'
                      : 'bg-[#1a1e2c] border-[#c8a45d]/40'
                  }`}
                />
              ))}
            </div>
            <div className="w-10 h-1.5 bg-[#1b202e] overflow-hidden hidden sm:block">
              <div
                className="h-full bg-[#e5b95c] transition-all duration-100"
                style={{ width: `${Math.min(100, bpCharge * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {!simRef.current.waveActive && waveIndex < stage.waves.length - 1 && !summaryResult && (
            <button
              onClick={() => startNextWave(true)}
              className="px-3 py-1.5 text-xs font-semibold bg-[#c8a45d] text-[#11131a] hover:bg-[#dfb96c] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              提前迎战 ({waveCountdown}s)
            </button>
          )}

          <button
            onClick={() => setSpeedMult((m) => (m === 1 ? 2 : 1))}
            className={`px-2.5 py-1.5 text-xs font-num border transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 ${
              speedMult === 2
                ? 'border-[#e5b95c] bg-[#e5b95c]/15 text-[#f5d27a]'
                : 'border-[#c8a45d]/30 bg-[#181c28] text-[#cbd5e1] hover:border-[#c8a45d]/60'
            }`}
            title="切换战斗倍速"
          >
            <FastForward className="w-3.5 h-3.5" />
            {speedMult}x
          </button>

          <button
            onClick={() => setPaused((p) => !p)}
            className="p-1.5 border border-[#c8a45d]/30 bg-[#181c28] text-[#ede7d9] hover:border-[#c8a45d]/70 transition-colors cursor-pointer"
            title={paused ? '继续 (Space)' : '暂停 (Space)'}
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>

          <button
            onClick={onToggleSound}
            className="p-1.5 border border-[#c8a45d]/30 bg-[#181c28] text-[#ede7d9] hover:border-[#c8a45d]/70 transition-colors cursor-pointer"
            title="切换音效"
          >
            {saveData.soundEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#94a3b8]" />
            )}
          </button>

          <button
            onClick={onRetreat}
            className="px-3 py-1.5 text-xs border border-[#ef4444]/40 bg-[#2a1519] text-[#fca5a5] hover:bg-[#3c1b20] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            撤退
          </button>
        </div>
      </header>

      {/* Main Battle Arena + Side Tactical Inspector */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 py-4 grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-4 items-start">
        {/* Left: HD-2D Canvas Stage + Bottom 6-Card Deck Dock */}
        <div className="flex flex-col gap-3 min-w-0">
          <div className="relative octo-panel p-1.5">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              onMouseMove={handleCanvasMove}
              onMouseLeave={() => {
                simRef.current.hoverPadIndex = null;
              }}
              onClick={handleCanvasClick}
              className="w-full h-auto block cursor-crosshair pixelated bg-[#0c0e14]"
            />

            {/* Transient Tactical Wave Banner */}
            {battleBanner && !summaryResult && (
              <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 px-5 py-2 bg-[#0d1018]/90 border border-[#c8a45d]/55 text-sm font-semibold text-[#f5e6c4] tracking-wide whitespace-nowrap shadow-xl">
                {battleBanner}
              </div>
            )}

            {/* Pause Overlay */}
            {paused && !summaryResult && (
              <div className="absolute inset-0 bg-[#080a10]/65 flex flex-col items-center justify-center gap-4">
                <p className="text-2xl font-bold text-[#f5e6c4] tracking-widest">战局暂停</p>
                <button
                  onClick={() => setPaused(false)}
                  className="px-6 py-2.5 bg-[#c8a45d] text-[#11131a] font-semibold text-sm hover:bg-[#dfb96c] transition-colors cursor-pointer"
                >
                  继续守望
                </button>
              </div>
            )}
          </div>

          {/* Bottom 6-Card Deployment Hand */}
          <section className="octo-panel p-3">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-3 text-xs text-[#b8b0a0]">
                <span className="font-semibold text-[#f5e6c4]">旅人编队手牌</span>
                <span aria-hidden="true">·</span>
                <span>点选卡牌后点击地图金框高台部署（快捷键 1–6）</span>
              </div>
              {activeSynergies.length > 0 && (
                <div className="hidden md:flex items-center gap-2 text-xs text-[#e5b95c]">
                  <span>已激活羁绊:</span>
                  {activeSynergies.map((syn, idx) => (
                    <React.Fragment key={syn.id}>
                      {idx > 0 && <span aria-hidden="true">·</span>}
                      <span>{syn.name}</span>
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {saveData.deck.map((heroId, idx) => {
                const def = HERO_MAP[heroId];
                const owned = saveData.ownedHeroes[heroId];
                if (!def || !owned) return null;
                const isDeployed = deployedHeroIds.includes(heroId);
                const isSelected = selectedDeckHeroId === heroId;
                const canAfford = gold >= def.deployCost;

                return (
                  <button
                    key={heroId}
                    onClick={() => {
                      if (isDeployed) {
                        const unit = simRef.current.units.find((u) => u.heroId === heroId);
                        if (unit) {
                          setSelectedUnitUid(unit.uid);
                          setSelectedDeckHeroId(null);
                          syncHud();
                        }
                      } else {
                        setSelectedDeckHeroId(isSelected ? null : heroId);
                        setSelectedUnitUid(null);
                        sound.playClick();
                      }
                    }}
                    className={`group relative text-left border transition-transform duration-150 cursor-pointer overflow-hidden ${
                      isSelected
                        ? 'border-[#f5d27a] -translate-y-1 shadow-[0_0_18px_rgba(229,185,92,0.35)]'
                        : isDeployed
                        ? 'border-[#4ade80]/50 opacity-85'
                        : canAfford
                        ? 'border-[#c8a45d]/30 hover:border-[#c8a45d]/75 hover:-translate-y-0.5'
                        : 'border-[#475569]/40 opacity-55'
                    } bg-[#141824]`}
                  >
                    <div className="h-20 relative">
                      <HeroPortrait heroId={heroId} className="w-full h-full" />
                      <span className="absolute top-1 left-1.5 text-[10px] font-num text-[#e2e8f0]/80 bg-[#0d1018]/80 px-1">
                        {idx + 1}
                      </span>
                      <span
                        className={`absolute top-1 right-1.5 text-[11px] font-num font-bold px-1.5 py-0.5 bg-[#0d1018]/85 ${
                          canAfford || isDeployed ? 'text-[#f5d27a]' : 'text-[#f87171]'
                        }`}
                      >
                        {isDeployed ? '在阵' : `${def.deployCost}G`}
                      </span>
                    </div>

                    <div className="px-2 py-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-[#f5e6c4] truncate">
                          {def.name}
                        </span>
                        <span className="text-[10px] font-num text-[#b8b0a0]">
                          Lv.{owned.level}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 mt-1 text-[10px] text-[#cbd5e1]">
                        <span>{def.jobName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="flex items-center gap-1">
                          {def.elements.map((el) => (
                            <span
                              key={el}
                              style={{ color: ELEMENT_META[el].color }}
                              className="font-semibold"
                            >
                              {ELEMENT_META[el].short}
                            </span>
                          ))}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Tactical Unit Inspector / BP Boost Panel */}
        <aside className="octo-panel p-4 flex flex-col gap-4">
          {selectedUnitSnapshot && selectedUnitDef && selectedUnitStats ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-[#c8a45d]">
                    {selectedUnitDef.jobName} · 战地 Lv.{selectedUnitSnapshot.fieldLevel}
                  </p>
                  <h2 className="text-lg font-bold text-[#f5e6c4] mt-0.5">
                    {selectedUnitDef.name}
                  </h2>
                </div>
                <button
                  onClick={() => setSelectedUnitUid(null)}
                  className="p-1 text-[#94a3b8] hover:text-[#f5e6c4] cursor-pointer"
                  aria-label="关闭旅人面板"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="h-32 w-full border border-[#c8a45d]/30">
                <HeroPortrait
                  heroId={selectedUnitSnapshot.heroId}
                  className="w-full h-full"
                  showSpriteBadge
                />
              </div>

              {/* Combat Stats Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs font-num border-y border-[#c8a45d]/20 py-3">
                <div>
                  <span className="text-[#94a3b8] block">攻击力</span>
                  <span className="text-sm font-semibold text-[#f5e6c4]">
                    {selectedUnitStats.atk}
                  </span>
                </div>
                <div>
                  <span className="text-[#94a3b8] block">攻速</span>
                  <span className="text-sm font-semibold text-[#f5e6c4]">
                    {selectedUnitStats.speed}/s
                  </span>
                </div>
                <div>
                  <span className="text-[#94a3b8] block">单次破盾</span>
                  <span className="text-sm font-semibold text-[#7dd3fc]">
                    -{selectedUnitStats.breakPower} 盾
                  </span>
                </div>
                <div>
                  <span className="text-[#94a3b8] block">累计击杀</span>
                  <span className="text-sm font-semibold text-[#f5d27a]">
                    {selectedUnitSnapshot.kills}
                  </span>
                </div>
              </div>

              {/* Octopath BP Boost Controls */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#f5d27a] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    BP 增幅指令
                  </span>
                  <span className="font-num text-[#b8b0a0]">当前 BP: {bp}/5</span>
                </div>

                {selectedUnitSnapshot.boostTimer > 0 && (
                  <p className="text-xs text-[#fde047] font-num">
                    增幅爆发中 · 剩余 {selectedUnitSnapshot.boostTimer.toFixed(1)}s
                  </p>
                )}

                <button
                  onClick={() => triggerBpBoost(1)}
                  disabled={bp < 1}
                  className="w-full py-2 px-3 text-xs font-semibold border border-[#c8a45d]/60 bg-[#252014] text-[#f5d27a] hover:bg-[#352d1a] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  消耗 1 BP · 强化增幅 (+35%攻 / +1破盾)
                </button>

                <button
                  onClick={() => triggerBpBoost(3)}
                  disabled={bp < 3}
                  className="w-full py-2.5 px-3 text-xs font-bold bg-[#c8a45d] text-[#11131a] hover:bg-[#e2be71] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  消耗 3 BP · 奥义【{selectedUnitDef.ultimate.name}】
                </button>

                <p className="text-[11px] leading-relaxed text-[#a8a090]">
                  {selectedUnitDef.ultimate.description}
                </p>
              </div>

              <div className="octo-divider" />

              {/* Field Upgrade & Withdraw */}
              <div className="flex flex-col gap-2">
                <button
                  onClick={handleUpgradeUnit}
                  disabled={
                    selectedUnitSnapshot.fieldLevel >= 3 ||
                    gold < (selectedUnitSnapshot.fieldLevel === 1 ? 75 : 130)
                  }
                  className="w-full py-2 px-3 text-xs font-semibold border border-[#c8a45d]/35 bg-[#1b2030] text-[#ede7d9] hover:border-[#c8a45d] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {selectedUnitSnapshot.fieldLevel >= 3
                    ? '战地强化已满级 (Lv.3)'
                    : `战地强化 → Lv.${selectedUnitSnapshot.fieldLevel + 1} (${
                        selectedUnitSnapshot.fieldLevel === 1 ? 75 : 130
                      }G)`}
                </button>

                <button
                  onClick={handleWithdrawUnit}
                  className="w-full py-1.5 px-3 text-xs text-[#fca5a5] border border-[#ef4444]/30 hover:bg-[#2c1518] transition-colors cursor-pointer"
                >
                  撤回阵地（返还 {Math.round(selectedUnitSnapshot.investedGold * 0.7)}G）
                </button>
              </div>
            </>
          ) : (
            /* Default Tactical Guide & Stage Weakness Briefing */
            <div className="flex flex-col gap-4">
              <div>
                <p className="text-xs text-[#c8a45d]">战术简报</p>
                <h2 className="text-base font-bold text-[#f5e6c4] mt-0.5">
                  八方破防与增幅法则
                </h2>
              </div>

              <div className="space-y-3 text-xs leading-relaxed text-[#c6bfb0]">
                <div>
                  <p className="font-semibold text-[#7dd3fc] flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" />
                    弱点破防 (BREAK)
                  </p>
                  <p className="mt-1">
                    魔物头顶显示护盾层数与弱点属性。命中弱点可削减护盾，归零即触发 3.2 秒眩晕并承受双倍伤害。
                  </p>
                </div>

                <div>
                  <p className="font-semibold text-[#f5d27a] flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5" />
                    BP 增幅奥义
                  </p>
                  <p className="mt-1">
                    点击场上任意旅人，消耗 1 BP 强化破盾与攻速，或攒满 3 BP 释放专属奥义逆转战局。
                  </p>
                </div>

                <div>
                  <p className="font-semibold text-[#e2e8f0] flex items-center gap-1.5">
                    <Swords className="w-3.5 h-3.5" />
                    本章高频弱点
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    {stage.featuredWeaknesses.map((w, idx) => (
                      <React.Fragment key={w}>
                        {idx > 0 && <span className="text-[#64748b]">·</span>}
                        <span
                          style={{ color: ELEMENT_META[w].color }}
                          className="font-semibold"
                        >
                          {ELEMENT_META[w].label}
                        </span>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>

              <div className="octo-divider" />

              <div className="text-xs text-[#a8a090] space-y-1.5">
                <p className="font-semibold text-[#ede7d9]">当前编队羁绊</p>
                {activeSynergies.length === 0 ? (
                  <p>暂无激活羁绊，可在营地调整卡组触发强力加成。</p>
                ) : (
                  activeSynergies.map((syn) => (
                    <div key={syn.id} className="pt-1">
                      <span className="text-[#e5b95c] font-semibold">{syn.name}</span>
                      <span className="mx-1.5 text-[#64748b]">—</span>
                      <span>{syn.effectText}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </aside>
      </main>

      {/* Victory / Defeat Summary Modal */}
      {summaryResult && (
        <div className="fixed inset-0 z-50 bg-[#07090f]/82 flex items-center justify-center p-4 overflow-hidden">
          {summaryResult.victory && summaryResult.starsEarned >= 2 && (
            <VictoryCelebrationOverlay stars={summaryResult.starsEarned} />
          )}

          <div
            className={`relative z-10 octo-panel max-w-md w-full p-6 text-center space-y-5 animate-result-modal ${
              summaryResult.victory && summaryResult.starsEarned >= 3
                ? 'border-[#f5d27a]/75 shadow-[0_0_48px_rgba(229,185,92,0.28)]'
                : summaryResult.victory && summaryResult.starsEarned === 2
                ? 'border-[#e5b95c]/55 shadow-[0_0_32px_rgba(229,185,92,0.18)]'
                : ''
            }`}
          >
            <div>
              <p className="font-cinzel text-xs tracking-[0.22em] text-[#c8a45d]">
                {summaryResult.victory
                  ? summaryResult.starsEarned >= 3
                    ? 'PERFECT VICTORY · RANK UP'
                    : summaryResult.starsEarned === 2
                    ? 'GLORIOUS VICTORY'
                    : 'VICTORY CHRONICLE'
                  : 'DEFEAT'}
              </p>
              <h2 className="text-2xl font-bold text-[#f5e6c4] mt-1">
                {summaryResult.victory ? '守望凯旋' : '防线失守'}
              </h2>
              {summaryResult.victory && summaryResult.starsEarned >= 2 && (
                <p className="text-xs text-[#f5d27a] mt-1">
                  {summaryResult.starsEarned >= 3
                    ? '满星达成 · 完美守望防线'
                    : '高星捷报 · 防线坚若磐石'}
                </p>
              )}
              {summaryResult.victory && (
                <div className="flex items-center justify-center gap-3 mt-3 text-2xl text-[#f5d27a]">
                  {[1, 2, 3].map((st) => {
                    const earned = st <= summaryResult.starsEarned;
                    return (
                      <span
                        key={st}
                        style={
                          earned
                            ? { animationDelay: `${220 + (st - 1) * 210}ms` }
                            : undefined
                        }
                        className={
                          earned
                            ? 'animate-star-stamp text-[#fef08a]'
                            : 'opacity-20 text-[#94a3b8]'
                        }
                      >
                        ★
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 py-3 border-y border-[#c8a45d]/25 text-xs font-num">
              <div>
                <span className="text-[#94a3b8] block">剩余城防</span>
                <span className="text-base font-bold text-[#f5e6c4]">
                  {summaryResult.remainingHp}/{summaryResult.maxHp}
                </span>
              </div>
              <div>
                <span className="text-[#94a3b8] block">击退魔物</span>
                <span className="text-base font-bold text-[#f5e6c4]">
                  {summaryResult.kills}
                </span>
              </div>
              <div>
                <span className="text-[#94a3b8] block">触发破防</span>
                <span className="text-base font-bold text-[#7dd3fc]">
                  {summaryResult.breaks}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <p className="text-xs text-[#b8b0a0]">
                {summaryResult.isFirstClear ? '首次通关奖励' : '战利品结算'}
              </p>
              <div className="flex items-center justify-center gap-4 font-num font-semibold">
                <span className="text-[#f5d27a]">+{summaryResult.goldEarned} 金币</span>
                <span className="text-[#64748b]">·</span>
                <span className="text-[#7dd3fc]">+{summaryResult.essenceEarned} 星辉精华</span>
                <span className="text-[#64748b]">·</span>
                <span className="text-[#d8b4fe]">+{summaryResult.gemsEarned} 星辉石</span>
              </div>
              {summaryResult.droppedRelicId && RELIC_MAP[summaryResult.droppedRelicId] && (
                <p
                  className="text-xs font-semibold pt-1"
                  style={{
                    color: RARITY_META[RELIC_MAP[summaryResult.droppedRelicId].rarity].text,
                  }}
                >
                  获得首通圣物：【{RELIC_MAP[summaryResult.droppedRelicId].name}】
                </p>
              )}
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => onFinish(summaryResult)}
                className="flex-1 py-2.5 px-4 bg-[#c8a45d] text-[#11131a] font-bold text-sm hover:bg-[#e1bc70] transition-colors cursor-pointer"
              >
                收下战利品并返回营地
              </button>
              <button
                onClick={onRetreat}
                className="py-2.5 px-3 border border-[#c8a45d]/35 text-[#cbd5e1] hover:text-white transition-colors cursor-pointer"
                title="返回"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
