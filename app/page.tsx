'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getProgress, isAllGamesCompleted, getCompletedGamesCount } from '@/lib/game-progress';

const GAME_CODES = {
  'САЛЮТ': '/games/2048',
  'СНЕГА': '/games/flappy',
  'ШАРИК': '/games/match3',
} as const;

export default function Home() {
  const router = useRouter();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [completedGames, setCompletedGames] = useState(0);
  const [progress, setProgress] = useState({ game2048: false, flappyBird: false, match3: false });

  useEffect(() => {
    if (isAllGamesCompleted()) {
      router.push('/congratulations');
    } else {
      setCompletedGames(getCompletedGamesCount());
      setProgress(getProgress());
    }
  }, [router]);

  useEffect(() => {
    if (value.length === 5) {
      const upperValue = value.toUpperCase();
      if (upperValue in GAME_CODES) {
        const gameUrl = GAME_CODES[upperValue as keyof typeof GAME_CODES];
        router.push(gameUrl);
      } else {
        setError('Неверный код!');
        setTimeout(() => {
          setValue('');
          setError('');
        }, 1500);
      }
    }
  }, [value, router]);

  const games = [
    { key: 'game2048', name: '2048', emoji: '🎮', hint: 'Яркий взрыв в небе', hintEmoji: '🎆' },
    { key: 'flappyBird', name: 'Flappy', emoji: '🐦', hint: 'Белые осадки зимой', hintEmoji: '❄️' },
    { key: 'match3', name: 'Match 3', emoji: '💎', hint: 'Украшение для ёлки', hintEmoji: '🔴' },
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value.toUpperCase().slice(0, 5);
    setValue(newValue);
    setError('');
  };

  return (
    <div className="fixed inset-0 overflow-auto bg-gradient-to-b from-[#0a1628] via-[#1a365d] to-[#0f172a]">
      {/* Stars */}
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-white rounded-full opacity-50"
            style={{
              left: `${(i * 13) % 100}%`,
              top: `${(i * 7) % 40}%`,
            }}
          />
        ))}
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center min-h-full px-4 py-6 pt-[env(safe-area-inset-top)]">
        {/* Title */}
        <div className="text-center mb-4">
          <div className="text-4xl mb-2">🎄</div>
          <h1 className="text-4xl font-bold text-yellow-400 mb-1">2026</h1>
          <p className="text-white/60 text-sm">Новогодние игры</p>
        </div>

        {/* Code Input */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 mb-4 w-full max-w-xs">
          <p className="text-white/80 text-center text-sm mb-3">Введите кодовое слово</p>
          <input
            type="text"
            value={value}
            onChange={handleInputChange}
            placeholder="СЛОВО"
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="w-full h-14 text-center text-2xl font-bold tracking-[0.5em] bg-white/10 border-2 border-white/20 rounded-xl text-white placeholder:text-white/30 focus:outline-none focus:border-yellow-400/50"
          />
          {error && (
            <p className="text-red-400 text-center text-sm mt-2">{error}</p>
          )}
        </div>

        {/* Progress cards */}
        <div className="flex gap-3 mb-4">
          {games.map((game) => {
            const completed = progress[game.key as keyof typeof progress];
            return (
              <div
                key={game.key}
                className={`w-16 h-16 rounded-xl flex flex-col items-center justify-center transition-all
                  ${completed 
                    ? 'bg-green-500/30 border-2 border-green-400' 
                    : 'bg-white/10 border border-white/20'
                  }`}
              >
                <span className="text-xl">{completed ? '✅' : game.emoji}</span>
                <span className="text-[10px] text-white/70 mt-1">{game.name}</span>
              </div>
            );
          })}
        </div>

        {/* Progress text */}
        <div className="text-center mb-4">
          <div className="flex items-baseline justify-center gap-1">
            <span className="text-4xl font-bold text-yellow-400">{completedGames}</span>
            <span className="text-xl text-white/40">/</span>
            <span className="text-2xl text-white/60">3</span>
          </div>
          <p className="text-white/50 text-xs">игр пройдено</p>
        </div>

        {/* Hints */}
        <div className="bg-white/5 rounded-xl p-3 w-full max-w-xs">
          <p className="text-white/50 text-center text-[10px] mb-2 uppercase tracking-wider">Подсказки</p>
          <div className="space-y-1.5">
            {games.map((game) => {
              const completed = progress[game.key as keyof typeof progress];
              return (
                <div 
                  key={game.key}
                  className={`flex items-center gap-2 text-xs ${completed ? 'opacity-40 line-through' : ''}`}
                >
                  <span>{game.hintEmoji}</span>
                  <span className="text-white/70">{game.hint}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
