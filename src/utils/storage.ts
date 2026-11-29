import { createInitialSaveData } from '../data/gameData';
import { PlayerSaveData } from '../types/game';

const STORAGE_KEY = 'octopath_sentinel_chronicle_save_v1';

export function loadSaveData(): PlayerSaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSaveData();
    const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
    const fallback = createInitialSaveData();
    return {
      ...fallback,
      ...parsed,
      ownedHeroes: {
        ...fallback.ownedHeroes,
        ...(parsed.ownedHeroes || {}),
      },
      relicCounts: {
        ...fallback.relicCounts,
        ...(parsed.relicCounts || {}),
      },
      clearedStages: parsed.clearedStages || {},
      deck:
        Array.isArray(parsed.deck) && parsed.deck.length > 0
          ? parsed.deck.slice(0, 6)
          : fallback.deck,
    };
  } catch {
    return createInitialSaveData();
  }
}

export function persistSaveData(data: PlayerSaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function resetSaveData(): PlayerSaveData {
  const fresh = createInitialSaveData();
  persistSaveData(fresh);
  return fresh;
}
