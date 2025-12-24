'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { setGameCompleted } from '@/lib/game-progress';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';

const GRID_SIZE = 4;
const TARGET = 128;
const SWIPE_THRESHOLD = 30;
const MILESTONES = [128, 256, 512];

type Position = { row: number; col: number };
type TileData = {
  value: number;
  id: number;
  position: Position;
  previousPosition?: Position;
  mergedFrom?: boolean;
  isNew?: boolean;
};

let tileIdCounter = 0;

function getEmptyCells(tiles: TileData[]): Position[] {
  const occupied = new Set(tiles.map(t => `${t.position.row},${t.position.col}`));
  const empty: Position[] = [];
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      if (!occupied.has(`${row},${col}`)) {
        empty.push({ row, col });
      }
    }
  }
  return empty;
}

function addRandomTile(tiles: TileData[]): TileData[] {
  const empty = getEmptyCells(tiles);
  if (empty.length === 0) return tiles;
  
  const pos = empty[Math.floor(Math.random() * empty.length)];
  return [...tiles, {
    value: Math.random() < 0.9 ? 2 : 4,
    id: tileIdCounter++,
    position: pos,
    isNew: true,
  }];
}

function initializeTiles(): TileData[] {
  let tiles: TileData[] = [];
  tiles = addRandomTile(tiles);
  tiles = addRandomTile(tiles);
  return tiles;
}

function moveTiles(tiles: TileData[], direction: 'up' | 'down' | 'left' | 'right'): { tiles: TileData[]; moved: boolean } {
  const newTiles: TileData[] = [];

  tiles = tiles.map(t => ({ ...t, isNew: false, mergedFrom: false, previousPosition: t.position }));

  const isVertical = direction === 'up' || direction === 'down';
  const isReverse = direction === 'down' || direction === 'right';

  for (let line = 0; line < GRID_SIZE; line++) {
    let lineTiles = tiles.filter(t => 
      isVertical ? t.position.col === line : t.position.row === line
    );

    lineTiles.sort((a, b) => {
      const aPos = isVertical ? a.position.row : a.position.col;
      const bPos = isVertical ? b.position.row : b.position.col;
      return isReverse ? bPos - aPos : aPos - bPos;
    });

    let writePos = isReverse ? GRID_SIZE - 1 : 0;
    const step = isReverse ? -1 : 1;

    for (let i = 0; i < lineTiles.length; i++) {
      const tile = lineTiles[i];
      const nextTile = lineTiles[i + 1];

      if (nextTile && tile.value === nextTile.value) {
        const newPos = isVertical 
          ? { row: writePos, col: line }
          : { row: line, col: writePos };
        
        newTiles.push({
          value: tile.value * 2,
          id: tileIdCounter++,
          position: newPos,
          previousPosition: tile.position,
          mergedFrom: true,
        });
        i++;
      } else {
        const newPos = isVertical 
          ? { row: writePos, col: line }
          : { row: line, col: writePos };
        
        newTiles.push({
          ...tile,
          position: newPos,
          previousPosition: tile.position,
        });
      }
      writePos += step;
    }
  }

  const moved = tiles.some(oldTile => {
    const newTile = newTiles.find(t => t.id === oldTile.id);
    if (!newTile) return true;
    return oldTile.position.row !== newTile.position.row || 
           oldTile.position.col !== newTile.position.col;
  }) || newTiles.length !== tiles.length;

  return { tiles: newTiles, moved };
}

function getMaxTile(tiles: TileData[]): number {
  return tiles.reduce((max, t) => Math.max(max, t.value), 0);
}

function canMove(tiles: TileData[]): boolean {
  if (getEmptyCells(tiles).length > 0) return true;
  
  for (const tile of tiles) {
    const { row, col } = tile.position;
    const neighbors = [
      tiles.find(t => t.position.row === row - 1 && t.position.col === col),
      tiles.find(t => t.position.row === row + 1 && t.position.col === col),
      tiles.find(t => t.position.row === row && t.position.col === col - 1),
      tiles.find(t => t.position.row === row && t.position.col === col + 1),
    ];
    if (neighbors.some(n => n && n.value === tile.value)) return true;
  }
  return false;
}

