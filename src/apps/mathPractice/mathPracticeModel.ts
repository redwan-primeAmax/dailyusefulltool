import type {
  MathOpId,
  MathPracticeSettings,
  MathQuestion,
  OpConfig,
} from './mathPracticeTypes';
import {
  awkwardDigitRatio,
  countAdditionCarries,
  countSubtractionBorrows,
  digitBounds,
  generateAddition,
  generateDivision,
  generateMultiplication,
  generateSubtraction,
  hasBorrowAcrossZero,
  pick,
  randInt,
  type Rng,
} from './mathComplexity';

export {
  awkwardDigitRatio,
  countAdditionCarries,
  countSubtractionBorrows,
  digitBounds,
  hasBorrowAcrossZero,
};

function generatePercentage(
  cfg: OpConfig,
  rng: Rng,
): { expression: string; answer: number; allowsDecimal: boolean } {
  const isThree = cfg.digitsA >= 3;
  if (cfg.complexity === 'easy') {
    const pct = pick([10, 20, 25, 50], rng);
    const base = isThree
      ? pick([100, 120, 160, 200, 240, 300, 400, 500, 600], rng)
      : pick([20, 40, 60, 80], rng);
    return { expression: `${pct}% of ${base}`, answer: (pct * base) / 100, allowsDecimal: false };
  }

  if (cfg.complexity === 'medium') {
    const pct = pick([15, 30, 35, 40, 45, 60, 65, 75, 80], rng);
    const base = isThree
      ? pick([120, 140, 160, 180, 220, 240, 260, 320, 440], rng)
      : pick([20, 40, 60, 80], rng);
    return { expression: `${pct}% of ${base}`, answer: (pct * base) / 100, allowsDecimal: false };
  }

  if (cfg.complexity === 'hard') {
    const pct = pick([12, 16, 24, 28, 36, 44, 48, 56, 64, 68, 72, 84, 88], rng);
    const base = isThree
      ? pick([125, 150, 175, 225, 250, 275, 325, 350, 375, 425], rng)
      : pick([25, 50, 75], rng);
    return { expression: `${pct}% of ${base}`, answer: (pct * base) / 100, allowsDecimal: false };
  }

  const pct = pick([13, 17, 19, 23, 27, 29, 37, 43, 47, 57, 63, 67, 73, 83, 87], rng);
  const base = isThree
    ? pick([120, 140, 160, 170, 180, 190, 230, 240, 260, 270, 280, 340, 360], rng)
    : pick([30, 40, 60, 70, 80, 90], rng);
  const raw = Math.round(pct * base) / 100;
  return {
    expression: `${pct}% of ${base}`,
    answer: raw,
    allowsDecimal: !Number.isInteger(raw),
  };
}

function generatePowers(cfg: OpConfig, rng: Rng): { expression: string; answer: number } {
  const twoDigits = cfg.digitsA >= 2;
  const variant = rng();

  if (cfg.complexity === 'easy') {
    const base = twoDigits ? pick([10, 11, 12], rng) : randInt(2, 9, rng);
    if (variant < 0.5) {
      return { expression: `√${base * base}`, answer: base };
    }
    return { expression: `${base}²`, answer: base * base };
  }

  if (cfg.complexity === 'medium') {
    if (variant < 0.35) {
      const base = randInt(3, 7, rng);
      return { expression: `${base}³`, answer: base * base * base };
    }
    const base = twoDigits ? randInt(13, 25, rng) : randInt(6, 12, rng);
    return variant < 0.7
      ? { expression: `${base}²`, answer: base * base }
      : { expression: `√${base * base}`, answer: base };
  }

  if (cfg.complexity === 'hard') {
    if (variant < 0.35) {
      const base = pick([7, 8, 9, 11, 12], rng);
      return { expression: `${base}³`, answer: base * base * base };
    }
    const base = twoDigits
      ? pick([27, 28, 29, 34, 36, 37, 38, 39, 43, 46, 47, 48, 49, 53, 57, 58, 63, 64, 67], rng)
      : pick([7, 8, 9], rng);
    return variant < 0.7
      ? { expression: `${base}²`, answer: base * base }
      : { expression: `√${base * base}`, answer: base };
  }

  if (variant < 0.35) {
    const base = pick([13, 14, 16, 17, 18, 19], rng);
    return { expression: `${base}³`, answer: base * base * base };
  }
  const base = pick(
    [67, 68, 69, 73, 74, 76, 77, 78, 79, 83, 84, 86, 87, 88, 89, 93, 94, 96, 97, 98],
    rng,
  );
  return variant < 0.65
    ? { expression: `${base}²`, answer: base * base }
    : { expression: `√${base * base}`, answer: base };
}

