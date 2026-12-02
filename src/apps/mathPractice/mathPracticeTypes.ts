export type MathOpId =
  | 'addition'
  | 'subtraction'
  | 'multiplication'
  | 'division'
  | 'percentage'
  | 'powers'
  | 'algebra';

export type MathComplexity = 'easy' | 'medium' | 'hard' | 'extreme';
export type InputMode = 'keypad' | 'choices';
export type TimerPreset = 0 | 60 | 120 | 180;

export interface OpConfig {
  enabled: boolean;
  digitsA: number;
  digitsB: number;
  complexity: MathComplexity;
}

export interface MathPracticeSettings {
  ops: Record<MathOpId, OpConfig>;
  questionCount: number; // 10 | 15 | 20 | 30
  inputMode: InputMode;
  timerSec: TimerPreset; // 0 = untimed
  soundEnabled: boolean;
  allowNegatives: boolean;
  streak: number;
  bestStreak: number;
  lastPlayedDate: string | null;
  totalSolved: number;
  bestAccuracy: number;
}

export interface OpMeta {
  id: MathOpId;
  name: string;
  symbol: string;
  hasTwoDigits: boolean;
  digitsAOptions: readonly number[];
  digitsBOptions: readonly number[];
  digitsALabel: string;
  digitsBLabel: string;
  exampleHint: Record<MathComplexity, string>;
}

export const COMPLEXITY_META: Record<
  MathComplexity,
  { label: string; shortDesc: string; colorClass: string }
> = {
  easy: {
    label: 'Easy',
    shortDesc: 'Friendly round numbers, no carries',
    colorClass: 'text-emerald-400',
  },
  medium: {
    label: 'Medium',
    shortDesc: 'Mixed digits with light carrying',
    colorClass: 'text-sky-400',
  },
  hard: {
    label: 'Hard',
    shortDesc: 'Complex digits forcing carries/borrows',
    colorClass: 'text-amber-400',
  },
  extreme: {
    label: 'Extreme',
    shortDesc: 'Chained carries, borrow-across-zero, tough primes',
    colorClass: 'text-rose-400',
  },
};

export const OP_LIST: readonly OpMeta[] = [
  {
    id: 'addition',
    name: 'Addition',
    symbol: '+',
    hasTwoDigits: true,
    digitsAOptions: [1, 2, 3, 4],
    digitsBOptions: [1, 2, 3, 4],
    digitsALabel: '1st number',
    digitsBLabel: '2nd number',
    exampleHint: {
      easy: '10 + 20',
      medium: '36 + 47',
      hard: '78 + 89',
      extreme: '798 + 869',
    },
  },
  {
    id: 'subtraction',
    name: 'Subtraction',
    symbol: '−',
    hasTwoDigits: true,
    digitsAOptions: [1, 2, 3, 4],
    digitsBOptions: [1, 2, 3, 4],
    digitsALabel: '1st number',
    digitsBLabel: '2nd number',
    exampleHint: {
      easy: '80 − 30',
      medium: '74 − 28',
      hard: '93 − 47',
      extreme: '904 − 568',
    },
  },
  {
    id: 'multiplication',
    name: 'Multiplication',
    symbol: '×',
    hasTwoDigits: true,
    digitsAOptions: [1, 2, 3],
    digitsBOptions: [1, 2],
    digitsALabel: '1st factor',
    digitsBLabel: '2nd factor',
    exampleHint: {
      easy: '20 × 4',
      medium: '24 × 6',
      hard: '68 × 7',
      extreme: '89 × 78',
    },
  },
  {
    id: 'division',
    name: 'Division',
    symbol: '÷',
    hasTwoDigits: true,
    digitsAOptions: [2, 3, 4],
    digitsBOptions: [1, 2],
    digitsALabel: 'Dividend',
    digitsBLabel: 'Divisor',
    exampleHint: {
      easy: '80 ÷ 4',
      medium: '96 ÷ 6',
      hard: '217 ÷ 7',
      extreme: '1653 ÷ 29',
    },
  },
  {
    id: 'percentage',
    name: 'Percentage',
    symbol: '%',
    hasTwoDigits: false,
    digitsAOptions: [2, 3],
    digitsBOptions: [2],
    digitsALabel: 'Base digits',
    digitsBLabel: '',
    exampleHint: {
      easy: '20% of 50',
      medium: '15% of 80',
      hard: '36% of 175',
      extreme: '37% of 180',
    },
  },
  {
    id: 'powers',
    name: 'Powers & Roots',
    symbol: 'x²',
    hasTwoDigits: false,
    digitsAOptions: [1, 2],
    digitsBOptions: [1],
    digitsALabel: 'Base digits',
    digitsBLabel: '',
    exampleHint: {
      easy: '8² or √64',
      medium: '16² or 4³',
      hard: '38² or √1444',
      extreme: '87² or 17³',
    },
  },
  {
    id: 'algebra',
    name: 'Algebra (Find x)',
    symbol: 'x',
    hasTwoDigits: false,
    digitsAOptions: [1, 2],
    digitsBOptions: [1],
    digitsALabel: 'x digits',
    digitsBLabel: '',
    exampleHint: {
      easy: 'x + 10 = 30',
      medium: '3x + 8 = 35',
      hard: '7x − 29 = 83',
      extreme: '9x − 47 = 4x + 38',
    },
  },
];

export const DEFAULT_MATH_PRACTICE: MathPracticeSettings = {
  ops: {
    addition: { enabled: true, digitsA: 2, digitsB: 2, complexity: 'medium' },
    subtraction: { enabled: true, digitsA: 2, digitsB: 2, complexity: 'medium' },
    multiplication: { enabled: true, digitsA: 2, digitsB: 1, complexity: 'medium' },
    division: { enabled: false, digitsA: 2, digitsB: 1, complexity: 'medium' },
    percentage: { enabled: false, digitsA: 2, digitsB: 2, complexity: 'medium' },
    powers: { enabled: false, digitsA: 2, digitsB: 1, complexity: 'medium' },
    algebra: { enabled: false, digitsA: 1, digitsB: 1, complexity: 'medium' },
  },
  questionCount: 15,
  inputMode: 'keypad',
  timerSec: 0,
  soundEnabled: true,
  allowNegatives: false,
  streak: 0,
  bestStreak: 0,
  lastPlayedDate: null,
  totalSolved: 0,
  bestAccuracy: 0,
};

export interface MathQuestion {
  id: string;
  op: MathOpId;
  complexity: MathComplexity;
  expression: string;
  promptHint?: string;
  answer: number;
  /** True when answer has a fractional decimal part (e.g., 51.8). */
  allowsDecimal: boolean;
}

export interface AnsweredRecord {
  question: MathQuestion;
  userAnswer: string;
  correct: boolean;
  elapsedMs: number;
}
