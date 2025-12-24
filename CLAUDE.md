# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a New Year 2025 themed game collection built with Next.js 16, featuring three mini-games unlocked by entering code words in Russian. Users must complete all three games to see a final congratulations screen.

## Development Commands

```bash
# Development
npm run dev          # Start development server on http://localhost:3000

# Production
npm run build        # Build for production
npm start            # Start production server

# Code Quality
npm run lint         # Run ESLint
```

## Architecture

### Code Word System

Three 5-letter Russian code words unlock games:
- **САЛЮТ** → 2048 game (`/games/2048`)
- **СНЕГА** → Flappy Bird (`/games/flappy`)
- **ШАРИК** → Match-3 game (`/games/match3`)

Code mapping is defined in `app/page.tsx` in the `GAME_CODES` constant.

### Progress Tracking System

Progress is managed via localStorage through `lib/game-progress.ts`:

- **Storage Key**: `'new-year-games-progress'`
- **GameType**: `'game2048' | 'flappyBird' | 'match3'`
- **Key Functions**:
  - `getProgress()`: Returns current progress
  - `setGameCompleted(game)`: Marks a game as completed
  - `isAllGamesCompleted()`: Checks if all games are done
  - `getCompletedGamesCount()`: Returns count of completed games
  - `resetProgress()`: Clears all progress

**Important**: All functions handle SSR gracefully by checking `typeof window === 'undefined'`.

### Game Flow

1. **Home page** (`app/page.tsx`): Pin input for code words, shows progress (X/3 games completed)
2. **Game pages**: Each game tracks completion and calls `setGameCompleted()` when target is reached
3. **Congratulations** (`app/congratulations/page.tsx`): Shown automatically when all games completed

### Game Win Conditions

- **2048**: Reach tile value of 256 (not 2048)
- **Flappy Bird**: Score 10 points
- **Match-3**: Score 100 points

### Component Architecture

**Game Components** (`components/games/`):
- `Game2048.tsx`: 4x4 grid, keyboard controls, merge logic
- `FlappyBird.tsx`: Canvas-based, physics simulation, collision detection
- `Match3.tsx`: 8x8 grid, drag-to-swap, match detection with cascade

**Game Pages** (`app/games/*/page.tsx`):
- Thin wrappers that import and render game components
- Provide page title and instructions

### shadcn/ui Integration

Project uses shadcn/ui with configuration in `components.json`:
- Style: "new-york"
- Installed components: `input-otp`, `button`, `card`
- Path aliases use `@/` prefix (configured in `tsconfig.json`)

To add components:
```bash
npx shadcn@latest add <component-name>
```

### Styling

- Tailwind CSS v4 with custom CSS variables in `app/globals.css`
- New Year theme: blue gradient background (`#0f172a` to `#1e3a8a`)
- Card backgrounds use transparency with backdrop blur
- Color scheme: primary (blue), secondary (gold), accent (cyan)

## Important Implementation Details

### Client Components
All game components and the home page must be client components (`'use client'`) due to:
- localStorage usage
- Event listeners (keyboard, mouse, canvas)
- React hooks (useState, useEffect)

### Congratulations Page
Contains placeholder text:
```
[Здесь будет ваш дополнительный текст поздравления]
```
This is intentionally left for the user to customize later.

### TypeScript Paths
Uses `@/` alias for imports:
```typescript
import { Button } from '@/components/ui/button'
import { getProgress } from '@/lib/game-progress'
```

## Tech Stack

- **Framework**: Next.js 16.1 (App Router)
- **React**: 19.2
- **UI**: shadcn/ui + Radix UI
- **Styling**: Tailwind CSS v4
- **TypeScript**: v5
- **Icons**: lucide-react
