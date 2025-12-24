'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { setGameCompleted } from '@/lib/game-progress';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';

const GRID_SIZE = 8;
const TARGET_SCORE = 100;
const SWIPE_THRESHOLD = 15;
const POINTS_PER_MATCH = 5;
const GAME_DURATION = 180; // 3 minutes in seconds
const MILESTONES = [100, 200, 300];

const SYMBOLS = ['🎄', '⭐', '🔴', '❄️', '🎁'];

type Cell = {
  symbol: string;
  id: number;
  isRemoving?: boolean;
  offsetY?: number;
};

type Grid = Cell[][];
type SwapAnimation = {
  from: [number, number];
  to: [number, number];
} | null;

let cellIdCounter = 0;

function createCell(symbol?: string): Cell {
  return {
    symbol: symbol ?? SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
    id: cellIdCounter++,
  };
}

function createGrid(): Grid {
  const grid: Grid = [];
  for (let i = 0; i < GRID_SIZE; i++) {
    grid[i] = [];
    for (let j = 0; j < GRID_SIZE; j++) {
      grid[i][j] = createCell();
    }
  }
  return removeInitialMatches(grid);
}

function removeInitialMatches(grid: Grid): Grid {
  let hasMatches = true;
  while (hasMatches) {
    hasMatches = false;
    for (let i = 0; i < GRID_SIZE; i++) {
      for (let j = 0; j < GRID_SIZE; j++) {
        if (j >= 2 && grid[i][j].symbol === grid[i][j-1].symbol && grid[i][j].symbol === grid[i][j-2].symbol) {
          grid[i][j] = createCell();
          hasMatches = true;
        }
        if (i >= 2 && grid[i][j].symbol === grid[i-1][j].symbol && grid[i][j].symbol === grid[i-2][j].symbol) {
          grid[i][j] = createCell();
          hasMatches = true;
        }
      }
    }
  }
  return grid;
}

