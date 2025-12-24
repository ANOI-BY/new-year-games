'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { setGameCompleted } from '@/lib/game-progress';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';

const GRAVITY = 0.35;
const JUMP_STRENGTH = -7;
const PIPE_GAP = 180;
const PIPE_SPEED = 2.5;
const MILESTONES = [10, 20, 30];

interface Bird {
  x: number;
  y: number;
  velocity: number;
  rotation: number;
}

interface Pipe {
  x: number;
  topHeight: number;
  scored?: boolean;
}

interface Building {
  x: number;
  width: number;
  height: number;
}

export function FlappyBird() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [won, setWon] = useState(false);
  const [canvasSize, setCanvasSize] = useState({ width: 400, height: 700 });

  const birdRef = useRef<Bird>({ x: 0, y: 0, velocity: 0, rotation: 0 });
  const pipesRef = useRef<Pipe[]>([]);
  const buildingsRef = useRef<Building[]>([]);
  const scoreRef = useRef(0);
  const animationFrameRef = useRef<number | null>(null);
  const gameStateRef = useRef({ started: false, over: false, won: false });

  const birdSize = Math.min(canvasSize.width * 0.1, 40);
  const pipeWidth = Math.min(canvasSize.width * 0.18, 70);
  const groundHeight = canvasSize.height * 0.15;

  // Resize
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setCanvasSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Init bird and buildings
  useEffect(() => {
    birdRef.current = {
      x: canvasSize.width * 0.25,
      y: canvasSize.height * 0.4,
      velocity: 0,
      rotation: 0,
    };
    
    // Generate static buildings
    const buildings: Building[] = [];
    let x = 0;
    while (x < canvasSize.width + 100) {
      const width = 40 + Math.random() * 60;
      const height = 80 + Math.random() * 150;
      buildings.push({ x, width, height });
      x += width + 10 + Math.random() * 30;
    }
    buildingsRef.current = buildings;
  }, [canvasSize]);

  const jump = useCallback(() => {
    if (!gameStateRef.current.started) {
      gameStateRef.current.started = true;
      setGameStarted(true);
      return;
    }
    if (!gameStateRef.current.over) {
      birdRef.current.velocity = JUMP_STRENGTH;
    }
  }, []);

  const resetGame = useCallback(() => {
    birdRef.current = {
      x: canvasSize.width * 0.25,
      y: canvasSize.height * 0.4,
      velocity: 0,
      rotation: 0,
    };
    pipesRef.current = [];
    scoreRef.current = 0;
    gameStateRef.current = { started: false, over: false, won: false };
    setScore(0);
    setGameOver(false);
    setGameStarted(false);
    setWon(false);
  }, [canvasSize]);

  // Game loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawBackground = () => {
      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, canvasSize.height - groundHeight);
      skyGrad.addColorStop(0, '#c9d6df');
      skyGrad.addColorStop(1, '#e8e8e8');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, canvasSize.width, canvasSize.height - groundHeight);

      // Static buildings
      ctx.fillStyle = '#d0d0d0';
      buildingsRef.current.forEach(b => {
        ctx.fillRect(b.x, canvasSize.height - groundHeight - b.height, b.width, b.height);
        // Windows
        ctx.fillStyle = '#a8a8a8';
        for (let wy = canvasSize.height - groundHeight - b.height + 15; wy < canvasSize.height - groundHeight - 10; wy += 25) {
          for (let wx = b.x + 8; wx < b.x + b.width - 8; wx += 15) {
            ctx.fillRect(wx, wy, 8, 12);
          }
        }
        ctx.fillStyle = '#d0d0d0';
      });

      // Ground line
      ctx.fillStyle = '#5a5a5a';
      ctx.fillRect(0, canvasSize.height - groundHeight, canvasSize.width, 8);
      
      // Brick wall
      const brickH = 25;
      const brickW = 50;
      for (let row = 0; row < Math.ceil((groundHeight - 8) / brickH); row++) {
        for (let col = 0; col < Math.ceil(canvasSize.width / brickW) + 1; col++) {
          const offset = row % 2 === 0 ? 0 : brickW / 2;
          const bx = col * brickW - offset;
          const by = canvasSize.height - groundHeight + 8 + row * brickH;
          
          ctx.fillStyle = '#c45c3e';
          ctx.fillRect(bx, by, brickW - 2, brickH - 2);
          ctx.fillStyle = '#a04830';
          ctx.fillRect(bx, by + brickH - 4, brickW - 2, 2);
        }
      }
    };

    const drawBird = () => {
      const bird = birdRef.current;
      ctx.save();
      ctx.translate(bird.x, bird.y);
      ctx.rotate(bird.rotation * Math.PI / 180);

      // Body
      ctx.fillStyle = '#4a4a4a';
      ctx.beginPath();
      ctx.ellipse(0, 0, birdSize / 2, birdSize / 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Helmet
      ctx.fillStyle = '#f5f5f5';
      ctx.beginPath();
      ctx.arc(0, -birdSize / 6, birdSize / 2.5, Math.PI, 0);
      ctx.fill();

      // Goggles
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(-birdSize / 3, -birdSize / 6, birdSize / 1.5, birdSize / 5);
      ctx.fillStyle = '#87ceeb';
      ctx.fillRect(-birdSize / 3.5, -birdSize / 7, birdSize / 4, birdSize / 7);
      ctx.fillRect(birdSize / 12, -birdSize / 7, birdSize / 4, birdSize / 7);

      // Beak
      ctx.fillStyle = '#ffa500';
      ctx.beginPath();
      ctx.moveTo(birdSize / 2, 0);
      ctx.lineTo(birdSize / 2 + birdSize / 3, birdSize / 10);
      ctx.lineTo(birdSize / 2, birdSize / 5);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    };

    const drawPipe = (pipe: Pipe) => {
      const capHeight = 25;
      const capExtra = 6;
      
      // Top pipe
      ctx.fillStyle = '#c45c3e';
      ctx.fillRect(pipe.x, 0, pipeWidth, pipe.topHeight - capHeight);
      ctx.fillStyle = '#a04830';
      ctx.fillRect(pipe.x - capExtra, pipe.topHeight - capHeight, pipeWidth + capExtra * 2, capHeight);

      // Bottom pipe
      const bottomY = pipe.topHeight + PIPE_GAP;
      ctx.fillStyle = '#c45c3e';
      ctx.fillRect(pipe.x, bottomY + capHeight, pipeWidth, canvasSize.height - bottomY - groundHeight - capHeight);
      ctx.fillStyle = '#a04830';
      ctx.fillRect(pipe.x - capExtra, bottomY, pipeWidth + capExtra * 2, capHeight);
    };

    const checkCollision = (bird: Bird, pipe: Pipe): boolean => {
      const birdLeft = bird.x - birdSize / 2;
      const birdRight = bird.x + birdSize / 2;
      const birdTop = bird.y - birdSize / 2;
      const birdBottom = bird.y + birdSize / 2;

      if (birdRight > pipe.x - 6 && birdLeft < pipe.x + pipeWidth + 6) {
        if (birdTop < pipe.topHeight || birdBottom > pipe.topHeight + PIPE_GAP) {
          return true;
        }
      }
      return false;
    };

    const gameLoop = () => {
      ctx.clearRect(0, 0, canvasSize.width, canvasSize.height);
      drawBackground();

      if (gameStateRef.current.started && !gameStateRef.current.over) {
        birdRef.current.velocity += GRAVITY;
        birdRef.current.y += birdRef.current.velocity;
        birdRef.current.rotation = Math.min(90, Math.max(-25, birdRef.current.velocity * 4));

        // Boundaries
        if (birdRef.current.y - birdSize / 2 < 0) {
          birdRef.current.y = birdSize / 2;
          birdRef.current.velocity = 0;
        }
        if (birdRef.current.y + birdSize / 2 > canvasSize.height - groundHeight) {
          gameStateRef.current.over = true;
          setGameOver(true);
        }

        // Pipes
        if (pipesRef.current.length === 0 || pipesRef.current[pipesRef.current.length - 1].x < canvasSize.width - canvasSize.width * 0.7) {
          const topHeight = Math.random() * (canvasSize.height - PIPE_GAP - groundHeight - 150) + 80;
          pipesRef.current.push({ x: canvasSize.width, topHeight });
        }

        pipesRef.current = pipesRef.current.filter(pipe => {
          pipe.x -= PIPE_SPEED;

          if (pipe.x + pipeWidth < birdRef.current.x && !pipe.scored) {
            pipe.scored = true;
            scoreRef.current += 1;
            setScore(scoreRef.current);

            if (scoreRef.current >= 10 && !gameStateRef.current.won) {
              gameStateRef.current.won = true;
              setWon(true);
              setGameCompleted('flappyBird');
            }
          }

          if (checkCollision(birdRef.current, pipe)) {
            gameStateRef.current.over = true;
            setGameOver(true);
          }

          return pipe.x > -pipeWidth - 20;
        });
      }

      pipesRef.current.forEach(drawPipe);
      drawBird();

      animationFrameRef.current = requestAnimationFrame(gameLoop);
    };

    gameLoop();
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [canvasSize, birdSize, pipeWidth, groundHeight]);

  // Controls
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        jump();
      }
    };
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [jump]);

  return (
    <div 
      ref={containerRef}
      className="fixed inset-0 overflow-hidden select-none"
      style={{ touchAction: 'none' }}
    >
      <canvas
        ref={canvasRef}
        width={canvasSize.width}
        height={canvasSize.height}
        onPointerDown={(e) => { e.preventDefault(); jump(); }}
        className="absolute inset-0"
      />

      {/* Top UI */}
      <div className="absolute top-0 left-0 right-0 pt-[env(safe-area-inset-top)] px-4 pointer-events-none">
        <div className="flex items-center justify-between py-4">
          <div className="text-5xl font-bold text-gray-800">{score}</div>
          <div className="flex gap-2">
            {MILESTONES.map(val => (
              <div 
                key={val}
                className={`w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold transition-all
                  ${score >= val ? 'bg-amber-500 text-white shadow-lg' : 'bg-white/70 text-gray-500'}`}
              >
                {val}
              </div>
            ))}
          </div>
          <button
            onClick={() => router.push('/')}
            className="w-11 h-11 rounded-xl bg-gray-800/80 flex items-center justify-center pointer-events-auto active:scale-95 transition-transform"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>
      </div>

      {/* Start overlay */}
      {!gameStarted && !gameOver && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center text-gray-800 bg-white/80 rounded-3xl px-8 py-6">
            <div className="text-5xl mb-3">🐦</div>
            <p className="text-lg font-semibold">Тапните чтобы начать</p>
          </div>
        </div>
      )}

      {/* Win notification - doesn't block gameplay */}
      {won && !gameOver && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 pointer-events-none">
          <div className="bg-green-500 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg animate-bounce">
            ✓ Цель достигнута!
          </div>
        </div>
      )}

      {/* Game over */}
      {gameOver && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-8 text-center max-w-xs w-full">
            <div className="text-5xl mb-4">{won ? '🎉' : '💥'}</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              {won ? 'Отлично!' : 'Игра окончена'}
            </h2>
            <p className="text-gray-600 mb-6">Счёт: {score}</p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={resetGame}
                className="px-6 py-3 bg-amber-500 text-white rounded-xl font-semibold active:scale-95 transition-transform"
              >
                Ещё раз
              </button>
              <button
                onClick={() => router.push('/')}
                className="px-6 py-3 bg-gray-800 text-white rounded-xl font-semibold active:scale-95 transition-transform"
              >
                Выйти
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
