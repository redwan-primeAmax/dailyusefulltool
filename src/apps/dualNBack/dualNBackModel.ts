export type DualNBackMode = 'dual' | 'position' | 'audio';
export type SpeedPreset = 'fast' | 'normal' | 'relaxed';

export interface DualNBackSettings {
  nLevel: number; // 1..6 steps back
  soundEnabled: boolean;
  mode: DualNBackMode;
  trials: number; // 15 | 20 | 25 | 30
  speed: SpeedPreset;
  gridSize: number; // px width of 3x3 grid (220..356)
  showLetterCue: boolean;
  adaptiveLevel: boolean;
  streak: number;
  bestStreak: number;
  lastPlayedDate: string | null;
  totalSessions: number;
  highestN: number;
  bestAccuracy: number;
}

export const MIN_GRID_SIZE = 220;
export const MAX_GRID_SIZE = 356;
export const DEFAULT_GRID_SIZE = 280;

export const DEFAULT_DUAL_N_BACK: DualNBackSettings = {
  nLevel: 2,
  soundEnabled: true,
  mode: 'dual',
  trials: 20,
  speed: 'normal',
  gridSize: DEFAULT_GRID_SIZE,
  showLetterCue: true,
  adaptiveLevel: true,
  streak: 0,
  bestStreak: 0,
  lastPlayedDate: null,
  totalSessions: 0,
  highestN: 1,
  bestAccuracy: 0,
};

export const LETTERS = ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T'] as const;
export type StimulusLetter = (typeof LETTERS)[number];

export const SPEED_MS: Record<SpeedPreset, { intervalMs: number; showMs: number; label: string }> = {
  fast: { intervalMs: 2000, showMs: 650, label: 'Fast (2.0s)' },
  normal: { intervalMs: 2600, showMs: 850, label: 'Normal (2.6s)' },
  relaxed: { intervalMs: 3300, showMs: 1050, label: 'Relaxed (3.3s)' },
};

export interface NBackTrial {
  index: number;
  position: number; // 0..8 in 3x3 grid
  letter: StimulusLetter;
  isPosMatch: boolean;
  isAudioMatch: boolean;
}

export interface TrialResponse {
  posPressed: boolean;
  audioPressed: boolean;
}

export interface ModalityStats {
  hits: number;
  misses: number;
  falseAlarms: number;
  correctRejections: number;
  accuracy: number; // 0..100
}

export interface SessionSummary {
  nLevel: number;
  mode: DualNBackMode;
  totalTrials: number;
  position: ModalityStats;
  audio: ModalityStats;
  combinedAccuracy: number; // 0..100
  recommendLevelUp: boolean;
  recommendLevelDown: boolean;
}

/**
 * Generates a balanced sequence of Dual N-Back trials.
 * Guarantees realistic match rates (~30% per active channel) for indices >= nLevel.
 */
export function generateSequence(
  nLevel: number,
  trials: number,
  rng: () => number = Math.random,
): NBackTrial[] {
  const safeN = Math.max(1, Math.min(6, Math.floor(nLevel)));
  const safeTrials = Math.max(safeN + 4, Math.floor(trials));
  const seq: NBackTrial[] = [];

  for (let i = 0; i < safeTrials; i++) {
    let position = Math.floor(rng() * 9);
    let letter: StimulusLetter = LETTERS[Math.floor(rng() * LETTERS.length)];

    if (i >= safeN) {
      const ref = seq[i - safeN];
      const forcePosMatch = rng() < 0.3;
      const forceAudioMatch = rng() < 0.3;

      if (forcePosMatch) {
        position = ref.position;
      } else if (position === ref.position) {
        position = (position + 1 + Math.floor(rng() * 8)) % 9;
      }

      if (forceAudioMatch) {
        letter = ref.letter;
      } else if (letter === ref.letter) {
        const refIdx = LETTERS.indexOf(ref.letter);
        letter = LETTERS[(refIdx + 1 + Math.floor(rng() * (LETTERS.length - 1))) % LETTERS.length];
      }
    }

    const isPosMatch = i >= safeN && position === seq[i - safeN].position;
    const isAudioMatch = i >= safeN && letter === seq[i - safeN].letter;

    seq.push({ index: i, position, letter, isPosMatch, isAudioMatch });
  }

  return seq;
}

function scoreChannel(
  trials: readonly NBackTrial[],
  responses: readonly TrialResponse[],
  nLevel: number,
  channel: 'position' | 'audio',
): ModalityStats {
  let hits = 0;
  let misses = 0;
  let falseAlarms = 0;
  let correctRejections = 0;

  for (let i = nLevel; i < trials.length; i++) {
    const t = trials[i];
    const r = responses[i] ?? { posPressed: false, audioPressed: false };
    const isTarget = channel === 'position' ? t.isPosMatch : t.isAudioMatch;
    const pressed = channel === 'position' ? r.posPressed : r.audioPressed;

    if (isTarget && pressed) hits += 1;
    else if (isTarget && !pressed) misses += 1;
    else if (!isTarget && pressed) falseAlarms += 1;
    else correctRejections += 1;
  }

  const denom = hits + misses + falseAlarms;
  const accuracy = denom === 0 ? 100 : Math.round((hits / denom) * 100);
  return { hits, misses, falseAlarms, correctRejections, accuracy };
}

