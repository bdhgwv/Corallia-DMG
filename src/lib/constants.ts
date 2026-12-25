export type PowerUpId = 'immunity' | 'any' | 'shield' | 'move' | 'twin';
export type HouseId = 'A' | 'E' | 'I' | 'O' | 'U';

export interface PowerUpDefinition {
  id: PowerUpId;
  name: string;
  desc: string;
  secs: number;
  color: string;
  gradient: string;
  glow: string;
  flair: 'shimmer' | 'wave';
}

export interface CardTone {
  bg: string;
  border: string;
  title: string;
  subtitle: string;
  isDarkCard: boolean;
  emptyBg: string;
  emptyBorder: string;
  emptyText: string;
  lockedBg: string;
  lockedBorder: string;
  lockedText: string;
  spentBg: string;
  spentText: string;
}

export const POWERS: readonly PowerUpDefinition[] = [
  {
    id: 'immunity',
    name: 'Coral Sanctuary',
    desc: 'No attacks on coral',
    secs: 20,
    color: '#f59e0b',
    gradient: 'linear-gradient(135deg, #fff3cc 0%, #ffd266 55%, #f59e0b 100%)',
    glow: 'rgba(245, 158, 11, 0.5)',
    flair: 'shimmer',
  },
  {
    id: 'any',
    name: 'Rainbow Reef',
    desc: 'Use any coloured ball',
    secs: 20,
    color: '#ec4899',
    gradient: 'linear-gradient(135deg, #ff9ed2 0%, #ffe66d 36%, #6ee7e7 72%, #c4b5fd 100%)',
    glow: 'rgba(236, 72, 153, 0.45)',
    flair: 'shimmer',
  },
  {
    id: 'shield',
    name: 'Shell Guard',
    desc: 'Extra cardboard shield',
    secs: 20,
    color: '#ea580c',
    gradient: 'linear-gradient(135deg, #ffd19e 0%, #ff9947 55%, #ea580c 100%)',
    glow: 'rgba(234, 88, 12, 0.48)',
    flair: 'shimmer',
  },
  {
    id: 'move',
    name: 'Free Current',
    desc: 'Defenders can move around',
    secs: 20,
    color: '#0891b2',
    gradient: 'linear-gradient(135deg, #bef7f2 0%, #38d9c8 55%, #0891b2 100%)',
    glow: 'rgba(8, 145, 178, 0.48)',
    flair: 'wave',
  },
  {
    id: 'twin',
    name: 'Twin Tide',
    desc: 'Throw 2 balls at a time',
    secs: 20,
    color: '#65a30d',
    gradient: 'linear-gradient(135deg, #dff9a8 0%, #94e23e 55%, #22c55e 100%)',
    glow: 'rgba(101, 163, 13, 0.45)',
    flair: 'wave',
  },
] as const;

export const DEFAULT_DURATIONS: Record<PowerUpId, number> = {
  immunity: 20,
  any: 20,
  shield: 20,
  move: 20,
  twin: 20,
};

export const ROUNDS: readonly (readonly [number, number])[] = [
  [1, 2],
  [3, 4],
  [5, 6],
] as const;

export const HOUSE_KEYS: readonly HouseId[] = ['A', 'E', 'I', 'O', 'U'] as const;

export const HOUSES: Record<HouseId, string> = {
  A: 'Akila',
  E: 'Eder',
  I: 'Isami',
  O: 'Ora',
  U: 'Uzuri',
};

