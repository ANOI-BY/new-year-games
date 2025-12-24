'use client';

import { useRouter } from 'next/navigation';
import { resetProgress } from '@/lib/game-progress';

export default function CongratulationsPage() {
  const router = useRouter();

  const handleReset = () => {
    resetProgress();
    router.push('/');
  };

  return (
    <div className="fixed inset-0 overflow-auto bg-gradient-to-b from-[#0a1628] via-[#1a365d] to-[#0f172a]">
      {/* Snowflakes */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[...Array(40)].map((_, i) => (
          <div
            key={i}
            className="snowflake absolute text-white/40"
            style={{
              left: `${(i * 2.6) % 100}%`,
              fontSize: `${10 + (i % 5) * 5}px`,
              animationDelay: `${(i * 0.3) % 6}s`,
              animationDuration: `${5 + (i % 4) * 2}s`,
            }}
          >
            ❄
          </div>
        ))}
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center min-h-full px-4 py-8 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <div className="text-center max-w-md w-full">
          {/* Year */}
          <div className="text-6xl sm:text-7xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-yellow-400 to-yellow-300 mb-2">
            2026
          </div>
          
          <h1 className="text-xl sm:text-2xl font-bold text-white mb-6">
            С Новым Годом! 🎄
          </h1>

          {/* Clue 1 */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 mb-4 border border-white/10">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-2xl">🎁</span>
              <span className="text-yellow-400 font-semibold text-sm uppercase tracking-wider">Подсказка 1</span>
            </div>
            <p className="text-white/90 text-base leading-relaxed italic">
              Первая часть подарка скрыта не на виду,<br/>
              Там, где ночами мы видим мечту.<br/>
              Не кровать и не сон — загляни глубже туда,<br/>
              Где хранится всё то, что укутывает нас всегда.
            </p>
          </div>

          {/* Clue 2 */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 mb-6 border border-white/10">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-2xl">🎁</span>
              <span className="text-yellow-400 font-semibold text-sm uppercase tracking-wider">Подсказка 2</span>
            </div>
            <p className="text-white/90 text-base leading-relaxed italic">
              Вторая часть подарка прячется вдали,<br/>
              Где холод и ветер бывают свои.<br/>
              Не в доме уютном, не там, где тепло,<br/>
              А рядом с тем, что машине служило давно.<br/>
              Среди круглых следов дальних дорог<br/>
              Ты найдёшь продолженье — ещё один шаг до итогов.
            </p>
          </div>

          {/* Back button */}
          <button
            onClick={handleReset}
            className="px-6 py-3 bg-white/20 text-white rounded-xl font-medium hover:bg-white/30 active:scale-95 transition-all"
          >
            На главную
          </button>
        </div>
      </div>

      <style jsx>{`
        @keyframes snowfall {
          0% {
            transform: translateY(-20px) rotate(0deg);
            opacity: 0;
          }
          5% {
            opacity: 0.4;
          }
          95% {
            opacity: 0.4;
          }
          100% {
            transform: translateY(100vh) rotate(360deg);
            opacity: 0;
          }
        }
        .snowflake {
          animation: snowfall linear infinite;
          top: -20px;
        }
      `}</style>
    </div>
  );
}
