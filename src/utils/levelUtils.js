/**
 * Level Calculation Utilities
 * Based on a typical RPG curve where XP needed for next level increases.
 * Formula: Level = Floor(SquareRoot(XP / 100))
 * Inverse: XP = 100 * Level^2
 */

const XP_CONFIG = {
  LEVEL_BASE: 100,
  LEVEL_MULTIPLIER: 1.5,
};

export const calculateXpForLevel = (level) => {
  if (level <= 1) return 0; // Fixes current level XP issue starting at 0
  return Math.floor(
    XP_CONFIG.LEVEL_BASE * Math.pow(level, XP_CONFIG.LEVEL_MULTIPLIER),
  );
};

export const calculateLevel = (totalXp) => {
  if (!totalXp || totalXp < 0) return 1;

  let level = 1;
  let xpNeeded = calculateXpForLevel(level);

  while (totalXp >= xpNeeded) {
    level++;
    xpNeeded = calculateXpForLevel(level);
  }

  return level - 1 > 0 ? level - 1 : 1;
};

export const getNextLevelXp = (level) => {
  return calculateXpForLevel(level + 1);
};

export const getLevelProgress = (xp) => {
  const currentLevel = calculateLevel(xp);
  const currentLevelXp = calculateXpForLevel(currentLevel);
  const nextLevelXp = getNextLevelXp(currentLevel);

  const xpInCurrentLevel = xp - currentLevelXp;
  const xpNeededForNextLevel = nextLevelXp - currentLevelXp;

  if (xpNeededForNextLevel === 0) return 100; // Cap at max level if logic allowed

  const progress = (xpInCurrentLevel / xpNeededForNextLevel) * 100;
  return Math.min(Math.max(progress, 0), 100); // Clamp between 0-100
};

export const formatXp = (xp) => {
  if (xp >= 1000000) return (xp / 1000000).toFixed(1) + "M";
  if (xp >= 1000) return (xp / 1000).toFixed(1) + "k";
  return xp.toString();
};
