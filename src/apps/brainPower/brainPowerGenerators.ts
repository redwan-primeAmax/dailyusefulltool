export interface MemoryRoundSpec {
  index: number;
  mode: 'forward' | 'reverse';
  digits: string;
  revealMs: number;
}

export function generateMemoryRounds(): MemoryRoundSpec[] {
  const specs: { mode: 'forward' | 'reverse'; len: number; revealMs: number }[] = [
    { mode: 'forward', len: 3, revealMs: 1800 },
    { mode: 'forward', len: 4, revealMs: 2200 },
    { mode: 'forward', len: 5, revealMs: 2600 },
    { mode: 'forward', len: 6, revealMs: 3000 },
    { mode: 'reverse', len: 3, revealMs: 1900 },
    { mode: 'reverse', len: 4, revealMs: 2300 },
    { mode: 'reverse', len: 5, revealMs: 2800 },
  ];

  return specs.map((s, idx) => {
    let digits = '';
    for (let i = 0; i < s.len; i++) {
      let next = Math.floor(Math.random() * 10);
      while (i > 0 && String(next) === digits[i - 1]) {
        next = Math.floor(Math.random() * 10);
      }
      digits += String(next);
    }
    return { index: idx, mode: s.mode, digits, revealMs: s.revealMs };
  });
}

export type StroopColorId = 'red' | 'blue' | 'green' | 'amber';

export interface StroopColorMeta {
  id: StroopColorId;
  hex: string;
  labelEn: string;
  labelBn: string;
}

export const STROOP_COLORS: readonly StroopColorMeta[] = [
  { id: 'red', hex: '#ef4444', labelEn: 'RED', labelBn: 'লাল' },
  { id: 'blue', hex: '#3b82f6', labelEn: 'BLUE', labelBn: 'নীল' },
  { id: 'green', hex: '#22c55e', labelEn: 'GREEN', labelBn: 'সবুজ' },
  { id: 'amber', hex: '#eab308', labelEn: 'YELLOW', labelBn: 'হলুদ' },
];

export interface StroopTrialSpec {
  index: number;
  wordColor: StroopColorId;
  inkColor: StroopColorId;
  congruent: boolean;
}

export function generateStroopTrials(count = 14): StroopTrialSpec[] {
  const trials: StroopTrialSpec[] = [];
  for (let i = 0; i < count; i++) {
    const congruent = i < 2 ? true : i % 3 === 0;
    const prev = trials[i - 1];
    let inkMeta = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
    let guard = 0;
    while (prev && inkMeta.id === prev.inkColor && guard < 10) {
      guard++;
      inkMeta = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
    }
    let wordMeta = inkMeta;
    if (!congruent) {
      const others = STROOP_COLORS.filter((c) => c.id !== inkMeta.id);
      wordMeta = others[Math.floor(Math.random() * others.length)];
    }
    trials.push({
      index: i,
      wordColor: wordMeta.id,
      inkColor: inkMeta.id,
      congruent,
    });
  }
  return trials;
}

export interface MatrixRoundSpec {
  index: number;
  gridSize: number;
  targets: number[];
  revealMs: number;
}

export function generateMatrixRounds(): MatrixRoundSpec[] {
  const plan = [
    { gridSize: 3, targetCount: 3, revealMs: 1300 },
    { gridSize: 3, targetCount: 4, revealMs: 1450 },
    { gridSize: 4, targetCount: 4, revealMs: 1600 },
    { gridSize: 4, targetCount: 5, revealMs: 1750 },
    { gridSize: 4, targetCount: 6, revealMs: 1900 },
    { gridSize: 5, targetCount: 7, revealMs: 2150 },
  ];

  return plan.map((p, index) => {
    const total = p.gridSize * p.gridSize;
    const indices = Array.from({ length: total }, (_, k) => k);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    return {
      index,
      gridSize: p.gridSize,
      targets: indices.slice(0, p.targetCount).sort((a, b) => a - b),
      revealMs: p.revealMs,
    };
  });
}

export interface SpeedTrialSpec {
  index: number;
  kind: 'go' | 'nogo';
  delayMs: number;
}

