export interface Category {
  id: number;
  name: string;
  coefficient: number;
}

export interface Book {
  id: number;
  title: string;
  author: string;
  category_id: number;
  category_name?: string;
  category_coefficient?: number;
  format: 'S' | 'M' | 'L' | 'XL';
  pages: number;
  xp?: number;
}

export interface Profile {
  id: number;
  name: string;
  total_xp: number;
  avatar_id: string;
  last_avatar_change_level: number;
}

export const FORMAT_COEFFICIENTS = {
  S: 0.9,
  M: 1.0,
  L: 1.1,
  XL: 1.2
};

export const TITLES = [
  "Reader",
  "Seeker",
  "Bookwalker",
  "Lorekeeper",
  "Scholar",
  "Archivist",
  "Master Archivist",
  "Loremaster",
  "Sage",
  "Grand Sage"
];

export function calculateLevelInfo(totalXp: number) {
  let currentLevel = 1;
  let xpStart = 0;
  const base = 1000;
  const step = 1000;

  while (true) {
    const xpNeededForNext = base + step * currentLevel;
    const xpNext = xpStart + xpNeededForNext;

    if (totalXp < xpNext || currentLevel >= 20) {
      const titleIndex = Math.min(currentLevel - 1, TITLES.length - 1);
      return {
        level: currentLevel,
        xpStart,
        xpNext,
        title: TITLES[titleIndex],
        progress: ((totalXp - xpStart) / (xpNext - xpStart)) * 100
      };
    }

    xpStart = xpNext;
    currentLevel++;
  }
}