export interface LiveAccuracyStats {
  accuracy: number;
  posAccuracy: number;
  audioAccuracy: number;
  evaluatedEvents: number;
}

function scoreLiveChannel(
  trials: readonly NBackTrial[],
  responses: readonly TrialResponse[],
  currentIndex: number,
  nLevel: number,
  channel: 'position' | 'audio',
): { accuracy: number; events: number } {
  let hits = 0;
  let misses = 0;
  let falseAlarms = 0;

  const completedEnd = Math.min(currentIndex, trials.length);
  for (let i = nLevel; i < completedEnd; i++) {
    const t = trials[i];
    const r = responses[i] ?? { posPressed: false, audioPressed: false };
    const isTarget = channel === 'position' ? t.isPosMatch : t.isAudioMatch;
    const pressed = channel === 'position' ? r.posPressed : r.audioPressed;

    if (isTarget && pressed) hits += 1;
    else if (isTarget && !pressed) misses += 1;
    else if (!isTarget && pressed) falseAlarms += 1;
  }

  // Evaluate immediate press on the currently active trial without penalizing before timeout
  if (currentIndex >= nLevel && currentIndex < trials.length) {
    const t = trials[currentIndex];
    const r = responses[currentIndex];
    if (t && r) {
      const isTarget = channel === 'position' ? t.isPosMatch : t.isAudioMatch;
      const pressed = channel === 'position' ? r.posPressed : r.audioPressed;
      if (pressed) {
        if (isTarget) hits += 1;
        else falseAlarms += 1;
      }
    }
  }

  const denom = hits + misses + falseAlarms;
  const accuracy = denom === 0 ? 100 : Math.round((hits / denom) * 100);
  return { accuracy, events: denom };
}

/**
 * Computes real-time accuracy percentage based on completed trials and any immediate taps on the active trial.
 */
export function computeLiveSummary(
  trials: readonly NBackTrial[],
  responses: readonly TrialResponse[],
  currentIndex: number,
  nLevel: number,
  mode: DualNBackMode,
): LiveAccuracyStats {
  const pos = scoreLiveChannel(trials, responses, currentIndex, nLevel, 'position');
  const audio = scoreLiveChannel(trials, responses, currentIndex, nLevel, 'audio');

  let accuracy = 100;
  let evaluatedEvents = pos.events + audio.events;
  if (mode === 'position') {
    accuracy = pos.accuracy;
    evaluatedEvents = pos.events;
  } else if (mode === 'audio') {
    accuracy = audio.accuracy;
    evaluatedEvents = audio.events;
  } else {
    accuracy = Math.round((pos.accuracy + audio.accuracy) / 2);
  }

  return {
    accuracy,
    posAccuracy: pos.accuracy,
    audioAccuracy: audio.accuracy,
    evaluatedEvents,
  };
}

export function summarizeSession(
  trials: readonly NBackTrial[],
  responses: readonly TrialResponse[],
  nLevel: number,
  mode: DualNBackMode,
): SessionSummary {
  const position = scoreChannel(trials, responses, nLevel, 'position');
  const audio = scoreChannel(trials, responses, nLevel, 'audio');

  let combinedAccuracy = 100;
  if (mode === 'position') combinedAccuracy = position.accuracy;
  else if (mode === 'audio') combinedAccuracy = audio.accuracy;
  else combinedAccuracy = Math.round((position.accuracy + audio.accuracy) / 2);

  return {
    nLevel,
    mode,
    totalTrials: trials.length,
    position,
    audio,
    combinedAccuracy,
    recommendLevelUp: combinedAccuracy >= 80 && nLevel < 6,
    recommendLevelDown: combinedAccuracy < 50 && nLevel > 1,
  };
}

/**
 * Updates daily/session streak cleanly:
 * - First session or consecutive calendar day: streak + 1 (or stays >= 1 if same day).
 * - If gap > 1 day: resets streak to 1.
 */
export function computeUpdatedStreak(
  currentStreak: number,
  bestStreak: number,
  lastPlayedDate: string | null,
  todayKey: string,
): { streak: number; bestStreak: number; lastPlayedDate: string } {
  let nextStreak = 1;
  if (lastPlayedDate === todayKey) {
    nextStreak = Math.max(1, currentStreak);
  } else if (lastPlayedDate) {
    const prev = new Date(`${lastPlayedDate}T00:00:00Z`).getTime();
    const curr = new Date(`${todayKey}T00:00:00Z`).getTime();
    const diffDays = Math.round((curr - prev) / 86_400_000);
    nextStreak = diffDays === 1 ? currentStreak + 1 : 1;
  }
  return {
    streak: nextStreak,
    bestStreak: Math.max(bestStreak, nextStreak),
    lastPlayedDate: todayKey,
  };
}
