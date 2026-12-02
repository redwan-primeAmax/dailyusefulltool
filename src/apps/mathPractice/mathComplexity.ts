import type { OpConfig } from './mathPracticeTypes';

export type Rng = () => number;

const AWKWARD_DIGITS = new Set([6, 7, 8, 9]);

export function randInt(min: number, max: number, rng: Rng): number {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return lo + Math.floor(rng() * (hi - lo + 1));
}

export function pick<T>(items: readonly T[], rng: Rng): T {
  return items[Math.floor(rng() * items.length)];
}

export function digitBounds(digits: number): { min: number; max: number } {
  const d = Math.max(1, Math.min(4, Math.floor(digits)));
  return {
    min: d === 1 ? 1 : Math.pow(10, d - 1),
    max: Math.pow(10, d) - 1,
  };
}

/** Counts base-10 column carries when adding two non-negative integers. */
export function countAdditionCarries(a: number, b: number): number {
  let x = Math.abs(Math.floor(a));
  let y = Math.abs(Math.floor(b));
  let carry = 0;
  let count = 0;
  while (x > 0 || y > 0) {
    const sum = (x % 10) + (y % 10) + carry;
    if (sum >= 10) {
      count += 1;
      carry = 1;
    } else {
      carry = 0;
    }
    x = Math.floor(x / 10);
    y = Math.floor(y / 10);
  }
  return count;
}

/** Counts base-10 column borrows when computing a - b (assumes a >= b >= 0). */
export function countSubtractionBorrows(a: number, b: number): number {
  let x = Math.abs(Math.floor(a));
  let y = Math.abs(Math.floor(b));
  if (x < y) [x, y] = [y, x];
  let borrow = 0;
  let count = 0;
  while (x > 0 || y > 0) {
    const dx = (x % 10) - borrow;
    const dy = y % 10;
    if (dx < dy) {
      count += 1;
      borrow = 1;
    } else {
      borrow = 0;
    }
    x = Math.floor(x / 10);
    y = Math.floor(y / 10);
  }
  return count;
}

/** Returns true when subtracting b from a requires borrowing across a zero digit in a. */
export function hasBorrowAcrossZero(a: number, b: number): boolean {
  let x = Math.abs(Math.floor(a));
  let y = Math.abs(Math.floor(b));
  if (x < y) return false;
  let borrow = 0;
  while (x > 0) {
    const rawDigit = x % 10;
    if (borrow === 1 && rawDigit === 0) return true;
    const dx = rawDigit - borrow;
    const dy = y % 10;
    borrow = dx < dy ? 1 : 0;
    x = Math.floor(x / 10);
    y = Math.floor(y / 10);
  }
  return false;
}

/** Ratio (0..1) of digits in `n` belonging to the mentally heavier set {6, 7, 8, 9}. */
export function awkwardDigitRatio(n: number): number {
  const s = String(Math.abs(Math.floor(n)));
  if (!s.length) return 0;
  let hits = 0;
  for (let i = 0; i < s.length; i++) {
    if (AWKWARD_DIGITS.has(Number(s[i]))) hits += 1;
  }
  return hits / s.length;
}

export function isRoundEnding(n: number): boolean {
  const last = Math.abs(Math.floor(n)) % 10;
  return last === 0 || last === 5;
}

export function buildNumberWithDigits(digits: number, pool: readonly number[], rng: Rng): number {
  let val = 0;
  for (let i = 0; i < digits; i++) {
    const allowed = i === 0 ? pool.filter((d) => d > 0) : pool;
    val = val * 10 + pick(allowed.length ? allowed : [7], rng);
  }
  return val;
}