// Slot 0 = odd CGs (1, 3, 5): bold saturated house color with crisp white text.
// Slot 1 = even CGs (2, 4, 6): lighter bright shade of the exact same house color with deep ink text.
export const HOUSE_CARD_TONES: Record<HouseId, [CardTone, CardTone]> = {
  // Akila — Red
  A: [
    {
      bg: '#dc2626',
      border: '#991b1b',
      title: '#ffffff',
      subtitle: '#fee2e2',
      isDarkCard: true,
      emptyBg: 'rgba(255,255,255,0.12)',
      emptyBorder: 'rgba(255,255,255,0.38)',
      emptyText: '#ffe4e6',
      lockedBg: 'rgba(255,255,255,0.12)',
      lockedBorder: 'rgba(255,255,255,0.45)',
      lockedText: '#fff1f2',
      spentBg: 'rgba(0,0,0,0.22)',
      spentText: 'rgba(255,255,255,0.72)',
    },
    {
      bg: '#fee2e2',
      border: '#ef4444',
      title: '#991b1b',
      subtitle: '#b91c1c',
      isDarkCard: false,
      emptyBg: 'rgba(255,255,255,0.55)',
      emptyBorder: 'rgba(220,38,38,0.32)',
      emptyText: '#b91c1c',
      lockedBg: 'rgba(255,255,255,0.52)',
      lockedBorder: 'rgba(220,38,38,0.38)',
      lockedText: '#991b1b',
      spentBg: 'rgba(153,27,27,0.1)',
      spentText: 'rgba(153,27,27,0.6)',
    },
  ],
  // Eder — Green
  E: [
    {
      bg: '#16a34a',
      border: '#14532d',
      title: '#ffffff',
      subtitle: '#dcfce7',
      isDarkCard: true,
      emptyBg: 'rgba(255,255,255,0.14)',
      emptyBorder: 'rgba(255,255,255,0.4)',
      emptyText: '#ecfdf5',
      lockedBg: 'rgba(255,255,255,0.14)',
      lockedBorder: 'rgba(255,255,255,0.46)',
      lockedText: '#f0fdf4',
      spentBg: 'rgba(0,0,0,0.22)',
      spentText: 'rgba(255,255,255,0.74)',
    },
    {
      bg: '#dcfce7',
      border: '#22c55e',
      title: '#14532d',
      subtitle: '#15803d',
      isDarkCard: false,
      emptyBg: 'rgba(255,255,255,0.58)',
      emptyBorder: 'rgba(22,163,74,0.32)',
      emptyText: '#15803d',
      lockedBg: 'rgba(255,255,255,0.55)',
      lockedBorder: 'rgba(22,163,74,0.38)',
      lockedText: '#14532d',
      spentBg: 'rgba(20,83,45,0.1)',
      spentText: 'rgba(20,83,45,0.6)',
    },
  ],
  // Isami — Orange
  I: [
    {
      bg: '#ea580c',
      border: '#9a3412',
      title: '#ffffff',
      subtitle: '#ffedd5',
      isDarkCard: true,
      emptyBg: 'rgba(255,255,255,0.14)',
      emptyBorder: 'rgba(255,255,255,0.42)',
      emptyText: '#fff7ed',
      lockedBg: 'rgba(255,255,255,0.14)',
      lockedBorder: 'rgba(255,255,255,0.48)',
      lockedText: '#fff7ed',
      spentBg: 'rgba(0,0,0,0.22)',
      spentText: 'rgba(255,255,255,0.74)',
    },
    {
      bg: '#ffedd5',
      border: '#f97316',
      title: '#9a3412',
      subtitle: '#c2410c',
      isDarkCard: false,
      emptyBg: 'rgba(255,255,255,0.58)',
      emptyBorder: 'rgba(234,88,12,0.32)',
      emptyText: '#c2410c',
      lockedBg: 'rgba(255,255,255,0.55)',
      lockedBorder: 'rgba(234,88,12,0.4)',
      lockedText: '#9a3412',
      spentBg: 'rgba(154,52,18,0.1)',
      spentText: 'rgba(154,52,18,0.6)',
    },
  ],
  // Ora — Blue
  O: [
    {
      bg: '#0284c7',
      border: '#075985',
      title: '#ffffff',
      subtitle: '#e0f2fe',
      isDarkCard: true,
      emptyBg: 'rgba(255,255,255,0.14)',
      emptyBorder: 'rgba(255,255,255,0.4)',
      emptyText: '#f0f9ff',
      lockedBg: 'rgba(255,255,255,0.14)',
      lockedBorder: 'rgba(255,255,255,0.46)',
      lockedText: '#f0f9ff',
      spentBg: 'rgba(0,0,0,0.22)',
      spentText: 'rgba(255,255,255,0.74)',
    },
    {
      bg: '#e0f2fe',
      border: '#0ea5e9',
      title: '#075985',
      subtitle: '#0369a1',
      isDarkCard: false,
      emptyBg: 'rgba(255,255,255,0.6)',
      emptyBorder: 'rgba(2,132,199,0.32)',
      emptyText: '#0369a1',
      lockedBg: 'rgba(255,255,255,0.58)',
      lockedBorder: 'rgba(2,132,199,0.38)',
      lockedText: '#075985',
      spentBg: 'rgba(7,89,133,0.1)',
      spentText: 'rgba(7,89,133,0.6)',
    },
  ],
  // Uzuri — Purple
  U: [
    {
      bg: '#9333ea',
      border: '#581c87',
      title: '#ffffff',
      subtitle: '#f3e8ff',
      isDarkCard: true,
      emptyBg: 'rgba(255,255,255,0.14)',
      emptyBorder: 'rgba(255,255,255,0.4)',
      emptyText: '#faf5ff',
      lockedBg: 'rgba(255,255,255,0.14)',
      lockedBorder: 'rgba(255,255,255,0.46)',
      lockedText: '#faf5ff',
      spentBg: 'rgba(0,0,0,0.22)',
      spentText: 'rgba(255,255,255,0.74)',
    },
    {
      bg: '#f3e8ff',
      border: '#a855f7',
      title: '#581c87',
      subtitle: '#7e22ce',
      isDarkCard: false,
      emptyBg: 'rgba(255,255,255,0.6)',
      emptyBorder: 'rgba(147,51,234,0.32)',
      emptyText: '#7e22ce',
      lockedBg: 'rgba(255,255,255,0.58)',
      lockedBorder: 'rgba(147,51,234,0.38)',
      lockedText: '#581c87',
      spentBg: 'rgba(88,28,135,0.1)',
      spentText: 'rgba(88,28,135,0.6)',
    },
  ],
};

export const ADMIN_EMAIL = 'ongenqi345@gmail.com';
export const LOCAL_PREFS_KEY = 'corallia-powerups-prefs-v1';
export const SLIDE_COUNT = 3;

export interface PowerUpUse {
  round: number;
  cg: string;
  powerId: PowerUpId;
  earned: true;
  start?: number;
  end?: number;
  stopped?: boolean;
}

export interface GameSettings {
  dur: Record<PowerUpId, number>;
  allowAllVerified: boolean;
}

export interface LocalPrefs {
  round: number;
  mute: boolean;
}

export function buildUseKey(round: number, cg: string, powerId: PowerUpId): string {
  return `r${round}-${cg}-${powerId}`;
}

export function isPowerUpActive(use: PowerUpUse | undefined, now: number): boolean {
  return Boolean(use && !use.stopped && typeof use.end === 'number' && use.end > now);
}

export function clampDuration(raw: number): number {
  if (!Number.isFinite(raw)) return 20;
  return Math.max(1, Math.min(600, Math.round(raw)));
}
