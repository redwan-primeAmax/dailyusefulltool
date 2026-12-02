import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../../../utils/cn';
import {
  evaluateSimpleTimedDomain,
  evaluateTaskSwitching,
  type BrainLanguage,
  type DomainTestResult,
  type TrialTelemetry,
} from '../brainPowerModel';
import {
  generateLogicQuestions,
  generateMentalMathDeck,
  generateSwitchTrials,
  generateTrailBoards,
} from '../brainPowerGenerators';

/* ------------------------------------------------------------------ */
/*  Test 5: Logical Pattern & Sequence Reasoning                       */
/* ------------------------------------------------------------------ */

export function LogicalReasoningTest({
  language,
  onComplete,
}: {
  language: BrainLanguage;
  onComplete: (result: DomainTestResult) => void;
}) {
  const questions = useMemo(() => generateLogicQuestions(8), []);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const resultsRef = useRef<TrialTelemetry[]>([]);
  const startRef = useRef(performance.now());

  useEffect(() => {
    startRef.current = performance.now();
    setPicked(null);
  }, [idx]);

  const current = questions[idx];
  if (!current) return null;

  const choose = (choice: string) => {
    if (picked !== null) return;
    setPicked(choice);
    const correct = choice === current.answer;
    const latencyMs = Math.max(300, Math.round(performance.now() - startRef.current));

    resultsRef.current.push({
      index: idx,
      label: current.difficulty === 'complex' ? (language === 'bn' ? 'জটিল ধারা' : 'Complex') : (language === 'bn' ? 'সাধারণ ধারা' : 'Pattern'),
      condition: current.difficulty,
      correct,
      latencyMs,
      scoreContribution: correct ? 100 : 0,
    });

    window.setTimeout(() => {
      if (idx + 1 >= questions.length) {
        onComplete(evaluateSimpleTimedDomain('logicReasoning', resultsRef.current, 1800, 9000));
      } else {
        setIdx((i) => i + 1);
      }
    }, 340);
  };

  return (
    <div className="flex h-full min-h-0 flex-col justify-between px-4 pb-5 pt-3">
      <div className="flex items-center justify-between text-[12.5px] font-medium text-ink3 tabular-nums">
        <span>
          {language === 'bn' ? `প্যাটার্ন ${idx + 1}/${questions.length}` : `Puzzle ${idx + 1}/${questions.length}`}
        </span>
        <span className="font-semibold text-amber-500">
          {language === 'bn' ? 'পরবর্তী ধাপ নির্ণয় করুন' : 'Find the next value'}
        </span>
      </div>

      <div className="my-auto flex flex-col items-center gap-4 text-center">
        <div className="flex min-h-[120px] w-full items-center justify-center rounded-[24px] border border-hairline bg-surface2 px-4 py-6">
          <p className="text-[24px] font-bold tracking-wide text-ink tabular-nums [text-wrap:balance]">
            {current.prompt}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {current.choices.map((choice) => {
          const isPicked = picked === choice;
          const isAnswer = choice === current.answer;
          return (
            <button
              key={choice}
              type="button"
              disabled={picked !== null}
              onClick={() => choose(choice)}
              className={cn(
                'tap min-h-[58px] rounded-2xl border px-3 text-[19px] font-bold transition-colors tabular-nums',
                picked === null
                  ? 'border-hairline bg-surface2 text-ink hover:bg-surface3'
                  : isAnswer
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-500'
                    : isPicked
                      ? 'border-rose-500 bg-rose-500/20 text-rose-500'
                      : 'border-hairline bg-surface2 text-ink3 opacity-55',
              )}
            >
              {choice}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Test 6: Cognitive Flexibility (Task Switching)                     */
/* ------------------------------------------------------------------ */

export function TaskSwitchingTest({
  language,
  onComplete,
}: {
  language: BrainLanguage;
  onComplete: (result: DomainTestResult) => void;
}) {
  const trials = useMemo(() => generateSwitchTrials(14), []);
  const [idx, setIdx] = useState(0);
  const [flash, setFlash] = useState<'idle' | 'hit' | 'miss'>('idle');
  const resultsRef = useRef<TrialTelemetry[]>([]);
  const startRef = useRef(performance.now());
  const lockedRef = useRef(false);

  useEffect(() => {
    startRef.current = performance.now();
    lockedRef.current = false;
  }, [idx]);

  const current = trials[idx];
  if (!current) return null;

  const choose = (side: 'left' | 'right') => {
    if (lockedRef.current) return;
    lockedRef.current = true;
    const correct = side === current.expectedSide;
    const latencyMs = Math.max(200, Math.round(performance.now() - startRef.current));

    resultsRef.current.push({
      index: idx,
      label: `${current.value} (${current.isSwitch ? (language === 'bn' ? 'নিয়ম পরিবর্তন' : 'Switch') : (language === 'bn' ? 'একই নিয়ম' : 'Repeat')})`,
      condition: current.isSwitch ? 'switch' : 'repeat',
      correct,
      latencyMs,
      scoreContribution: correct ? 100 : 0,
    });

    setFlash(correct ? 'hit' : 'miss');
    window.setTimeout(() => {
      setFlash('idle');
      if (idx + 1 >= trials.length) {
        onComplete(evaluateTaskSwitching(resultsRef.current));
      } else {
        setIdx((i) => i + 1);
      }
    }, 240);
  };

  const ruleTitle =
    current.rule === 'parity'
      ? (language === 'bn' ? 'নিয়ম: জোড় না বিজোড়?' : 'RULE: Even or Odd?')
      : (language === 'bn' ? 'নিয়ম: ৫০-এর ছোট না বড়?' : 'RULE: Under or Over 50?');

  const leftLabel =
    current.rule === 'parity'
      ? (language === 'bn' ? 'জোড় (Even)' : 'Even')
      : (language === 'bn' ? '< ৫০ (ছোট)' : '< 50');

  const rightLabel =
    current.rule === 'parity'
      ? (language === 'bn' ? 'বিজোড় (Odd)' : 'Odd')
      : (language === 'bn' ? '> ৫০ (বড়)' : '> 50');

  return (
    <div className="flex h-full min-h-0 flex-col justify-between px-4 pb-5 pt-3">
      <div className="flex items-center justify-between text-[12.5px] font-medium text-ink3 tabular-nums">
        <span>
          {language === 'bn' ? `ধাপ ${idx + 1}/${trials.length}` : `Trial ${idx + 1}/${trials.length}`}
        </span>
        <span className={current.isSwitch ? 'font-bold text-pink-500' : 'text-ink2'}>
          {current.isSwitch
            ? (language === 'bn' ? 'নিয়ম বদলেছে!' : 'Rule switched!')
            : (language === 'bn' ? 'একই নিয়ম' : 'Same rule')}
        </span>
      </div>

      <div className="my-auto flex flex-col items-center gap-4 text-center">
        <div
          className={cn(
            'w-full max-w-[320px] rounded-2xl border px-4 py-2.5 text-[14px] font-bold',
            current.rule === 'parity'
              ? 'border-sky-500/40 bg-sky-500/12 text-sky-400'
              : 'border-pink-500/40 bg-pink-500/12 text-pink-400',
          )}
        >
          {ruleTitle}
        </div>

        <div
          className={cn(
            'flex min-h-[120px] w-full max-w-[320px] items-center justify-center rounded-[28px] border bg-surface2 transition-colors',
            flash === 'hit'
              ? 'border-emerald-500'
              : flash === 'miss'
                ? 'border-rose-500'
                : 'border-hairline',
          )}
        >
          <span className="text-[48px] font-black text-ink tabular-nums">{current.value}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => choose('left')}
          className="tap min-h-[60px] rounded-2xl border border-hairline bg-surface2 px-3 text-[16px] font-bold text-ink hover:bg-surface3"
        >
          {leftLabel}
        </button>
        <button
          type="button"
          onClick={() => choose('right')}
          className="tap min-h-[60px] rounded-2xl border border-hairline bg-surface2 px-3 text-[16px] font-bold text-ink hover:bg-surface3"
        >
          {rightLabel}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Test 7: Dual-Sequence Trail Visual Search (1 -> A -> 2 -> B ...)   */
/* ------------------------------------------------------------------ */

export function VisualTrailSearchTest({
  language,
  onComplete,
}: {
  language: BrainLanguage;
  onComplete: (result: DomainTestResult) => void;
}) {
  const boards = useMemo(() => generateTrailBoards(), []);
  const [boardIdx, setBoardIdx] = useState(0);
  const [nextStep, setNextStep] = useState(0);
  const [wrongCell, setWrongCell] = useState<number | null>(null);

  const resultsRef = useRef<TrialTelemetry[]>([]);
  const stepStartRef = useRef(performance.now());
  const stepErrorsRef = useRef(0);
  const globalIndexRef = useRef(0);

  const board = boards[boardIdx];
  const nodeByCell = useMemo(() => {
    const map = new Map<number, { orderIndex: number; label: string }>();
    for (const n of board ?? []) map.set(n.cellIndex, n);
    return map;
  }, [board]);

  useEffect(() => {
    stepStartRef.current = performance.now();
    stepErrorsRef.current = 0;
  }, [boardIdx, nextStep]);

  if (!board) return null;
  const targetNode = board[nextStep];

  const tapCell = (cellIdx: number) => {
    const node = nodeByCell.get(cellIdx);
    if (!node || !targetNode) return;
    if (node.orderIndex < nextStep) return;

    if (node.orderIndex !== nextStep) {
      stepErrorsRef.current += 1;
      setWrongCell(cellIdx);
      window.setTimeout(() => setWrongCell(null), 260);
      return;
    }

    const latencyMs = Math.max(150, Math.round(performance.now() - stepStartRef.current));
    const cleanHit = stepErrorsRef.current === 0;

    resultsRef.current.push({
      index: globalIndexRef.current++,
      label: `→ ${node.label}`,
      condition: `board-${boardIdx + 1}`,
      correct: cleanHit,
      latencyMs,
      scoreContribution: cleanHit ? 100 : 50,
    });

    if (nextStep + 1 >= board.length) {
      if (boardIdx + 1 >= boards.length) {
        onComplete(evaluateSimpleTimedDomain('visualSearch', resultsRef.current, 650, 2600));
      } else {
        setBoardIdx((b) => b + 1);
        setNextStep(0);
      }
    } else {
      setNextStep((s) => s + 1);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col justify-between px-4 pb-5 pt-3">
      <div className="flex items-center justify-between text-[12.5px] font-medium text-ink3 tabular-nums">
        <span>
          {language === 'bn' ? `বোর্ড ${boardIdx + 1}/${boards.length}` : `Board ${boardIdx + 1}/${boards.length}`}
        </span>
        <span className="font-bold text-cyan-400">
          {language === 'bn' ? `পরবর্তী খুঁজুন: ${targetNode?.label}` : `Next: ${targetNode?.label}`}
        </span>
      </div>

      <div className="my-auto flex flex-col items-center gap-3">
        <div className="grid aspect-square w-full max-w-[320px] grid-cols-4 gap-2 rounded-[24px] border border-hairline bg-surface2 p-3">
          {Array.from({ length: 16 }).map((_, cellIdx) => {
            const node = nodeByCell.get(cellIdx);
            const done = node !== undefined && node.orderIndex < nextStep;
            const isWrong = wrongCell === cellIdx;
            if (!node) {
              return <div key={cellIdx} className="rounded-xl bg-surface/40" aria-hidden="true" />;
            }
            return (
              <button
                key={cellIdx}
                type="button"
                disabled={done}
                onClick={() => tapCell(cellIdx)}
                className={cn(
                  'tap grid min-h-[48px] place-items-center rounded-xl border text-[18px] font-bold transition-colors tabular-nums',
                  done
                    ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-500'
                    : isWrong
                      ? 'border-rose-500 bg-rose-500/20 text-rose-500'
                      : 'border-hairline bg-surface3 text-ink hover:border-accent/60',
                )}
              >
                {node.label}
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-center text-[12px] text-ink3">
        {language === 'bn' ? 'ক্রম: 1 → A → 2 → B → 3 → C…' : 'Sequence: 1 → A → 2 → B → 3 → C…'}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Test 8: Rapid Mental Fluency (Numerical Arithmetic)                */
/* ------------------------------------------------------------------ */

export function MentalFluencyTest({
  language,
  onComplete,
}: {
  language: BrainLanguage;
  onComplete: (result: DomainTestResult) => void;
}) {
  const deck = useMemo(() => generateMentalMathDeck(10), []);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const resultsRef = useRef<TrialTelemetry[]>([]);
  const startRef = useRef(performance.now());

  useEffect(() => {
    startRef.current = performance.now();
    setPicked(null);
  }, [idx]);

  const current = deck[idx];
  if (!current) return null;

  const choose = (choice: string) => {
    if (picked !== null) return;
    setPicked(choice);
    const correct = choice === current.answer;
    const latencyMs = Math.max(250, Math.round(performance.now() - startRef.current));

    resultsRef.current.push({
      index: idx,
      label: current.expression,
      condition: 'arithmetic',
      correct,
      latencyMs,
      scoreContribution: correct ? 100 : 0,
    });

    window.setTimeout(() => {
      if (idx + 1 >= deck.length) {
        onComplete(evaluateSimpleTimedDomain('mentalFluency', resultsRef.current, 1400, 6500));
      } else {
        setIdx((i) => i + 1);
      }
    }, 280);
  };

  return (
    <div className="flex h-full min-h-0 flex-col justify-between px-4 pb-5 pt-3">
      <div className="flex items-center justify-between text-[12.5px] font-medium text-ink3 tabular-nums">
        <span>
          {language === 'bn' ? `সমস্যা ${idx + 1}/${deck.length}` : `Item ${idx + 1}/${deck.length}`}
        </span>
        <span className="font-semibold text-orange-500">
          {language === 'bn' ? 'মানসিক হিসাব' : 'Mental Calculation'}
        </span>
      </div>

      <div className="my-auto flex flex-col items-center text-center">
        <div className="flex min-h-[128px] w-full items-center justify-center rounded-[24px] border border-hairline bg-surface2 px-4">
          <p className="text-[30px] font-bold tracking-tight text-ink tabular-nums">
            {current.expression}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {current.choices.map((choice) => {
          const isPicked = picked === choice;
          const isAnswer = choice === current.answer;
          return (
            <button
              key={choice}
              type="button"
              disabled={picked !== null}
              onClick={() => choose(choice)}
              className={cn(
                'tap min-h-[58px] rounded-2xl border px-3 text-[20px] font-bold transition-colors tabular-nums',
                picked === null
                  ? 'border-hairline bg-surface2 text-ink hover:bg-surface3'
                  : isAnswer
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-500'
                    : isPicked
                      ? 'border-rose-500 bg-rose-500/20 text-rose-500'
                      : 'border-hairline bg-surface2 text-ink3 opacity-55',
              )}
            >
              {choice}
            </button>
          );
        })}
      </div>
    </div>
  );
}