function generateAlgebra(
  cfg: OpConfig,
  rng: Rng,
): { expression: string; answer: number; promptHint: string } {
  const twoDigits = cfg.digitsA >= 2;
  const x = twoDigits ? randInt(11, 29, rng) : randInt(3, 9, rng);

  if (cfg.complexity === 'easy') {
    const k = pick([10, 15, 20, 25, 30], rng);
    if (rng() < 0.5) {
      return { expression: `x + ${k} = ${x + k}`, answer: x, promptHint: 'Solve for x' };
    }
    const mult = pick([2, 3, 4, 5], rng);
    return { expression: `${mult}x = ${mult * x}`, answer: x, promptHint: 'Solve for x' };
  }

  if (cfg.complexity === 'medium') {
    const m = randInt(2, 6, rng);
    const c = randInt(5, 19, rng);
    return rng() < 0.5
      ? { expression: `${m}x + ${c} = ${m * x + c}`, answer: x, promptHint: 'Solve for x' }
      : { expression: `${m}x − ${c} = ${m * x - c}`, answer: x, promptHint: 'Solve for x' };
  }

  if (cfg.complexity === 'hard') {
    const m = pick([6, 7, 8, 9, 11, 12], rng);
    const c = pick([17, 19, 23, 27, 29, 34, 37, 38, 43, 47], rng);
    return rng() < 0.5
      ? { expression: `${m}x + ${c} = ${m * x + c}`, answer: x, promptHint: 'Solve for x' }
      : { expression: `${m}x − ${c} = ${m * x - c}`, answer: x, promptHint: 'Solve for x' };
  }

  if (rng() < 0.5) {
    const m1 = pick([9, 11, 13, 14, 15], rng);
    const m2 = pick([3, 4, 6, 7], rng);
    const c1 = pick([29, 37, 43, 47, 58, 67], rng);
    const rhs = (m1 - m2) * x - c1;
    const rhsExpr = rhs >= 0 ? `${m2}x + ${rhs}` : `${m2}x − ${Math.abs(rhs)}`;
    return {
      expression: `${m1}x − ${c1} = ${rhsExpr}`,
      answer: x,
      promptHint: 'Solve for x',
    };
  }
  const factor = pick([7, 8, 9, 11, 13], rng);
  const shift = pick([6, 7, 8, 9, 12], rng);
  return {
    expression: `${factor}(x + ${shift}) = ${factor * (x + shift)}`,
    answer: x,
    promptHint: 'Solve for x',
  };
}

export function generateQuestionForOp(
  op: MathOpId,
  cfg: OpConfig,
  allowNegatives: boolean,
  index: number,
  rng: Rng = Math.random,
): MathQuestion {
  let expression = '';
  let answer = 0;
  let allowsDecimal = false;
  let promptHint: string | undefined;

  switch (op) {
    case 'addition': {
      const r = generateAddition(cfg, rng);
      expression = r.expression;
      answer = r.answer;
      break;
    }
    case 'subtraction': {
      const r = generateSubtraction(cfg, allowNegatives, rng);
      expression = r.expression;
      answer = r.answer;
      break;
    }
    case 'multiplication': {
      const r = generateMultiplication(cfg, rng);
      expression = r.expression;
      answer = r.answer;
      break;
    }
    case 'division': {
      const r = generateDivision(cfg, rng);
      expression = r.expression;
      answer = r.answer;
      break;
    }
    case 'percentage': {
      const r = generatePercentage(cfg, rng);
      expression = r.expression;
      answer = r.answer;
      allowsDecimal = r.allowsDecimal;
      break;
    }
    case 'powers': {
      const r = generatePowers(cfg, rng);
      expression = r.expression;
      answer = r.answer;
      break;
    }
    case 'algebra': {
      const r = generateAlgebra(cfg, rng);
      expression = r.expression;
      answer = r.answer;
      promptHint = r.promptHint;
      break;
    }
  }

  return {
    id: `q-${index}-${op}`,
    op,
    complexity: cfg.complexity,
    expression,
    promptHint,
    answer,
    allowsDecimal,
  };
}

export function getEnabledOps(settings: MathPracticeSettings): MathOpId[] {
  const ops = (Object.keys(settings.ops) as MathOpId[]).filter((id) => settings.ops[id].enabled);
  return ops.length > 0 ? ops : ['addition'];
}

export function generatePracticeDeck(
  settings: MathPracticeSettings,
  rng: Rng = Math.random,
): MathQuestion[] {
  const enabled = getEnabledOps(settings);
  const count = Math.max(5, Math.min(50, Math.floor(settings.questionCount)));
  const deck: MathQuestion[] = [];

  for (let i = 0; i < count; i++) {
    const op = enabled[i % enabled.length];
    deck.push(generateQuestionForOp(op, settings.ops[op], settings.allowNegatives, i, rng));
  }

  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/** Builds 4 plausible, unique numeric options containing the exact answer. */
export function generateChoices(
  answer: number,
  allowsDecimal: boolean,
  rng: Rng = Math.random,
): number[] {
  const set = new Set<number>([answer]);
  const abs = Math.abs(answer);
  const offsets = allowsDecimal
    ? [-10, -2, -1, -0.5, 0.5, 1, 2, 10]
    : abs >= 100
      ? [-20, -10, -9, -2, -1, 1, 2, 9, 10, 20]
      : abs >= 20
        ? [-10, -4, -3, -2, -1, 1, 2, 3, 4, 10]
        : [-5, -3, -2, -1, 1, 2, 3, 5];

  let guard = 0;
  while (set.size < 4 && guard < 80) {
    guard += 1;
    const delta = pick(offsets, rng);
    const candidate = Math.round((answer + delta) * 100) / 100;
    if (answer >= 0 && candidate < 0) continue;
    set.add(candidate);
  }

  let fallback = 1;
  while (set.size < 4) {
    set.add(Math.round((answer + fallback) * 100) / 100);
    fallback += 1;
  }

  const arr = Array.from(set);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function isAnswerCorrect(rawInput: string, expected: number): boolean {
  const cleaned = rawInput.trim().replace(/−/g, '-');
  if (!cleaned || cleaned === '-' || cleaned === '.' || cleaned === '-.') return false;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) return false;
  return Math.abs(parsed - expected) < 0.001;
}

export function computeMathStreak(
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