export function generateSpeedTrials(count = 10): SpeedTrialSpec[] {
  const specs: SpeedTrialSpec[] = [];
  for (let i = 0; i < count; i++) {
    // Include 2-3 No-Go traps after trial 2 so users experience impulse discipline
    const isNoGo = i === 3 || i === 6 || (i === 8 && Math.random() > 0.35);
    specs.push({
      index: i,
      kind: isNoGo ? 'nogo' : 'go',
      delayMs: 700 + Math.floor(Math.random() * 900),
    });
  }
  return specs;
}

export interface LogicQuestionSpec {
  index: number;
  prompt: string;
  choices: string[];
  answer: string;
  difficulty: 'base' | 'complex';
}

function makeNumericChoices(answer: number): string[] {
  const set = new Set<number>([answer]);
  const offsets = [-6, -4, -3, -2, -1, 1, 2, 3, 4, 6, 8, -8];
  let guard = 0;
  while (set.size < 4 && guard < 40) {
    guard++;
    const delta = offsets[Math.floor(Math.random() * offsets.length)];
    const cand = answer + delta;
    if (cand > 0) set.add(cand);
  }
  while (set.size < 4) set.add(answer + set.size + 1);
  return Array.from(set)
    .sort((a, b) => a - b)
    .map(String);
}

export function generateLogicQuestions(count = 8): LogicQuestionSpec[] {
  const bank: (() => Omit<LogicQuestionSpec, 'index'>)[] = [
    () => {
      const start = 3 + Math.floor(Math.random() * 7);
      const step = 4 + Math.floor(Math.random() * 5);
      const seq = [0, 1, 2, 3].map((k) => start + k * step);
      const ans = start + 4 * step;
      return { prompt: `${seq.join(' , ')} , ?`, choices: makeNumericChoices(ans), answer: String(ans), difficulty: 'base' };
    },
    () => {
      const start = 2 + Math.floor(Math.random() * 4);
      const seq = [start, start * 2, start * 4, start * 8];
      const ans = start * 16;
      return { prompt: `${seq.join(' , ')} , ?`, choices: makeNumericChoices(ans), answer: String(ans), difficulty: 'base' };
    },
    () => {
      // Second-order arithmetic (+2, +4, +6, +8, +10)
      const base = 2 + Math.floor(Math.random() * 6);
      const s0 = base;
      const s1 = s0 + 2;
      const s2 = s1 + 4;
      const s3 = s2 + 6;
      const s4 = s3 + 8;
      const ans = s4 + 10;
      return { prompt: `${s0} , ${s1} , ${s2} , ${s3} , ${s4} , ?`, choices: makeNumericChoices(ans), answer: String(ans), difficulty: 'complex' };
    },
    () => {
      // Fibonacci-like sum
      const a = 2 + Math.floor(Math.random() * 3);
      const b = 3 + Math.floor(Math.random() * 4);
      const c = a + b;
      const d = b + c;
      const e = c + d;
      const ans = d + e;
      return { prompt: `${a} , ${b} , ${c} , ${d} , ${e} , ?`, choices: makeNumericChoices(ans), answer: String(ans), difficulty: 'complex' };
    },
    () => {
      // Alternating ×2, +3
      const s0 = 2 + Math.floor(Math.random() * 4);
      const s1 = s0 * 2;
      const s2 = s1 + 3;
      const s3 = s2 * 2;
      const s4 = s3 + 3;
      const ans = s4 * 2;
      return { prompt: `${s0} , ${s1} , ${s2} , ${s3} , ${s4} , ?`, choices: makeNumericChoices(ans), answer: String(ans), difficulty: 'complex' };
    },
    () => {
      // Squares + offset
      const off = 1 + Math.floor(Math.random() * 3);
      const seq = [1, 2, 3, 4].map((n) => n * n + off);
      const ans = 25 + off;
      return { prompt: `${seq.join(' , ')} , ?`, choices: makeNumericChoices(ans), answer: String(ans), difficulty: 'base' };
    },
    () => {
      // Visual symbol rotation with shuffled answer placement
      const cycles = [
        ['▲', '▶', '▼', '◀'],
        ['●', '◐', '○', '◑'],
        ['↑', '↗', '→', '↘'],
      ];
      const pick = cycles[Math.floor(Math.random() * cycles.length)];
      const shuffled = [...pick];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      return { prompt: `${pick[0]} , ${pick[1]} , ${pick[2]} , ?`, choices: shuffled, answer: pick[3], difficulty: 'base' };
    },
    () => {
      // Double + 1 pattern
      const s0 = 1 + Math.floor(Math.random() * 3);
      const s1 = s0 * 2 + 1;
      const s2 = s1 * 2 + 1;
      const s3 = s2 * 2 + 1;
      const ans = s3 * 2 + 1;
      return { prompt: `${s0} , ${s1} , ${s2} , ${s3} , ?`, choices: makeNumericChoices(ans), answer: String(ans), difficulty: 'complex' };
    },
  ];

  return Array.from({ length: count }, (_, idx) => ({
    index: idx,
    ...bank[idx % bank.length](),
  }));
}

