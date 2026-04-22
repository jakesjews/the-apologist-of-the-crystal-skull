export type DifficultyProfile = {
  level: number;
  jaredIntensity: number;
  subtletyThreshold: number;
  requiredPersuasion: number;
  exchangesPerMatch: number;
  hiveMindPressure: number;
};

function logistic(x: number, k: number, x0: number) {
  return 1 / (1 + Math.exp(-k * (x - x0)));
}

export function profile(rawLevel: number): DifficultyProfile {
  const level = Math.max(1, Math.floor(rawLevel));

  const jaredIntensity = Math.min(
    0.98,
    0.35 + logistic(level, 0.18, 6) * 0.6,
  );

  const subtletyThreshold = Math.min(
    0.95,
    0.18 + logistic(level, 0.2, 8) * 0.75,
  );

  const requiredPersuasion = Math.min(
    92,
    Math.round(42 + logistic(level, 0.18, 7) * 50),
  );

  const exchangesPerMatch = Math.min(8, 3 + Math.floor((level - 1) / 3));

  const hiveMindPressure = Math.min(
    0.9,
    0.4 + logistic(level, 0.15, 5) * 0.5,
  );

  return {
    level,
    jaredIntensity,
    subtletyThreshold,
    requiredPersuasion,
    exchangesPerMatch,
    hiveMindPressure,
  };
}

export function levelLabel(level: number): string {
  if (level <= 2) return "Fanpost Scuffle";
  if (level <= 5) return "Discord Dustup";
  if (level <= 9) return "Podcast Tiff";
  if (level <= 14) return "Letterboxd Siege";
  if (level <= 20) return "Criterion Trial";
  if (level <= 30) return "Oxford Debate";
  if (level <= 45) return "Senatorial Hearing";
  return "Apologetics Councils Eternal";
}