function findMatches(grid: Grid): Set<string> {
  const matches = new Set<string>();

  for (let i = 0; i < GRID_SIZE; i++) {
    for (let j = 0; j < GRID_SIZE - 2; j++) {
      if (grid[i][j].symbol && 
          grid[i][j].symbol === grid[i][j + 1].symbol &&
          grid[i][j].symbol === grid[i][j + 2].symbol) {
        matches.add(`${i},${j}`);
        matches.add(`${i},${j + 1}`);
        matches.add(`${i},${j + 2}`);
        if (j + 3 < GRID_SIZE && grid[i][j].symbol === grid[i][j + 3].symbol) matches.add(`${i},${j + 3}`);
        if (j + 4 < GRID_SIZE && grid[i][j].symbol === grid[i][j + 4].symbol) matches.add(`${i},${j + 4}`);
      }
    }
  }

  for (let i = 0; i < GRID_SIZE - 2; i++) {
    for (let j = 0; j < GRID_SIZE; j++) {
      if (grid[i][j].symbol &&
          grid[i][j].symbol === grid[i + 1][j].symbol &&
          grid[i][j].symbol === grid[i + 2][j].symbol) {
        matches.add(`${i},${j}`);
        matches.add(`${i + 1},${j}`);
        matches.add(`${i + 2},${j}`);
        if (i + 3 < GRID_SIZE && grid[i][j].symbol === grid[i + 3][j].symbol) matches.add(`${i + 3},${j}`);
        if (i + 4 < GRID_SIZE && grid[i][j].symbol === grid[i + 4][j].symbol) matches.add(`${i + 4},${j}`);
      }
    }
  }

  return matches;
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function Match3() {
  const router = useRouter();
  const [grid, setGrid] = useState<Grid>(() => createGrid());
  const [score, setScore] = useState(0);
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
  const [targetReached, setTargetReached] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [swapAnim, setSwapAnim] = useState<SwapAnimation>(null);
  const [showPoints, setShowPoints] = useState<{ x: number; y: number; points: number } | null>(null);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  
  const touchStartRef = useRef<{ x: number; y: number; row: number; col: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const scoreRef = useRef(0);

  // Timer
  useEffect(() => {
    if (gameOver) return;
    
    const timer = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          setGameOver(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameOver]);

  const processMatches = useCallback(async (currentGrid: Grid, combo: number = 0): Promise<Grid> => {
    const matches = findMatches(currentGrid);
    if (matches.size === 0) {
      setIsAnimating(false);
      return currentGrid;
    }

    setIsAnimating(true);

    const animatedGrid = currentGrid.map(row => row.map(cell => ({ ...cell })));
    matches.forEach(key => {
      const [i, j] = key.split(',').map(Number);
      animatedGrid[i][j].isRemoving = true;
    });
    setGrid(animatedGrid);

    await new Promise(resolve => setTimeout(resolve, 250));

    const basePoints = matches.size * POINTS_PER_MATCH;
    const comboMultiplier = 1 + combo * 0.5;
    const points = Math.floor(basePoints * comboMultiplier);
    
    if (gridContainerRef.current) {
      const rect = gridContainerRef.current.getBoundingClientRect();
      setShowPoints({ x: rect.width / 2, y: rect.height / 2, points });
      setTimeout(() => setShowPoints(null), 700);
    }

    scoreRef.current += points;
    setScore(scoreRef.current);
    
    // Check target (save progress once)
    if (scoreRef.current >= TARGET_SCORE && !targetReached) {
      setTargetReached(true);
      setGameCompleted('match3');
    }

    const clearedGrid = currentGrid.map(row => row.map(cell => ({ ...cell })));
    matches.forEach(key => {
      const [i, j] = key.split(',').map(Number);
      clearedGrid[i][j] = { symbol: '', id: cellIdCounter++ };
    });

    const droppedGrid = clearedGrid.map(row => row.map(cell => ({ ...cell })));
    for (let j = 0; j < GRID_SIZE; j++) {
      let emptySpaces = 0;
      for (let i = GRID_SIZE - 1; i >= 0; i--) {
        if (droppedGrid[i][j].symbol === '') {
          emptySpaces++;
        } else if (emptySpaces > 0) {
          droppedGrid[i + emptySpaces][j] = { 
            ...droppedGrid[i][j],
            offsetY: -emptySpaces * 100,
          };
          droppedGrid[i][j] = { symbol: '', id: cellIdCounter++ };
        }
      }
      for (let i = 0; i < GRID_SIZE; i++) {
        if (droppedGrid[i][j].symbol === '') {
          droppedGrid[i][j] = { 
            ...createCell(),
            offsetY: -(i + 1) * 100,
          };
        }
      }
    }

    setGrid(droppedGrid);
    await new Promise(resolve => setTimeout(resolve, 50));
    
    const settledGrid = droppedGrid.map(row => row.map(cell => ({ ...cell, offsetY: 0 })));
    setGrid(settledGrid);

    await new Promise(resolve => setTimeout(resolve, 250));

    return processMatches(settledGrid, combo + 1);
  }, [targetReached]);

  useEffect(() => {
    const timer = setTimeout(() => processMatches(grid), 400);
    return () => clearTimeout(timer);
  }, []);

  const swapCells = useCallback(async (row1: number, col1: number, row2: number, col2: number) => {
    if (isAnimating || gameOver) return;

    setSwapAnim({ from: [row1, col1], to: [row2, col2] });
    setIsAnimating(true);

    await new Promise(resolve => setTimeout(resolve, 180));

    const newGrid = grid.map(row => row.map(cell => ({ ...cell })));
    [newGrid[row1][col1], newGrid[row2][col2]] = [newGrid[row2][col2], newGrid[row1][col1]];

    setSwapAnim(null);
    setGrid(newGrid);
    setSelectedCell(null);
    
    await processMatches(newGrid);
  }, [grid, isAnimating, gameOver, processMatches]);

  const handleCellClick = (row: number, col: number) => {
    if (isAnimating || gameOver) return;

    if (selectedCell === null) {
      setSelectedCell([row, col]);
    } else {
      const [selectedRow, selectedCol] = selectedCell;
      const isAdjacent =
        (Math.abs(row - selectedRow) === 1 && col === selectedCol) ||
        (Math.abs(col - selectedCol) === 1 && row === selectedRow);

      if (isAdjacent) {
        swapCells(selectedRow, selectedCol, row, col);
      } else {
        setSelectedCell([row, col]);
      }
    }
  };

  const handleTouchStart = (e: React.TouchEvent, row: number, col: number) => {
    if (isAnimating || gameOver) return;
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, row, col };
    setSelectedCell([row, col]);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || isAnimating || gameOver) return;
    
    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    const { row, col } = touchStartRef.current;
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);

    if (Math.max(absX, absY) > SWIPE_THRESHOLD) {
      let targetRow = row;
      let targetCol = col;

      if (absX > absY) {
        targetCol = deltaX > 0 ? col + 1 : col - 1;
      } else {
        targetRow = deltaY > 0 ? row + 1 : row - 1;
      }

      if (targetRow >= 0 && targetRow < GRID_SIZE && targetCol >= 0 && targetCol < GRID_SIZE) {
        swapCells(row, col, targetRow, targetCol);
      }
    }

    touchStartRef.current = null;
    setSelectedCell(null);
  };

  const [cellSize, setCellSize] = useState(40);
  
  useEffect(() => {
    const updateSize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const padding = 32;
      const gap = 4;
      const availableWidth = vw - padding;
      const availableHeight = vh * 0.5;
      const maxGridSize = Math.min(availableWidth, availableHeight);
      const size = Math.floor((maxGridSize - gap * (GRID_SIZE - 1)) / GRID_SIZE);
      setCellSize(Math.max(32, Math.min(size, 46)));
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const gap = 4;

  const getSwapOffset = (row: number, col: number) => {
    if (!swapAnim) return { x: 0, y: 0 };
    
    const [fromRow, fromCol] = swapAnim.from;
    const [toRow, toCol] = swapAnim.to;
    
    if (row === fromRow && col === fromCol) {
      return {
        x: (toCol - fromCol) * (cellSize + gap),
        y: (toRow - fromRow) * (cellSize + gap),
      };
    }
    if (row === toRow && col === toCol) {
      return {
        x: (fromCol - toCol) * (cellSize + gap),
        y: (fromRow - toRow) * (cellSize + gap),
      };
    }
    return { x: 0, y: 0 };
  };

  const resetGame = () => {
    setGrid(createGrid());
    setScore(0);
    scoreRef.current = 0;
    setTargetReached(false);
    setGameOver(false);
    setTimeLeft(GAME_DURATION);
    setSelectedCell(null);
    setIsAnimating(false);
  };

  return (
    <div 
      ref={containerRef}
      className="fixed inset-0 overflow-hidden select-none flex flex-col"
      style={{
        background: 'linear-gradient(180deg, #0f172a 0%, #1e3a5f 50%, #0f172a 100%)',
        touchAction: 'none',
      }}
    >
      {/* Animated snowflakes - CSS only */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[...Array(25)].map((_, i) => (
          <div
            key={i}
            className="snowflake absolute text-white/30"
            style={{
              left: `${(i * 4.2) % 100}%`,
              fontSize: `${12 + (i % 4) * 5}px`,
              animationDelay: `${(i * 0.4) % 8}s`,
              animationDuration: `${6 + (i % 4) * 2}s`,
            }}
          >
            ❄
          </div>
        ))}
      </div>

      {/* Top UI */}
      <div className="relative z-20 pt-[env(safe-area-inset-top)] px-4">
        <div className="flex items-center justify-between py-3">
          <div className="text-4xl font-bold text-white">{score}</div>
          <div className="flex gap-2">
            {MILESTONES.map(val => (
              <div 
                key={val}
                className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold transition-all
                  ${score >= val ? 'bg-yellow-400 text-gray-800 shadow-lg' : 'bg-white/20 text-white/50'}`}
              >
                {val}
              </div>
            ))}
          </div>
          <button
            onClick={() => router.push('/')}
            className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center active:scale-95 transition-transform"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>
        
        {/* Timer */}
        <div className="flex justify-center mb-2">
          <div className={`px-4 py-1 rounded-full text-lg font-bold ${timeLeft <= 30 ? 'bg-red-500 text-white animate-pulse' : 'bg-white/20 text-white'}`}>
            ⏱ {formatTime(timeLeft)}
          </div>
        </div>
      </div>

      {/* Target reached notification */}
      {targetReached && !gameOver && (
        <div className="absolute top-32 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div className="bg-green-500 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg">
            ✓ Цель достигнута!
          </div>
        </div>
      )}

      {/* Grid - centered */}
      <div className="flex-1 flex items-center justify-center px-4 pb-[env(safe-area-inset-bottom)]">
        <div 
          ref={gridContainerRef}
          className="relative rounded-2xl p-2"
          style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}
        >
          {showPoints && (
            <div 
              className="absolute z-30 text-yellow-400 font-bold text-2xl floatUp pointer-events-none"
              style={{ left: showPoints.x, top: showPoints.y, transform: 'translate(-50%, -50%)' }}
            >
              +{showPoints.points}
            </div>
          )}

          <div 
            className="grid relative"
            style={{ 
              gridTemplateColumns: `repeat(${GRID_SIZE}, ${cellSize}px)`,
              gap: gap,
            }}
          >
            {grid.map((row, i) =>
              row.map((cell, j) => {
                const isSelected = selectedCell && selectedCell[0] === i && selectedCell[1] === j;
                const swapOffset = getSwapOffset(i, j);
                const dropOffset = cell.offsetY || 0;
                
                return (
                  <button
                    key={cell.id}
                    onClick={() => handleCellClick(i, j)}
                    onTouchStart={(e) => handleTouchStart(e, i, j)}
                    onTouchEnd={handleTouchEnd}
                    disabled={isAnimating && !isSelected}
                    style={{ 
                      width: cellSize, 
                      height: cellSize, 
                      fontSize: cellSize * 0.55,
                      transform: `translate(${swapOffset.x}px, ${swapOffset.y + dropOffset}px) scale(${isSelected ? 1.1 : cell.isRemoving ? 0 : 1})`,
                      opacity: cell.isRemoving ? 0 : 1,
                      transition: 'transform 0.18s ease-out, opacity 0.18s',
                    }}
                    className={`
                      flex items-center justify-center rounded-lg
                      ${isSelected ? 'bg-yellow-400/80 shadow-lg shadow-yellow-400/50 z-20' : 'bg-white/15'}
                      active:scale-95
                    `}
                  >
                    {cell.symbol}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Game Over overlay */}
      {gameOver && (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-8 text-center max-w-xs w-full">
            <div className="text-5xl mb-4">{targetReached ? '🎉' : '⏰'}</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              {targetReached ? 'Отлично!' : 'Время вышло!'}
            </h2>
            <p className="text-gray-600 mb-6">Счёт: {score}</p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={resetGame}
                className="px-6 py-3 bg-blue-500 text-white rounded-xl font-semibold active:scale-95 transition-transform"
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
        @keyframes snowfall {
          0% {
            transform: translateY(-20px) rotate(0deg);
            opacity: 0;
          }
          5% {
            opacity: 0.3;
          }
          95% {
            opacity: 0.3;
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
        @keyframes floatUpAnim {
          0% {
            transform: translate(-50%, -50%) scale(0.5);
            opacity: 0;
          }
          20% {
            transform: translate(-50%, -50%) scale(1.2);
            opacity: 1;
          }
          100% {
            transform: translate(-50%, -150%) scale(1);
            opacity: 0;
          }
        }
        .floatUp {
          animation: floatUpAnim 0.7s ease-out forwards;
        }
      `}</style>
    </div>
  );
}