export interface SwitchTrialSpec {
  index: number;
  rule: 'parity' | 'magnitude'; // Even/Odd vs Less/Greater than 50
  value: number;
  isSwitch: boolean;
  expectedSide: 'left' | 'right'; // left = Even or <50; right = Odd or >50
}

export function generateSwitchTrials(count = 14): SwitchTrialSpec[] {
  const trials: SwitchTrialSpec[] = [];
  let prevRule: 'parity' | 'magnitude' = 'parity';

  for (let i = 0; i < count; i++) {
    const rule: 'parity' | 'magnitude' =
      i === 0 ? 'parity' : i % 3 === 0 || (i > 4 && i % 2 === 1 && Math.random() > 0.35)
        ? (prevRule === 'parity' ? 'magnitude' : 'parity')
        : prevRule;
    const isSwitch = i > 0 && rule !== prevRule;
    prevRule = rule;

    let value = 12 + Math.floor(Math.random() * 78);
    if (value === 50) value = 53;
    const expectedSide: 'left' | 'right' =
      rule === 'parity' ? (value % 2 === 0 ? 'left' : 'right') : (value < 50 ? 'left' : 'right');

    trials.push({ index: i, rule, value, isSwitch, expectedSide });
  }
  return trials;
}

export interface TrailNodeSpec {
  orderIndex: number;
  label: string;
  cellIndex: number; // placed in a 4x4 grid (0..15)
}

export function generateTrailBoards(): TrailNodeSpec[][] {
  const sequences = [
    ['1', 'A', '2', 'B', '3', 'C', '4', 'D'],
    ['1', 'A', '2', 'B', '3', 'C', '4', 'D', '5', 'E'],
  ];
  return sequences.map((seq) => {
    const cells = Array.from({ length: 16 }, (_, k) => k);
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }
    return seq.map((label, orderIndex) => ({
      orderIndex,
      label,
      cellIndex: cells[orderIndex],
    }));
  });
}

export interface MentalMathSpec {
  index: number;
  expression: string;
  choices: string[];
  answer: string;
}

export function generateMentalMathDeck(count = 10): MentalMathSpec[] {
  return Array.from({ length: count }, (_, index) => {
    let expression = '';
    let ans = 0;
    const kind = index % 3;
    if (kind === 0) {
      const a = 14 + Math.floor(Math.random() * 34);
      const b = 12 + Math.floor(Math.random() * 28);
      const c = 4 + Math.floor(Math.random() * 11);
      expression = `${a} + ${b} − ${c}`;
      ans = a + b - c;
    } else if (kind === 1) {
      const a = 4 + Math.floor(Math.random() * 6);
      const b = 6 + Math.floor(Math.random() * 8);
      const c = 5 + Math.floor(Math.random() * 14);
      expression = `(${a} × ${b}) + ${c}`;
      ans = a * b + c;
    } else {
      const div = 3 + Math.floor(Math.random() * 5);
      const q = 7 + Math.floor(Math.random() * 12);
      const add = 8 + Math.floor(Math.random() * 16);
      expression = `(${div * q} ÷ ${div}) + ${add}`;
      ans = q + add;
    }
    return {
      index,
      expression,
      choices: makeNumericChoices(ans),
      answer: String(ans),
    };
  });
}
