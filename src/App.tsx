/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { BattleView } from './components/BattleView';
import { CampHub } from './components/CampHub';
import { TitleScreen } from './components/TitleScreen';
import { BattleResult, PlayerSaveData, ScreenMode, StageDefinition } from './types/game';
import { sound } from './utils/sound';
import { loadSaveData, persistSaveData, resetSaveData } from './utils/storage';

export default function App() {
  const [saveData, setSaveData] = useState<PlayerSaveData>(() => loadSaveData());
  const [screen, setScreen] = useState<ScreenMode>('TITLE');
  const [activeStage, setActiveStage] = useState<StageDefinition | null>(null);

  useEffect(() => {
    sound.enabled = saveData.soundEnabled;
    persistSaveData(saveData);
  }, [saveData]);

  const handleUpdateSave = useCallback(
    (updater: (prev: PlayerSaveData) => PlayerSaveData) => {
      setSaveData((prev) => updater(prev));
    },
    []
  );

  const handleToggleSound = useCallback(() => {
    setSaveData((prev) => ({
      ...prev,
      soundEnabled: !prev.soundEnabled,
    }));
  }, []);

  const handleStartBattle = useCallback((stage: StageDefinition) => {
    setActiveStage(stage);
    setScreen('BATTLE');
  }, []);

  const handleBattleFinish = useCallback((result: BattleResult) => {
    setSaveData((prev) => {
      const nextCleared = { ...prev.clearedStages };
      if (result.victory) {
        const prevBest = nextCleared[result.stageId] || 0;
        nextCleared[result.stageId] = Math.max(prevBest, result.starsEarned);
      }

      const nextRelicCounts = { ...prev.relicCounts };
      const nextOwnedRelics = [...prev.ownedRelics];
      if (result.droppedRelicId) {
        nextRelicCounts[result.droppedRelicId] =
          (nextRelicCounts[result.droppedRelicId] || 0) + 1;
        if (!nextOwnedRelics.includes(result.droppedRelicId)) {
          nextOwnedRelics.push(result.droppedRelicId);
        }
      }

      return {
        ...prev,
        gold: prev.gold + result.goldEarned,
        essence: prev.essence + result.essenceEarned,
        starlightGems: prev.starlightGems + result.gemsEarned,
        clearedStages: nextCleared,
        ownedRelics: nextOwnedRelics,
        relicCounts: nextRelicCounts,
        totalKills: prev.totalKills + result.kills,
        totalBreaks: prev.totalBreaks + result.breaks,
      };
    });
    setActiveStage(null);
    setScreen('CAMP');
  }, []);

  const handleResetSave = useCallback(() => {
    const fresh = resetSaveData();
    setSaveData(fresh);
  }, []);

  const hasProgress =
    Object.keys(saveData.clearedStages).length > 0 || saveData.totalKills > 0;

  if (screen === 'TITLE') {
    return (
      <TitleScreen
        hasProgress={hasProgress}
        onStart={() => setScreen('CAMP')}
      />
    );
  }

  if (screen === 'BATTLE' && activeStage) {
    return (
      <BattleView
        stage={activeStage}
        saveData={saveData}
        onFinish={handleBattleFinish}
        onRetreat={() => {
          setActiveStage(null);
          setScreen('CAMP');
        }}
        onToggleSound={handleToggleSound}
      />
    );
  }

  return (
    <CampHub
      saveData={saveData}
      onUpdateSave={handleUpdateSave}
      onStartBattle={handleStartBattle}
      onToggleSound={handleToggleSound}
      onResetSave={handleResetSave}
    />
  );
}
