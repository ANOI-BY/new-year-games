export type GameType = 'game2048' | 'flappyBird' | 'match3';

export interface GameProgress {
  game2048: boolean;
  flappyBird: boolean;
  match3: boolean;
}

const STORAGE_KEY = 'new-year-games-progress';

export function getProgress(): GameProgress {
  if (typeof window === 'undefined') {
    return {
      game2048: false,
      flappyBird: false,
      match3: false,
    };
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error('Error reading progress:', error);
  }

  return {
    game2048: false,
    flappyBird: false,
    match3: false,
  };
}

export function setGameCompleted(game: GameType): void {
  if (typeof window === 'undefined') return;

  try {
    const progress = getProgress();
    progress[game] = true;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (error) {
    console.error('Error saving progress:', error);
  }
}

export function isAllGamesCompleted(): boolean {
  const progress = getProgress();
  return progress.game2048 && progress.flappyBird && progress.match3;
}

export function getCompletedGamesCount(): number {
  const progress = getProgress();
  return [progress.game2048, progress.flappyBird, progress.match3].filter(Boolean).length;
}

export function resetProgress(): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Error resetting progress:', error);
  }
}