export function Game2048() {
  const router = useRouter();
  const [tiles, setTiles] = useState<TileData[]>([]);
  const [maxTile, setMaxTile] = useState(0);
  const [targetReached, setTargetReached] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [initialized, setInitialized] = useState(false);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const initial = initializeTiles();
    setTiles(initial);
    setMaxTile(getMaxTile(initial));
    setInitialized(true);
  }, []);

  const handleMove = useCallback((direction: 'up' | 'down' | 'left' | 'right') => {
    if (gameOver) return;

    const result = moveTiles(tiles, direction);
    if (result.moved) {
      const newTiles = addRandomTile(result.tiles);
      const newMax = getMaxTile(newTiles);
      setTiles(newTiles);
      setMaxTile(newMax);

      // Check if target reached (save progress once)
      if (newMax >= TARGET && !targetReached) {
        setTargetReached(true);
        setGameCompleted('game2048');
      }

      // Check if no more moves
      if (!canMove(newTiles)) {
        setGameOver(true);
      }
    }
  }, [tiles, gameOver, targetReached]);

  const resetGame = () => {
    const initial = initializeTiles();
    setTiles(initial);
    setMaxTile(getMaxTile(initial));
    setTargetReached(false);
    setGameOver(false);
  };

  // Keyboard
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const keyMap: Record<string, 'up' | 'down' | 'left' | 'right'> = {
        ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      };
      if (keyMap[e.key]) {
        e.preventDefault();
        handleMove(keyMap[e.key]);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleMove]);

  // Touch/swipe
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    };

    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault();
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!touchStartRef.current) return;
      
      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - touchStartRef.current.x;
      const deltaY = touch.clientY - touchStartRef.current.y;
      const absX = Math.abs(deltaX);
      const absY = Math.abs(deltaY);

      if (Math.max(absX, absY) > SWIPE_THRESHOLD) {
        if (absX > absY) {
          handleMove(deltaX > 0 ? 'right' : 'left');
        } else {
          handleMove(deltaY > 0 ? 'down' : 'up');
        }
      }
      touchStartRef.current = null;
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
    };
  }, [handleMove]);

  const getTileStyle = (value: number) => {
    const styles: Record<number, { bg: string; text: string; glow: boolean }> = {
      2: { bg: '#e8dfd5', text: '#776e65', glow: false },
      4: { bg: '#ede0c8', text: '#776e65', glow: false },
      8: { bg: '#f2b179', text: '#f9f6f2', glow: false },
      16: { bg: '#f59563', text: '#f9f6f2', glow: false },
      32: { bg: '#f67c5f', text: '#f9f6f2', glow: true },
      64: { bg: '#f65e3b', text: '#f9f6f2', glow: true },
      128: { bg: '#edcf72', text: '#f9f6f2', glow: true },
      256: { bg: '#edcc61', text: '#f9f6f2', glow: true },
      512: { bg: '#edc850', text: '#f9f6f2', glow: true },
      1024: { bg: '#edc53f', text: '#f9f6f2', glow: true },
      2048: { bg: '#edc22e', text: '#f9f6f2', glow: true },
    };
    return styles[value] || { bg: '#3c3a32', text: '#f9f6f2', glow: true };
  };

  if (!initialized) return null;

  const gap = 8;
  const padding = 16;

  return (
    <div 
      ref={containerRef}
      className="fixed inset-0 overflow-hidden select-none flex flex-col"
      style={{
        background: 'linear-gradient(180deg, #87CEEB 0%, #F4D03F 60%, #E9967A 100%)',
        touchAction: 'none',
      }}
    >
      {/* Decorative elements */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[15%] left-[8%] w-20 h-20 rounded-full bg-yellow-200/40" />
        <div className="absolute top-[10%] right-[12%] w-28 h-28 rounded-full bg-orange-200/30" />
        <div className="absolute top-[35%] left-[5%] w-16 h-16 rounded-full bg-amber-300/30" />
        <div className="absolute top-[25%] right-[5%] w-12 h-12 rounded-full bg-yellow-100/40" />
      </div>

      {/* Top UI */}
      <div className="relative z-20 pt-[env(safe-area-inset-top)] px-4">
        <div className="flex items-center justify-between py-4">
          <div className="text-5xl font-bold text-gray-800">{maxTile}</div>
          <div className="flex gap-2">
            {MILESTONES.map(val => (
              <div 
                key={val}
                className={`w-11 h-11 rounded-full flex items-center justify-center text-xs font-bold transition-all
                  ${maxTile >= val ? 'bg-amber-400 text-white shadow-lg' : 'bg-white/60 text-gray-500'}`}
              >
                {val}
              </div>
            ))}
          </div>
          <button
            onClick={() => router.push('/')}
            className="w-11 h-11 rounded-xl bg-gray-800/80 flex items-center justify-center active:scale-95 transition-transform"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>
      </div>

      {/* Target reached notification */}
      {targetReached && !gameOver && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div className="bg-green-500 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg">
            ✓ Цель достигнута!
          </div>
        </div>
      )}

      {/* Grid container - centered */}
      <div className="flex-1 flex items-center justify-center px-4 pb-[env(safe-area-inset-bottom)]">
        <div 
          ref={gridRef}
          className="relative rounded-2xl"
          style={{
            width: `min(calc(100vw - ${padding * 2}px), calc(100vh - 200px), 400px)`,
            height: `min(calc(100vw - ${padding * 2}px), calc(100vh - 200px), 400px)`,
            backgroundColor: 'rgba(187, 173, 160, 0.6)',
            padding: gap,
          }}
        >
          {/* Background cells */}
          <div 
            className="grid h-full w-full"
            style={{ 
              gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
              gap: gap,
            }}
          >
            {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => (
              <div
                key={i}
                className="rounded-lg bg-[rgba(238,228,218,0.35)]"
              />
            ))}
          </div>

          {/* Tiles */}
          {tiles.map(tile => {
            const style = getTileStyle(tile.value);
            const cellSize = `calc((100% - ${gap * (GRID_SIZE + 1)}px) / ${GRID_SIZE})`;
            const x = `calc(${tile.position.col} * (100% - ${gap}px) / ${GRID_SIZE} + ${gap}px)`;
            const y = `calc(${tile.position.row} * (100% - ${gap}px) / ${GRID_SIZE} + ${gap}px)`;
            
            return (
              <div
                key={tile.id}
                className="absolute rounded-lg flex items-center justify-center font-bold"
                style={{
                  left: x,
                  top: y,
                  width: cellSize,
                  height: cellSize,
                  backgroundColor: style.bg,
                  color: style.text,
                  boxShadow: style.glow ? `0 0 20px ${style.bg}` : 'none',
                  fontSize: tile.value >= 1000 ? '1.2rem' : tile.value >= 100 ? '1.5rem' : '2rem',
                  transition: 'left 0.12s ease-out, top 0.12s ease-out',
                  animation: tile.isNew ? 'tileAppear 0.15s ease-out' : tile.mergedFrom ? 'tileMerge 0.15s ease-out' : 'none',
                  zIndex: tile.mergedFrom ? 10 : 1,
                }}
              >
                {tile.value}
              </div>
            );
          })}
        </div>
      </div>

      {/* Game Over overlay */}
      {gameOver && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-8 text-center max-w-xs w-full">
            <div className="text-5xl mb-4">{targetReached ? '🎉' : '😔'}</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              {targetReached ? 'Отлично!' : 'Нет ходов'}
            </h2>
            <p className="text-gray-600 mb-6">Лучший блок: {maxTile}</p>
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

      <style jsx>{`
        @keyframes tileAppear {
          0% { transform: scale(0); opacity: 0; }
          50% { transform: scale(1.1); }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes tileMerge {
          0% { transform: scale(1); }
          50% { transform: scale(1.15); }
          100% { transform: scale(1); }
        }
      `}</style>
    </div>
  );
}