export function generateAddition(cfg: OpConfig, rng: Rng): { expression: string; answer: number } {
  const dA = Math.max(1, Math.min(4, cfg.digitsA));
  const dB = Math.max(1, Math.min(4, cfg.digitsB));
  const minD = Math.min(dA, dB);
  const bA = digitBounds(dA);
  const bB = digitBounds(dB);

  if (cfg.complexity === 'easy') {
    if (dA >= 2 && dB >= 2 && rng() < 0.55) {
      const a = randInt(Math.pow(10, dA - 2), Math.pow(10, dA - 1) - 1, rng) * 10;
      const b = randInt(Math.pow(10, dB - 2), Math.pow(10, dB - 1) - 1, rng) * 10;
      if (countAdditionCarries(a, b) === 0) {
        return { expression: `${a} + ${b}`, answer: a + b };
      }
    }
    const maxD = Math.max(dA, dB);
    let a = 0;
    let b = 0;
    for (let pos = maxD - 1; pos >= 0; pos--) {
      const hasA = pos < dA;
      const hasB = pos < dB;
      const minA = pos === dA - 1 ? 1 : 0;
      const minB = pos === dB - 1 ? 1 : 0;
      if (hasA && hasB) {
        const da = randInt(minA, 9 - minB, rng);
        const db = randInt(minB, 9 - da, rng);
        a = a * 10 + da;
        b = b * 10 + db;
      } else if (hasA) {
        a = a * 10 + randInt(minA, 8, rng);
      } else {
        b = b * 10 + randInt(minB, 8, rng);
      }
    }
    return { expression: `${a} + ${b}`, answer: a + b };
  }

  let bestA = bA.min;
  let bestB = bB.min;
  let bestScore = -Infinity;

  const attempts = cfg.complexity === 'extreme' ? 90 : cfg.complexity === 'hard' ? 60 : 35;
  for (let i = 0; i < attempts; i++) {
    let a: number;
    let b: number;
    if (cfg.complexity === 'extreme') {
      a = buildNumberWithDigits(dA, [6, 7, 8, 9], rng);
      b = buildNumberWithDigits(dB, [6, 7, 8, 9], rng);
    } else if (cfg.complexity === 'hard') {
      a = buildNumberWithDigits(dA, [4, 6, 7, 8, 9], rng);
      b = buildNumberWithDigits(dB, [4, 6, 7, 8, 9], rng);
    } else {
      a = randInt(bA.min, bA.max, rng);
      b = randInt(bB.min, bB.max, rng);
    }

    const carries = countAdditionCarries(a, b);
    const awkward = (awkwardDigitRatio(a) + awkwardDigitRatio(b)) / 2;
    const roundPenalty = (isRoundEnding(a) ? 1 : 0) + (isRoundEnding(b) ? 1 : 0);

    let score = 0;
    if (cfg.complexity === 'medium') {
      const targetCarries = Math.max(1, Math.ceil(minD / 2));
      score = 20 - Math.abs(carries - targetCarries) * 6 - roundPenalty * 4;
    } else if (cfg.complexity === 'hard') {
      score = carries * 10 + awkward * 10 - roundPenalty * 14;
      if (carries < minD) score -= 18;
    } else {
      const overflowCarry = a + b >= Math.pow(10, Math.max(dA, dB)) ? 12 : 0;
      score = carries * 14 + awkward * 16 + overflowCarry - roundPenalty * 25;
      if (a === b) score -= 10;
    }

    if (score > bestScore) {
      bestScore = score;
      bestA = a;
      bestB = b;
    }
  }

  return { expression: `${bestA} + ${bestB}`, answer: bestA + bestB };
}

export function generateSubtraction(
  cfg: OpConfig,
  allowNegatives: boolean,
  rng: Rng,
): { expression: string; answer: number } {
  const dA = Math.max(1, Math.min(4, cfg.digitsA));
  const dB = Math.max(1, Math.min(4, cfg.digitsB));
  const effA = !allowNegatives && dA < dB ? dB : dA;
  const effB = !allowNegatives && dA < dB ? dA : dB;
  const bA = digitBounds(effA);
  const bB = digitBounds(effB);

  if (cfg.complexity === 'easy') {
    if (effA >= 2 && effB >= 2 && rng() < 0.5) {
      const aTop = randInt(Math.pow(10, effA - 2) + 1, Math.pow(10, effA - 1) - 1, rng);
      const bMax = Math.min(Math.pow(10, effB - 1) - 1, aTop - 1);
      const bMin = Math.pow(10, effB - 2);
      if (bMax >= bMin) {
        const a = aTop * 10;
        const b = randInt(bMin, bMax, rng) * 10;
        if (countSubtractionBorrows(a, b) === 0) {
          return { expression: `${a} − ${b}`, answer: a - b };
        }
      }
    }
    let a = 0;
    let b = 0;
    for (let pos = effA - 1; pos >= 0; pos--) {
      const hasB = pos < effB;
      const minA = pos === effA - 1 ? (hasB ? 2 : 1) : 0;
      const da = randInt(minA, 9, rng);
      a = a * 10 + da;
      if (hasB) {
        const minB = pos === effB - 1 ? 1 : 0;
        const maxB = pos === effA - 1 && effA === effB ? Math.max(minB, da - 1) : da;
        b = b * 10 + randInt(minB, maxB, rng);
      }
    }
    return { expression: `${a} − ${b}`, answer: a - b };
  }

  let bestA = bA.max;
  let bestB = bB.min;
  let bestScore = -Infinity;
  const attempts = cfg.complexity === 'extreme' ? 95 : 60;

  for (let i = 0; i < attempts; i++) {
    let a = randInt(bA.min, bA.max, rng);
    let b = randInt(bB.min, bB.max, rng);

    if (cfg.complexity === 'extreme' && effA >= 3 && i % 2 === 0) {
      const lead = randInt(5, 9, rng);
      const tail = randInt(1, 4, rng);
      a = lead * Math.pow(10, effA - 1) + tail;
      b = buildNumberWithDigits(effB, [6, 7, 8, 9], rng);
    } else if (cfg.complexity === 'hard' || cfg.complexity === 'extreme') {
      b = buildNumberWithDigits(effB, [6, 7, 8, 9], rng);
    }

    if (!allowNegatives && a <= b) {
      if (effA === effB) {
        [a, b] = [b, a];
        if (a === b) continue;
      } else {
        continue;
      }
    }

    const hi = Math.max(a, b);
    const lo = Math.min(a, b);
    const borrows = countSubtractionBorrows(hi, lo);
    const acrossZero = hasBorrowAcrossZero(hi, lo);
    const roundPenalty = (isRoundEnding(a) ? 1 : 0) + (isRoundEnding(b) ? 1 : 0);
    const awkward = awkwardDigitRatio(lo);

    let score = 0;
    if (cfg.complexity === 'medium') {
      score = 20 - Math.abs(borrows - 1) * 7 - roundPenalty * 5;
    } else if (cfg.complexity === 'hard') {
      score = borrows * 12 + awkward * 10 - roundPenalty * 14;
      if (borrows < 1) score -= 20;
    } else {
      score = borrows * 14 + (acrossZero ? 18 : 0) + awkward * 14 - roundPenalty * 22;
      if (Math.abs(a - b) < 10 && effA >= 2) score -= 12;
    }

    if (score > bestScore) {
      bestScore = score;
      bestA = a;
      bestB = b;
    }
  }

  return { expression: `${bestA} − ${bestB}`, answer: bestA - bestB };
}

