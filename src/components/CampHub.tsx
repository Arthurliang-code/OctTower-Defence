import React, { useMemo, useState } from 'react';
import {
  Check,
  Hammer,
  Lock,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ELEMENT_META,
  getActiveSynergies,
  getHeroCombatStats,
  HERO_MAP,
  HEROES,
  LEVEL_UP_COST,
  RARITY_META,
  RELIC_MAP,
  RELICS,
  STAGES,
  STAR_ASCEND_SHARDS,
  SYNERGIES,
} from '../data/gameData';
import { CampTab, PlayerSaveData, StageDefinition } from '../types/game';
import { sound } from '../utils/sound';
import { HeroPortrait, PixelSpritePreview, RelicCardVisual } from './HeroCardVisual';

interface CampHubProps {
  saveData: PlayerSaveData;
  onUpdateSave: (updater: (prev: PlayerSaveData) => PlayerSaveData) => void;
  onStartBattle: (stage: StageDefinition) => void;
  onToggleSound: () => void;
  onResetSave: () => void;
}

interface SummonPullResult {
  heroId: string;
  isNew: boolean;
  shardsGained: number;
  rarity: 'R' | 'SR' | 'SSR';
}

export const CampHub: React.FC<CampHubProps> = ({
  saveData,
  onUpdateSave,
  onStartBattle,
  onToggleSound,
  onResetSave,
}) => {
  const [activeTab, setActiveTab] = useState<CampTab>('CAMPAIGN');
  const [selectedHeroId, setSelectedHeroId] = useState<string>(
    saveData.deck[0] || 'warrior'
  );
  const [equipSlotPicker, setEquipSlotPicker] = useState<'weapon' | 'charm' | null>(null);
  const [forgeFilter, setForgeFilter] = useState<'all' | 'weapon' | 'charm'>('all');
  const [summonResults, setSummonResults] = useState<SummonPullResult[] | null>(null);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const showToast = (msg: string) => {
    setFeedbackToast(msg);
    window.setTimeout(() => {
      setFeedbackToast((curr) => (curr === msg ? null : curr));
    }, 2400);
  };

  const activeSynergies = useMemo(
    () => getActiveSynergies(saveData.deck),
    [saveData.deck]
  );
  const activeSynergyIds = useMemo(
    () => activeSynergies.map((s) => s.id),
    [activeSynergies]
  );

  const nextCampaignStage = useMemo(() => {
    return STAGES.find((st) => !saveData.clearedStages[st.id]) || STAGES[STAGES.length - 1];
  }, [saveData.clearedStages]);

  const totalStars = useMemo(
    () => Object.values(saveData.clearedStages).reduce((a, b) => a + b, 0),
    [saveData.clearedStages]
  );

  // Calculate relic usage across owned heroes
  const relicEquippedBy = useMemo(() => {
    const map: Record<string, string[]> = {};
    Object.values(saveData.ownedHeroes).forEach((h) => {
      if (h.weaponRelicId) {
        map[h.weaponRelicId] = [...(map[h.weaponRelicId] || []), h.heroId];
      }
      if (h.charmRelicId) {
        map[h.charmRelicId] = [...(map[h.charmRelicId] || []), h.heroId];
      }
    });
    return map;
  }, [saveData.ownedHeroes]);

  // ========== PROGRESSION HANDLERS ==========
  const handleToggleDeck = (heroId: string) => {
    if (!saveData.ownedHeroes[heroId]) return;
    sound.playClick();
    onUpdateSave((prev) => {
      const inDeck = prev.deck.includes(heroId);
      if (inDeck) {
        if (prev.deck.length <= 1) {
          showToast('编队至少保留 1 位旅人');
          return prev;
        }
        return { ...prev, deck: prev.deck.filter((id) => id !== heroId) };
      }
      if (prev.deck.length >= 6) {
        showToast('编队已满 6 人，请先移出一位旅人');
        return prev;
      }
      return { ...prev, deck: [...prev.deck, heroId] };
    });
  };

  const handleLevelUp = (heroId: string) => {
    const owned = saveData.ownedHeroes[heroId];
    if (!owned || owned.level >= 30) return;
    const cost = LEVEL_UP_COST(owned.level);
    if (saveData.gold < cost.gold || saveData.essence < cost.essence) {
      showToast('金币或星辉精华不足，可通过战役防守获取');
      return;
    }
    sound.playUpgrade();
    onUpdateSave((prev) => {
      const curr = prev.ownedHeroes[heroId];
      return {
        ...prev,
        gold: prev.gold - cost.gold,
        essence: prev.essence - cost.essence,
        ownedHeroes: {
          ...prev.ownedHeroes,
          [heroId]: { ...curr, level: curr.level + 1 },
        },
      };
    });
    showToast(`${HERO_MAP[heroId].name} 升级至 Lv.${owned.level + 1}`);
  };

  const handleAscendStar = (heroId: string) => {
    const owned = saveData.ownedHeroes[heroId];
    if (!owned || owned.stars >= 5) return;
    const needed = STAR_ASCEND_SHARDS[owned.stars];
    if (owned.shards < needed) {
      showToast(`魂晶不足（需要 ${needed} 枚，可在星辉酒馆招募获取）`);
      return;
    }
    sound.playSummon('SSR');
    onUpdateSave((prev) => {
      const curr = prev.ownedHeroes[heroId];
      return {
        ...prev,
        ownedHeroes: {
          ...prev.ownedHeroes,
          [heroId]: {
            ...curr,
            stars: curr.stars + 1,
            shards: curr.shards - needed,
          },
        },
      };
    });
    showToast(`${HERO_MAP[heroId].name} 突破至 ${owned.stars + 1}★！`);
  };

  const handleEquipRelic = (heroId: string, slot: 'weapon' | 'charm', relicId: string | null) => {
    sound.playPlace();
    onUpdateSave((prev) => {
      const updatedHeroes = { ...prev.ownedHeroes };
      if (relicId) {
        // Check available copies; if all copies are equipped, unequip from another hero automatically
        const ownedCount = prev.relicCounts[relicId] || 0;
        const holders = Object.values(updatedHeroes).filter((h) =>
          slot === 'weapon' ? h.weaponRelicId === relicId : h.charmRelicId === relicId
        );
        if (holders.length >= ownedCount && holders.length > 0) {
          const donor = holders.find((h) => h.heroId !== heroId);
          if (donor) {
            updatedHeroes[donor.heroId] = {
              ...donor,
              weaponRelicId: slot === 'weapon' ? null : donor.weaponRelicId,
              charmRelicId: slot === 'charm' ? null : donor.charmRelicId,
            };
          }
        }
      }
      const target = updatedHeroes[heroId];
      updatedHeroes[heroId] = {
        ...target,
        weaponRelicId: slot === 'weapon' ? relicId : target.weaponRelicId,
        charmRelicId: slot === 'charm' ? relicId : target.charmRelicId,
      };
      return { ...prev, ownedHeroes: updatedHeroes };
    });
    setEquipSlotPicker(null);
  };

  const handleCraftRelic = (relicId: string) => {
    const relic = RELIC_MAP[relicId];
    if (!relic) return;
    if (saveData.gold < relic.craftGold || saveData.essence < relic.craftEssence) {
      showToast('锻造材料不足');
      return;
    }
    sound.playUpgrade();
    onUpdateSave((prev) => ({
      ...prev,
      gold: prev.gold - relic.craftGold,
      essence: prev.essence - relic.craftEssence,
      ownedRelics: prev.ownedRelics.includes(relicId)
        ? prev.ownedRelics
        : [...prev.ownedRelics, relicId],
      relicCounts: {
        ...prev.relicCounts,
        [relicId]: (prev.relicCounts[relicId] || 0) + 1,
      },
    }));
    showToast(`成功锻造圣物【${relic.name}】`);
  };

  const handleSummon = (count: 1 | 5) => {
    const cost = count === 5 ? 700 : 150;
    if (saveData.starlightGems < cost) {
      showToast(`星辉石不足（需要 ${cost} 枚，通关战役可大量获得）`);
      return;
    }

    const rPool = HEROES.filter((h) => h.rarity === 'R');
    const srPool = HEROES.filter((h) => h.rarity === 'SR');
    const ssrPool = HEROES.filter((h) => h.rarity === 'SSR');

    const results: SummonPullResult[] = [];
    let currentPity = saveData.pityCount;
    const nextOwned = { ...saveData.ownedHeroes };

    for (let i = 0; i < count; i++) {
      currentPity += 1;
      const roll = Math.random();
      let pickedPool = rPool;
      if (currentPity >= 15 || roll < 0.1) {
        pickedPool = ssrPool;
        currentPity = 0;
      } else if (roll < 0.45) {
        pickedPool = srPool;
      }

      const hero = pickedPool[Math.floor(Math.random() * pickedPool.length)];
      const alreadyOwned = Boolean(nextOwned[hero.id]);
      const shardGrant = hero.rarity === 'SSR' ? 40 : hero.rarity === 'SR' ? 25 : 15;

      if (!alreadyOwned) {
        nextOwned[hero.id] = {
          heroId: hero.id,
          level: 1,
          stars: 1,
          shards: 0,
          weaponRelicId: null,
          charmRelicId: null,
        };
      } else {
        nextOwned[hero.id] = {
          ...nextOwned[hero.id],
          shards: nextOwned[hero.id].shards + shardGrant,
        };
      }

      results.push({
        heroId: hero.id,
        isNew: !alreadyOwned,
        shardsGained: alreadyOwned ? shardGrant : 0,
        rarity: hero.rarity,
      });
    }

    const bestRarity = results.some((r) => r.rarity === 'SSR')
      ? 'SSR'
      : results.some((r) => r.rarity === 'SR')
      ? 'SR'
      : 'R';
    sound.playSummon(bestRarity);

    onUpdateSave((prev) => ({
      ...prev,
      starlightGems: prev.starlightGems - cost,
      pityCount: currentPity,
      ownedHeroes: nextOwned,
    }));
    setSummonResults(results);
  };

  const selectedDef = HERO_MAP[selectedHeroId] || HEROES[0];
  const selectedOwned = saveData.ownedHeroes[selectedDef.id] || null;
  const selectedStats = selectedOwned
    ? getHeroCombatStats(selectedDef.id, selectedOwned, activeSynergyIds)
    : null;

  return (
    <div className="min-h-screen bg-[#0d0f14] text-[#ede7d9] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract: Brand — 4 Single-line Nav Links — 1 Primary Action */}
      <header className="sticky top-0 z-30 border-b border-[#c8a45d]/25 bg-[#10131c]/95 backdrop-blur-xs">
        <div className="max-w-[1360px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <span className="text-lg font-bold tracking-wider text-[#f5e6c4] whitespace-nowrap shrink-0">
            八方守望
          </span>

          {/* Zone 2: 4 Clean Single-Line Text Nav Links */}
          <nav className="flex items-center gap-6 sm:gap-8 text-sm font-medium overflow-x-auto">
            {(
              [
                { id: 'CAMPAIGN', label: '战役地图' },
                { id: 'ROSTER', label: '旅人卡组' },
                { id: 'FORGE', label: '圣物工坊' },
                { id: 'TAVERN', label: '星辉酒馆' },
              ] as { id: CampTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  sound.playClick();
                  setActiveTab(tab.id);
                }}
                className={`pb-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'border-[#e5b95c] text-[#f5e6c4]'
                    : 'border-transparent text-[#9c9586] hover:text-[#ede7d9]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <button
            onClick={() => {
              sound.playClick();
              onStartBattle(nextCampaignStage);
            }}
            className="px-4 py-2 text-xs font-bold bg-[#c8a45d] text-[#11131a] hover:bg-[#e1bc70] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            出征第 {nextCampaignStage.chapterNumber} 章
          </button>
        </div>
      </header>

      {/* Quiet Workspace Resource Ledger Sub-bar */}
      <div className="border-b border-[#c8a45d]/15 bg-[#121520]">
        <div className="max-w-[1360px] mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-4 font-num">
            <span>
              <span className="text-[#94a3b8] mr-1.5">旅团金币</span>
              <strong className="text-[#f5d27a]">{saveData.gold}</strong>
            </span>
            <span className="text-[#475569]" aria-hidden="true">·</span>
            <span>
              <span className="text-[#94a3b8] mr-1.5">星辉精华</span>
              <strong className="text-[#7dd3fc]">{saveData.essence}</strong>
            </span>
            <span className="text-[#475569]" aria-hidden="true">·</span>
            <span>
              <span className="text-[#94a3b8] mr-1.5">星辉石</span>
              <strong className="text-[#d8b4fe]">{saveData.starlightGems}</strong>
            </span>
            <span className="text-[#475569] hidden sm:inline" aria-hidden="true">·</span>
            <span className="hidden sm:inline text-[#b8b0a0]">
              战役星级 <strong className="text-[#f5e6c4]">{totalStars}/{STAGES.length * 3} ★</strong>
            </span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={onToggleSound}
              className="flex items-center gap-1.5 text-[#b8b0a0] hover:text-[#f5e6c4] transition-colors cursor-pointer whitespace-nowrap"
            >
              {saveData.soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              <span>{saveData.soundEnabled ? '音效开启' : '音效静音'}</span>
            </button>

            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="text-[#94a3b8] hover:text-[#fca5a5] transition-colors cursor-pointer whitespace-nowrap"
              >
                重置存档
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onResetSave();
                    setConfirmReset(false);
                    showToast('已重置旅团编年史进度');
                  }}
                  className="text-[#f87171] font-semibold hover:underline cursor-pointer"
                >
                  确认重置
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="text-[#94a3b8] hover:text-white cursor-pointer"
                >
                  取消
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Transient Feedback Notice */}
      {feedbackToast && (
        <div className="fixed bottom-6 right-6 z-50 px-5 py-3 octo-panel text-sm text-[#f5e6c4] shadow-2xl">
          {feedbackToast}
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-6 py-8">
        {/* ================= TAB 1: CAMPAIGN MAP ================= */}
        {activeTab === 'CAMPAIGN' && (
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="font-cinzel text-xs tracking-[0.22em] text-[#c8a45d]">
                  ORSTERRA FRONTIER
                </p>
                <h1 className="text-3xl font-bold text-[#f5e6c4] mt-1">
                  八方守望战役图鉴
                </h1>
              </div>
              <div className="text-xs text-[#b8b0a0]">
                <span>当前出战编队 ({saveData.deck.length}/6)</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span className="text-[#e5b95c]">
                  {activeSynergies.length > 0
                    ? `已激活羁绊：${activeSynergies.map((s) => s.name).join(' / ')}`
                    : '未激活羁绊'}
                </span>
              </div>
            </div>

            {/* 4 Chapter Cards Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {STAGES.map((stage) => {
                const earnedStars = saveData.clearedStages[stage.id] || 0;
                const prevStage = STAGES[stage.chapterNumber - 2];
                const unlocked =
                  stage.chapterNumber === 1 ||
                  Boolean(prevStage && saveData.clearedStages[prevStage.id]);

                const biomeAccent: Record<string, string> = {
                  woodlands: '#3a6b42',
                  frostlands: '#3b74a8',
                  sunlands: '#b57432',
                  obsidian: '#993344',
                };

                return (
                  <article
                    key={stage.id}
                    className={`octo-panel p-6 flex flex-col justify-between gap-5 transition-colors ${
                      unlocked ? 'hover:border-[#e5b95c]/60' : 'opacity-60'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-xs text-[#b8b0a0] flex items-center gap-2">
                            <span
                              className="inline-block w-2 h-2"
                              style={{ backgroundColor: biomeAccent[stage.biome] }}
                            />
                            <span className="font-cinzel tracking-wider">
                              {stage.subtitle}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-num">推荐 Lv.{stage.recommendedLevel}</span>
                          </p>
                          <h2 className="text-xl font-bold text-[#f5e6c4] mt-1">
                            {stage.name}
                          </h2>
                        </div>

                        <div className="text-base tracking-widest text-[#f5d27a] font-num shrink-0">
                          {[1, 2, 3].map((st) => (
                            <span
                              key={st}
                              className={st <= earnedStars ? 'opacity-100' : 'opacity-20'}
                            >
                              ★
                            </span>
                          ))}
                        </div>
                      </div>

                      <p className="text-sm text-[#c6bfb0] leading-relaxed">
                        {stage.description}
                      </p>

                      {/* Clean Unboxed Metadata */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#a8a090] pt-1">
                        <span>
                          波次 <strong className="text-[#ede7d9] font-num">{stage.waves.length}</strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          高频弱点：
                          {stage.featuredWeaknesses.map((w, idx) => (
                            <React.Fragment key={w}>
                              {idx > 0 && ' / '}
                              <span
                                style={{ color: ELEMENT_META[w].color }}
                                className="font-semibold"
                              >
                                {ELEMENT_META[w].label}
                              </span>
                            </React.Fragment>
                          ))}
                        </span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-[#c8a45d]/20 flex flex-wrap items-center justify-between gap-4">
                      <div className="text-xs font-num text-[#b8b0a0]">
                        <span>{earnedStars > 0 ? '通关赏金' : '首通奖励'}: </span>
                        <span className="text-[#f5d27a]">{stage.rewards.gold}G</span>
                        <span className="mx-1.5">/</span>
                        <span className="text-[#7dd3fc]">{stage.rewards.essence}精华</span>
                        <span className="mx-1.5">/</span>
                        <span className="text-[#d8b4fe]">
                          {earnedStars > 0
                            ? stage.rewards.repeatGems
                            : stage.rewards.firstClearGems}
                          星辉石
                        </span>
                      </div>

                      {unlocked ? (
                        <button
                          onClick={() => {
                            sound.playClick();
                            onStartBattle(stage);
                          }}
                          className="px-5 py-2 text-xs font-bold bg-[#c8a45d] text-[#11131a] hover:bg-[#e1bc70] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {earnedStars > 0 ? '再次防守' : '出征防守'}
                        </button>
                      ) : (
                        <span className="text-xs text-[#94a3b8] flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5" />
                          通关前章解锁
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= TAB 2: HERO ROSTER & DEEP PROGRESSION ================= */}
        {activeTab === 'ROSTER' && (
          <div className="space-y-6">
            {/* Active 6-Slot Battle Deck + Synergy Readout */}
            <section className="octo-panel p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#f5e6c4]">
                    出战旅人卡组 ({saveData.deck.length}/6)
                  </h2>
                  <p className="text-xs text-[#a8a090] mt-0.5">
                    点击下方任意旅人卡查看详情、升级突破与镶嵌圣物；组合特定职业激活编队羁绊。
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  {SYNERGIES.map((syn) => {
                    const active = activeSynergyIds.includes(syn.id);
                    return (
                      <span
                        key={syn.id}
                        title={`${syn.requirementText} → ${syn.effectText}`}
                        className={
                          active
                            ? 'text-[#f5d27a] font-semibold'
                            : 'text-[#64748b]'
                        }
                      >
                        {active ? '◆ ' : '◇ '}
                        {syn.name}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                {Array.from({ length: 6 }).map((_, idx) => {
                  const heroId = saveData.deck[idx];
                  const def = heroId ? HERO_MAP[heroId] : null;
                  const owned = heroId ? saveData.ownedHeroes[heroId] : null;

                  if (!def || !owned) {
                    return (
                      <div
                        key={idx}
                        className="h-24 border border-dashed border-[#c8a45d]/25 bg-[#11141e] flex items-center justify-center text-xs text-[#64748b]"
                      >
                        空槽位 {idx + 1}
                      </div>
                    );
                  }

                  return (
                    <button
                      key={heroId}
                      onClick={() => {
                        sound.playClick();
                        setSelectedHeroId(heroId);
                        setEquipSlotPicker(null);
                      }}
                      className={`relative text-left border overflow-hidden transition-colors cursor-pointer bg-[#141824] ${
                        selectedHeroId === heroId
                          ? 'border-[#f5d27a]'
                          : 'border-[#c8a45d]/35 hover:border-[#c8a45d]/75'
                      }`}
                    >
                      <div className="h-16 relative">
                        <HeroPortrait heroId={heroId} className="w-full h-full" />
                        <span className="absolute top-1 right-1 text-[10px] font-num bg-[#0b0d13]/85 px-1 text-[#f5d27a]">
                          Lv.{owned.level}
                        </span>
                      </div>
                      <div className="px-2 py-1.5 flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-[#f5e6c4] truncate">
                          {def.name}
                        </span>
                        <span className="text-[10px] text-[#f5d27a] font-num shrink-0">
                          {owned.stars}★
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Split View: Collection Grid + Deep Card Progression Inspector */}
            <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-6 items-start">
              {/* Left: All 10 Hero Cards */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#a8a090]">
                  <span>
                    旅人图鉴 ({Object.keys(saveData.ownedHeroes).length}/{HEROES.length})
                  </span>
                  <span>点击切换查看与培养</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 gap-3.5">
                  {HEROES.map((hero) => {
                    const owned = saveData.ownedHeroes[hero.id];
                    const inDeck = saveData.deck.includes(hero.id);
                    const isSelected = selectedHeroId === hero.id;
                    const rar = RARITY_META[hero.rarity];

                    return (
                      <button
                        key={hero.id}
                        onClick={() => {
                          sound.playClick();
                          setSelectedHeroId(hero.id);
                          setEquipSlotPicker(null);
                        }}
                        className={`text-left border transition-transform duration-150 overflow-hidden cursor-pointer bg-[#141824] ${
                          isSelected
                            ? 'border-[#f5d27a] -translate-y-0.5 shadow-[0_6px_24px_rgba(229,185,92,0.22)]'
                            : 'border-[#c8a45d]/25 hover:border-[#c8a45d]/65'
                        } ${!owned ? 'opacity-55 grayscale-[45%]' : ''}`}
                      >
                        <div className="aspect-[3/4] relative">
                          <HeroPortrait heroId={hero.id} className="w-full h-full" />
                          <span
                            className="absolute top-2 left-2 text-[11px] font-num font-bold px-1.5 py-0.5 bg-[#0b0d13]/85"
                            style={{ color: rar.text }}
                          >
                            {hero.rarity}
                          </span>
                          {inDeck && (
                            <span className="absolute top-2 right-2 text-[10px] font-semibold px-1.5 py-0.5 bg-[#c8a45d] text-[#11131a]">
                              出战
                            </span>
                          )}
                          {!owned && (
                            <span className="absolute inset-0 flex items-center justify-center bg-[#090b10]/45">
                              <Lock className="w-5 h-5 text-[#cbd5e1]" />
                            </span>
                          )}
                          <div className="absolute inset-x-0 bottom-0 p-2.5">
                            <p className="text-[11px] text-[#c8a45d]">{hero.jobName}</p>
                            <p className="text-sm font-bold text-[#f5e6c4] leading-tight">
                              {hero.name}
                            </p>
                            <div className="flex items-center justify-between mt-1 text-[11px] font-num">
                              <span className="text-[#f5d27a]">
                                {owned ? `${'★'.repeat(owned.stars)}` : '未招募'}
                              </span>
                              {owned && (
                                <span className="text-[#cbd5e1]">Lv.{owned.level}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Deep Progression Inspector */}
              <aside className="octo-panel p-6 space-y-5 lg:sticky lg:top-20">
                <div className="flex items-start gap-4">
                  <div className="w-24 h-32 shrink-0 border border-[#c8a45d]/45">
                    <HeroPortrait heroId={selectedDef.id} className="w-full h-full" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-xs font-num font-bold"
                        style={{ color: RARITY_META[selectedDef.rarity].text }}
                      >
                        {RARITY_META[selectedDef.rarity].label} · {selectedDef.jobName}
                      </span>
                      <PixelSpritePreview heroId={selectedDef.id} size={36} />
                    </div>
                    <h2 className="text-2xl font-bold text-[#f5e6c4]">
                      {selectedDef.name}
                    </h2>
                    <p className="text-xs text-[#b8b0a0] italic">{selectedDef.quote}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
                      <span className="text-[#94a3b8]">破盾属性:</span>
                      {selectedDef.elements.map((el, idx) => (
                        <React.Fragment key={el}>
                          {idx > 0 && <span className="text-[#475569]">/</span>}
                          <span
                            style={{ color: ELEMENT_META[el].color }}
                            className="font-semibold"
                          >
                            {ELEMENT_META[el].label}
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>

                {!selectedOwned ? (
                  <div className="py-8 text-center space-y-3 border-t border-[#c8a45d]/20">
                    <p className="text-sm text-[#c6bfb0]">
                      尚未结识该旅人，前往星辉酒馆消耗星辉石即可招募。
                    </p>
                    <button
                      onClick={() => setActiveTab('TAVERN')}
                      className="px-5 py-2 text-xs font-bold bg-[#c8a45d] text-[#11131a] hover:bg-[#e1bc70] cursor-pointer"
                    >
                      前往星辉酒馆
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Deck Action Button */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-num">
                        <span className="text-[#f5d27a] tracking-wider">
                          {'★'.repeat(selectedOwned.stars)}
                          <span className="text-[#475569]">
                            {'★'.repeat(5 - selectedOwned.stars)}
                          </span>
                        </span>
                        <span className="mx-2 text-[#475569]">·</span>
                        <span className="text-[#f5e6c4] font-semibold">
                          Lv.{selectedOwned.level}/30
                        </span>
                      </div>

                      <button
                        onClick={() => handleToggleDeck(selectedDef.id)}
                        className={`px-4 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                          saveData.deck.includes(selectedDef.id)
                            ? 'border-[#ef4444]/45 text-[#fca5a5] hover:bg-[#2a1519]'
                            : 'border-[#c8a45d] bg-[#c8a45d] text-[#11131a] hover:bg-[#e1bc70]'
                        }`}
                      >
                        {saveData.deck.includes(selectedDef.id) ? '移出出战编队' : '加入出战编队'}
                      </button>
                    </div>

                    {/* Live Computed Stats */}
                    {selectedStats && (
                      <div className="grid grid-cols-5 gap-2 py-3 border-y border-[#c8a45d]/20 text-center font-num">
                        <div>
                          <span className="block text-[11px] text-[#94a3b8]">攻击</span>
                          <span className="text-sm font-bold text-[#f5e6c4]">
                            {selectedStats.atk}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[11px] text-[#94a3b8]">攻速</span>
                          <span className="text-sm font-bold text-[#f5e6c4]">
                            {selectedStats.speed}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[11px] text-[#94a3b8]">射程</span>
                          <span className="text-sm font-bold text-[#f5e6c4]">
                            {selectedStats.range}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[11px] text-[#94a3b8]">破盾</span>
                          <span className="text-sm font-bold text-[#7dd3fc]">
                            {selectedStats.breakPower}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[11px] text-[#94a3b8]">暴击</span>
                          <span className="text-sm font-bold text-[#f5d27a]">
                            {Math.round(selectedStats.critChance * 100)}%
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Level Up & Star Ascension Controls */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(() => {
                        const lvCost = LEVEL_UP_COST(selectedOwned.level);
                        const canLv =
                          selectedOwned.level < 30 &&
                          saveData.gold >= lvCost.gold &&
                          saveData.essence >= lvCost.essence;
                        return (
                          <button
                            onClick={() => handleLevelUp(selectedDef.id)}
                            disabled={!canLv}
                            className="p-3 text-left border border-[#c8a45d]/45 bg-[#191e2b] hover:border-[#f5d27a] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                          >
                            <p className="text-xs font-bold text-[#f5e6c4]">
                              {selectedOwned.level >= 30
                                ? '已达满级 Lv.30'
                                : `等级强化 → Lv.${selectedOwned.level + 1}`}
                            </p>
                            {selectedOwned.level < 30 && (
                              <p className="text-[11px] font-num text-[#b8b0a0] mt-1">
                                消耗 {lvCost.gold}G · {lvCost.essence} 精华
                              </p>
                            )}
                          </button>
                        );
                      })()}

                      {(() => {
                        const needed = STAR_ASCEND_SHARDS[selectedOwned.stars] || 0;
                        const canAscend =
                          selectedOwned.stars < 5 && selectedOwned.shards >= needed;
                        return (
                          <button
                            onClick={() => handleAscendStar(selectedDef.id)}
                            disabled={!canAscend}
                            className="p-3 text-left border border-[#c8a45d]/45 bg-[#231d14] hover:border-[#f5d27a] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                          >
                            <p className="text-xs font-bold text-[#f5d27a]">
                              {selectedOwned.stars >= 5
                                ? '已满星觉醒 5★'
                                : `升星突破 → ${selectedOwned.stars + 1}★`}
                            </p>
                            {selectedOwned.stars < 5 && (
                              <p className="text-[11px] font-num text-[#c6bfb0] mt-1">
                                英雄魂晶：{selectedOwned.shards}/{needed}
                              </p>
                            )}
                          </button>
                        );
                      })()}
                    </div>

                    {/* 2 Relic Equipment Slots */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#f5e6c4]">圣物镶嵌槽位</span>
                        <span className="text-[#94a3b8]">点击槽位更换装备</span>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        {(['weapon', 'charm'] as const).map((slot) => {
                          const equippedId =
                            slot === 'weapon'
                              ? selectedOwned.weaponRelicId
                              : selectedOwned.charmRelicId;
                          const relic = equippedId ? RELIC_MAP[equippedId] : null;
                          const isOpen = equipSlotPicker === slot;
                          return (
                            <button
                              key={slot}
                              onClick={() =>
                                setEquipSlotPicker(isOpen ? null : slot)
                              }
                              className={`p-2.5 text-left border transition-colors cursor-pointer flex items-center gap-2.5 ${
                                isOpen
                                  ? 'border-[#f5d27a] bg-[#212636]'
                                  : 'border-[#c8a45d]/30 bg-[#151924] hover:border-[#c8a45d]/65'
                              }`}
                            >
                              {relic ? (
                                <RelicCardVisual
                                  relicId={relic.id}
                                  className="w-11 h-11 shrink-0"
                                />
                              ) : (
                                <div className="w-11 h-11 shrink-0 border border-dashed border-[#c8a45d]/30 bg-[#10131c] flex items-center justify-center text-xs text-[#64748b]">
                                  +
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-[11px] text-[#94a3b8]">
                                  {slot === 'weapon' ? '武器槽' : '饰品槽'}
                                </p>
                                <p
                                  className="text-xs font-semibold mt-0.5 truncate"
                                  style={{
                                    color: relic
                                      ? RARITY_META[relic.rarity].text
                                      : '#64748b',
                                  }}
                                >
                                  {relic ? relic.name : '点击装备'}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Inline Relic Picker */}
                      {equipSlotPicker && (
                        <div className="border border-[#c8a45d]/35 bg-[#10131c] p-3 space-y-2 max-h-60 overflow-y-auto">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#e5b95c] font-semibold">
                              选择{equipSlotPicker === 'weapon' ? '武器' : '饰品'}
                            </span>
                            <button
                              onClick={() =>
                                handleEquipRelic(selectedDef.id, equipSlotPicker, null)
                              }
                              className="text-[#94a3b8] hover:text-[#fca5a5] cursor-pointer"
                            >
                              卸下当前圣物
                            </button>
                          </div>

                          {RELICS.filter(
                            (r) =>
                              r.slot === equipSlotPicker &&
                              (saveData.relicCounts[r.id] || 0) > 0
                          ).length === 0 ? (
                            <p className="text-xs text-[#94a3b8] py-2">
                              暂无已锻造的该部位圣物，可前往「圣物工坊」打造。
                            </p>
                          ) : (
                            RELICS.filter(
                              (r) =>
                                r.slot === equipSlotPicker &&
                                (saveData.relicCounts[r.id] || 0) > 0
                            ).map((r) => {
                              const holders = relicEquippedBy[r.id] || [];
                              const isHere =
                                (equipSlotPicker === 'weapon'
                                  ? selectedOwned.weaponRelicId
                                  : selectedOwned.charmRelicId) === r.id;
                              return (
                                <button
                                  key={r.id}
                                  onClick={() =>
                                    handleEquipRelic(selectedDef.id, equipSlotPicker, r.id)
                                  }
                                  className="w-full p-2 text-left border border-[#c8a45d]/20 hover:border-[#e5b95c] bg-[#161a26] flex items-center justify-between gap-2.5 cursor-pointer"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <RelicCardVisual
                                      relicId={r.id}
                                      className="w-10 h-10 shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <p
                                        className="text-xs font-semibold truncate"
                                        style={{ color: RARITY_META[r.rarity].text }}
                                      >
                                        {r.name} (持有 {saveData.relicCounts[r.id]})
                                      </p>
                                      <p className="text-[11px] text-[#a8a090] truncate">
                                        {r.description}
                                      </p>
                                    </div>
                                  </div>
                                  <span className="text-[11px] text-[#e5b95c] shrink-0">
                                    {isHere
                                      ? '已装备'
                                      : holders.length >= (saveData.relicCounts[r.id] || 0)
                                      ? '替换'
                                      : '装备'}
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>

                    {/* Passive 2★ & Awakened Ultimate 4★ */}
                    <div className="space-y-2.5 pt-2 border-t border-[#c8a45d]/20 text-xs leading-relaxed">
                      <div>
                        <p className="font-semibold text-[#f5e6c4] flex items-center justify-between">
                          <span>被动天赋 · {selectedDef.passive2Star.name}</span>
                          <span
                            className={
                              selectedOwned.stars >= 2
                                ? 'text-[#4ade80]'
                                : 'text-[#94a3b8]'
                            }
                          >
                            {selectedOwned.stars >= 2 ? '已解锁' : '2★ 解锁'}
                          </span>
                        </p>
                        <p className="text-[#b8b0a0] mt-0.5">
                          {selectedDef.passive2Star.description}
                        </p>
                      </div>

                      <div>
                        <p className="font-semibold text-[#f5d27a] flex items-center justify-between">
                          <span>3 BP 奥义 · {selectedDef.ultimate.name}</span>
                          <span
                            className={
                              selectedOwned.stars >= 4
                                ? 'text-[#f5d27a]'
                                : 'text-[#94a3b8]'
                            }
                          >
                            {selectedOwned.stars >= 4 ? '4★ 已觉醒' : '4★ 觉醒强化'}
                          </span>
                        </p>
                        <p className="text-[#b8b0a0] mt-0.5">
                          {selectedDef.ultimate.description}
                        </p>
                        <p className="text-[#c8a45d] mt-1">
                          {selectedDef.ultimate.awakened4StarDesc}
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </aside>
            </div>
          </div>
        )}

        {/* ================= TAB 3: RELIC FORGE ================= */}
        {activeTab === 'FORGE' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="font-cinzel text-xs tracking-[0.22em] text-[#c8a45d]">
                  ANCIENT ARTIFACT SMITHY
                </p>
                <h1 className="text-3xl font-bold text-[#f5e6c4] mt-1">圣物工坊</h1>
                <p className="text-sm text-[#b8b0a0] mt-1">
                  消耗旅团金币与星辉精华锻造武器与饰品卡牌，赋予旅人额外破盾、冰霜减速、暴击掠夺与击杀回 BP 能力。
                </p>
              </div>

              {/* Clean Segmented Filter */}
              <div className="flex items-center gap-1 p-1 bg-[#141824] border border-[#c8a45d]/25 shrink-0 self-start md:self-auto">
                {(
                  [
                    { id: 'all', label: '全部圣物' },
                    { id: 'weapon', label: '武器卡牌' },
                    { id: 'charm', label: '饰品卡牌' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    onClick={() => {
                      sound.playClick();
                      setForgeFilter(f.id);
                    }}
                    className={`px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      forgeFilter === f.id
                        ? 'bg-[#c8a45d] text-[#11131a]'
                        : 'text-[#b8b0a0] hover:text-[#f5e6c4]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {RELICS.filter(
                (r) => forgeFilter === 'all' || r.slot === forgeFilter
              ).map((relic) => {
                const count = saveData.relicCounts[relic.id] || 0;
                const canCraft =
                  saveData.gold >= relic.craftGold &&
                  saveData.essence >= relic.craftEssence;
                const rar = RARITY_META[relic.rarity];
                const holders = relicEquippedBy[relic.id] || [];

                return (
                  <article
                    key={relic.id}
                    className="octo-panel p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start gap-4">
                      {/* HD-2D Pixel Equipment Card Thumbnail */}
                      <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0">
                        <RelicCardVisual
                          relicId={relic.id}
                          className="w-full h-full shadow-[0_6px_18px_rgba(0,0,0,0.6)]"
                        />
                        <span
                          className="absolute top-1.5 left-1.5 text-[10px] font-num font-bold px-1.5 py-0.5 bg-[#0b0d13]/85"
                          style={{ color: rar.text }}
                        >
                          {relic.rarity}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs text-[#a8a090]">
                              <span style={{ color: rar.text }} className="font-semibold">
                                {rar.label}
                              </span>
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span>{relic.slot === 'weapon' ? '武器圣物' : '饰品圣物'}</span>
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span className="font-num">持有 {count}</span>
                            </p>
                            <h3 className="text-lg font-bold text-[#f5e6c4] mt-0.5 truncate">
                              {relic.name}
                            </h3>
                          </div>
                          <Hammer className="w-4 h-4 text-[#c8a45d] shrink-0 mt-1" />
                        </div>

                        <p className="text-xs text-[#c6bfb0] leading-relaxed">
                          {relic.description}
                        </p>

                        {/* Stat Bonus Line */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-num text-[#f5d27a] pt-0.5">
                          {relic.atkPct > 0 && (
                            <span>攻击 +{Math.round(relic.atkPct * 100)}%</span>
                          )}
                          {relic.spdPct > 0 && (
                            <span>攻速 +{Math.round(relic.spdPct * 100)}%</span>
                          )}
                          {relic.rangeBonus > 0 && <span>射程 +{relic.rangeBonus}</span>}
                          {relic.breakBonus > 0 && (
                            <span className="text-[#7dd3fc]">
                              弱点破盾 +{relic.breakBonus}
                            </span>
                          )}
                          {relic.critBonus > 0 && (
                            <span>暴击 +{Math.round(relic.critBonus * 100)}%</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#c8a45d]/20 flex items-center justify-between gap-4">
                      <div className="text-xs font-num text-[#b8b0a0] truncate">
                        {holders.length > 0 ? (
                          <span>
                            装备者：
                            {holders.map((h) => HERO_MAP[h]?.name).join('、')}
                          </span>
                        ) : (
                          <span>
                            锻造消耗 {relic.craftGold}G · {relic.craftEssence} 精华
                          </span>
                        )}
                      </div>

                      <button
                        onClick={() => handleCraftRelic(relic.id)}
                        disabled={!canCraft}
                        className="px-4 py-1.5 text-xs font-bold bg-[#c8a45d] text-[#11131a] hover:bg-[#e1bc70] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        锻造 ({relic.craftGold}G / {relic.craftEssence}精)
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= TAB 4: STARLIGHT TAVERN (SUMMON) ================= */}
        {activeTab === 'TAVERN' && (
          <div className="space-y-8">
            <div className="octo-panel p-8 grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-8 items-center">
              <div className="space-y-4">
                <p className="font-cinzel text-xs tracking-[0.24em] text-[#e5b95c]">
                  STARLIGHT TAVERN RECRUITMENT
                </p>
                <h1 className="text-3xl font-bold text-[#f5e6c4] [text-wrap:balance]">
                  星辉酒馆 · 招募八方旅人
                </h1>
                <p className="text-sm text-[#c6bfb0] leading-relaxed">
                  消耗战役中赢取的星辉石，在灯火通明的边陲酒馆结识新的守望者。重复招募的旅人将自动转化为大量【英雄魂晶】，用于升星突破并解锁 2★ 被动与 4★ 觉醒奥义。
                </p>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[#b8b0a0] font-num pt-1">
                  <span>
                    SSR 传说概率 <strong className="text-[#f5d27a]">10%</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    SR 史诗概率 <strong className="text-[#d8b4fe]">35%</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    保底进度{' '}
                    <strong className="text-[#f5e6c4]">{saveData.pityCount}/15</strong>
                    （第 15 抽必得 SSR）
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-3">
                  <button
                    onClick={() => handleSummon(1)}
                    disabled={saveData.starlightGems < 150}
                    className="px-6 py-3 text-sm font-semibold border border-[#c8a45d]/60 bg-[#1c202e] text-[#f5e6c4] hover:border-[#f5d27a] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    单次招募 · 150 星辉石
                  </button>
                  <button
                    onClick={() => handleSummon(5)}
                    disabled={saveData.starlightGems < 700}
                    className="px-7 py-3 text-sm font-bold bg-[#c8a45d] text-[#11131a] hover:bg-[#e1bc70] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer flex items-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    五连招募 · 700 星辉石
                  </button>
                </div>
              </div>

              {/* Featured SSR Showcase */}
              <div className="grid grid-cols-2 gap-4">
                {HEROES.filter((h) => h.rarity === 'SSR').map((ssr) => (
                  <div
                    key={ssr.id}
                    className="border border-[#e5b95c]/60 bg-[#141824] overflow-hidden"
                  >
                    <div className="aspect-[3/4] relative">
                      <HeroPortrait heroId={ssr.id} className="w-full h-full" />
                      <span className="absolute top-2 left-2 text-[11px] font-num font-bold bg-[#0c0e14]/85 px-1.5 py-0.5 text-[#f5d27a]">
                        SSR UP
                      </span>
                      <div className="absolute inset-x-0 bottom-0 p-3">
                        <p className="text-[11px] text-[#e5b95c]">{ssr.jobName}</p>
                        <p className="text-base font-bold text-[#f5e6c4]">{ssr.name}</p>
                        <p className="text-[11px] text-[#cbd5e1] mt-0.5">
                          {ssr.elements.map((e) => ELEMENT_META[e].short).join(' / ')} 多系破盾
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Summon Reveal Showcase */}
            {summonResults && (
              <section className="octo-panel p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-[#f5e6c4]">本次招募结果</h2>
                  <button
                    onClick={() => setSummonResults(null)}
                    className="text-xs text-[#94a3b8] hover:text-white cursor-pointer"
                  >
                    收起结果
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                  {summonResults.map((res, idx) => {
                    const def = HERO_MAP[res.heroId];
                    const rar = RARITY_META[res.rarity];
                    return (
                      <div
                        key={idx}
                        className="border bg-[#141824] overflow-hidden"
                        style={{
                          borderColor: rar.border,
                          boxShadow: `0 0 22px ${rar.glow}`,
                        }}
                      >
                        <div className="aspect-[3/4] relative">
                          <HeroPortrait heroId={def.id} className="w-full h-full" />
                          <span
                            className="absolute top-2 left-2 text-[11px] font-num font-bold px-1.5 py-0.5 bg-[#0b0d13]/85"
                            style={{ color: rar.text }}
                          >
                            {res.rarity}
                          </span>
                          <span className="absolute top-2 right-2 text-[10px] font-bold px-1.5 py-0.5 bg-[#0b0d13]/85 text-[#f5d27a]">
                            {res.isNew ? 'NEW!' : `+${res.shardsGained} 魂晶`}
                          </span>
                          <div className="absolute inset-x-0 bottom-0 p-2.5">
                            <p className="text-xs text-[#c8a45d]">{def.jobName}</p>
                            <p className="text-sm font-bold text-[#f5e6c4]">{def.name}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Quick Synergy Reference Table */}
            <section className="space-y-3">
              <h2 className="text-base font-bold text-[#f5e6c4] flex items-center gap-2">
                <Swords className="w-4 h-4 text-[#c8a45d]" />
                编队羁绊图鉴
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {SYNERGIES.map((syn) => {
                  const isActive = activeSynergyIds.includes(syn.id);
                  return (
                    <div
                      key={syn.id}
                      className={`p-4 border ${
                        isActive
                          ? 'border-[#e5b95c]/65 bg-[#1e1c17]'
                          : 'border-[#c8a45d]/20 bg-[#141824]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-[#f5e6c4]">
                          {syn.name}
                        </span>
                        {isActive && (
                          <span className="text-xs text-[#4ade80] flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> 已生效
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#94a3b8] mt-1">{syn.requirementText}</p>
                      <p className="text-xs text-[#e5b95c] mt-1.5">{syn.effectText}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
};