export function generateMultiplication(
  cfg: OpConfig,
  rng: Rng,
): { expression: string; answer: number } {
  const dA = Math.max(1, Math.min(3, cfg.digitsA));
  const dB = Math.max(1, Math.min(2, cfg.digitsB));

  if (cfg.complexity === 'easy') {
    const a =
      dA === 1
        ? pick([2, 3, 4, 5, 6], rng)
        : dA === 2
          ? pick([10, 12, 15, 20, 25, 30, 40, 50], rng)
          : pick([100, 120, 150, 200, 250, 300, 400], rng);
    const b = dB === 1 ? pick([2, 3, 4, 5], rng) : pick([10, 11, 12, 20], rng);
    return { expression: `${a} × ${b}`, answer: a * b };
  }

  if (cfg.complexity === 'medium') {
    const a = buildNumberWithDigits(dA, [2, 3, 4, 5, 6, 7], rng);
    const b = buildNumberWithDigits(dB, [3, 4, 5, 6, 7, 8], rng);
    return { expression: `${a} × ${b}`, answer: a * b };
  }

  if (cfg.complexity === 'hard') {
    const a = buildNumberWithDigits(dA, [4, 6, 7, 8, 9], rng);
    const b = buildNumberWithDigits(dB, [6, 7, 8, 9], rng);
    return { expression: `${a} × ${b}`, answer: a * b };
  }

  const a = buildNumberWithDigits(dA, [6, 7, 8, 9], rng);
  const b = buildNumberWithDigits(dB, [7, 8, 9], rng);
  return { expression: `${a} × ${b}`, answer: a * b };
}

export function generateDivision(cfg: OpConfig, rng: Rng): { expression: string; answer: number } {
  const dB = Math.max(1, Math.min(2, cfg.digitsB));
  const dA = Math.max(dB + 1, Math.min(4, cfg.digitsA));
  const divBounds = digitBounds(dA);

  const easyDivisors = dB === 1 ? [2, 4, 5] : [10, 12, 15, 20, 25];
  const medDivisors = dB === 1 ? [3, 4, 6, 7, 8, 9] : [12, 14, 15, 16, 18, 24];
  const hardDivisors = dB === 1 ? [7, 8, 9] : [13, 17, 19, 23, 27, 29, 34, 37, 43];
  const extremeDivisors = dB === 1 ? [7, 8, 9] : [17, 19, 23, 29, 37, 43, 47, 53, 59, 67, 73, 79];

  const pool =
    cfg.complexity === 'easy'
      ? easyDivisors
      : cfg.complexity === 'medium'
        ? medDivisors
        : cfg.complexity === 'hard'
          ? hardDivisors
          : extremeDivisors;

  let bestDividend = 24;
  let bestDivisor = 4;
  let bestScore = -Infinity;

  for (let i = 0; i < 60; i++) {
    const divisor = pick(pool, rng);
    const minQ = Math.max(2, Math.ceil(divBounds.min / divisor));
    const maxQ = Math.floor(divBounds.max / divisor);
    if (maxQ < minQ) continue;

    let q: number;
    if (cfg.complexity === 'easy') {
      q = randInt(minQ, maxQ, rng);
      const roundQ = Math.floor(q / 5) * 5;
      if (roundQ >= minQ && roundQ <= maxQ) q = roundQ;
    } else {
      q = randInt(minQ, maxQ, rng);
    }

    const dividend = q * divisor;
    const roundPenalty = (isRoundEnding(q) ? 1 : 0) + (isRoundEnding(dividend) ? 1 : 0);
    const score =
      cfg.complexity === 'easy'
        ? (isRoundEnding(dividend) ? 10 : 0) - awkwardDigitRatio(q) * 5
        : cfg.complexity === 'medium'
          ? 10 - roundPenalty * 4
          : awkwardDigitRatio(q) * 14 + awkwardDigitRatio(dividend) * 10 - roundPenalty * 14;

    if (score > bestScore) {
      bestScore = score;
      bestDividend = dividend;
      bestDivisor = divisor;
    }
  }

  return {
    expression: `${bestDividend} ÷ ${bestDivisor}`,
    answer: bestDividend / bestDivisor,
  };
}
