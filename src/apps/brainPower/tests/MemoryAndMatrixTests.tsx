import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Delete, X } from 'lucide-react';
import { cn } from '../../../utils/cn';
import {
  evaluateVisualMemory,
  evaluateWorkingMemory,
  type BrainLanguage,
  type DomainTestResult,
  type TrialTelemetry,
} from '../brainPowerModel';
import { generateMatrixRounds, generateMemoryRounds } from '../brainPowerGenerators';

/* ------------------------------------------------------------------ */
/*  Test 1: Working Memory (Digit & Reverse Span)                      */
/* ------------------------------------------------------------------ */

export function WorkingMemoryTest({
  language,
  onComplete,
}: {
  language: BrainLanguage;
  onComplete: (result: DomainTestResult) => void;
}) {
  const rounds = useMemo(() => generateMemoryRounds(), []);
  const [idx, setIdx] = useState(0);
  const [stage, setStage] = useState<'memorize' | 'recall' | 'feedback'>('memorize');
  const [input, setInput] = useState('');
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);
  const [expectedDisplay, setExpectedDisplay] = useState('');

  const inputRef = useRef('');
  const trialsRef = useRef<TrialTelemetry[]>([]);
  const maxFwdRef = useRef(0);
  const maxRevRef = useRef(0);
  const recallStartRef = useRef(0);
  const completedRef = useRef(false);
  const lockedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const current = rounds[idx];

  const updateInput = useCallback((next: string) => {
    inputRef.current = next;
    setInput(next);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!current || stage !== 'memorize') return;
    lockedRef.current = false;
    const timer = window.setTimeout(() => {
      recallStartRef.current = performance.now();
      updateInput('');
      setStage('recall');
    }, current.revealMs);
    return () => window.clearTimeout(timer);
  }, [current, stage, updateInput]);

  const submitAnswer = useCallback(
    (val: string) => {
      if (!current || stage !== 'recall' || completedRef.current || lockedRef.current) return;
      lockedRef.current = true;
      const expected =
        current.mode === 'reverse'
          ? current.digits.split('').reverse().join('')
          : current.digits;
      const correct = val === expected;
      const latencyMs = Math.min(15000, Math.max(200, Math.round(performance.now() - recallStartRef.current)));

      if (correct) {
        if (current.mode === 'forward') maxFwdRef.current = Math.max(maxFwdRef.current, current.digits.length);
        else maxRevRef.current = Math.max(maxRevRef.current, current.digits.length);
      }

      trialsRef.current.push({
        index: idx,
        label: `${current.digits.length} ${current.mode === 'reverse' ? (language === 'bn' ? 'উল্টো' : 'Rev') : (language === 'bn' ? 'সোজা' : 'Fwd')}`,
        condition: current.mode,
        correct,
        latencyMs,
        scoreContribution: correct ? 100 : 0,
      });

      setExpectedDisplay(expected);
      setLastCorrect(correct);
      setStage('feedback');

      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        if (idx + 1 >= rounds.length) {
          completedRef.current = true;
          onCompleteRef.current(
            evaluateWorkingMemory(trialsRef.current, maxFwdRef.current, maxRevRef.current),
          );
        } else {
          setIdx((i) => i + 1);
          updateInput('');
          setLastCorrect(null);
          setExpectedDisplay('');
          setStage('memorize');
        }
      }, correct ? 520 : 880);
    },
    [current, idx, language, rounds.length, stage, updateInput],
  );

  const pushDigit = useCallback(
    (d: string) => {
      if (stage !== 'recall' || !current || lockedRef.current) return;
      if (inputRef.current.length >= current.digits.length) return;
      const next = inputRef.current + d;
      updateInput(next);
      if (next.length === current.digits.length) {
        submitAnswer(next);
      }
    },
    [current, stage, submitAnswer, updateInput],
  );

  // Keyboard support for desktop users
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (stage !== 'recall') return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        pushDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        updateInput(inputRef.current.slice(0, -1));
      } else if (e.key === 'Enter' && inputRef.current.length > 0) {
        e.preventDefault();
        submitAnswer(inputRef.current);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, pushDigit, submitAnswer, updateInput]);

  if (!current) return null;

  const isReverse = current.mode === 'reverse';
  const progressPct = ((idx + 1) / rounds.length) * 100;
  const promptText =
    stage === 'memorize'
      ? (language === 'bn' ? 'সংখ্যাগুলো মনে রাখুন' : 'Memorize sequence')
      : stage === 'feedback'
        ? lastCorrect
          ? (language === 'bn' ? 'সঠিক!' : 'Correct!')
          : (language === 'bn' ? `সঠিক ক্রম: ${expectedDisplay}` : `Expected: ${expectedDisplay}`)
        : isReverse
          ? (language === 'bn' ? 'উল্টো ক্রমে লিখুন' : 'Enter in REVERSE order')
          : (language === 'bn' ? 'একই ক্রমে লিখুন' : 'Enter in exact order');

  return (
    <div className="flex h-full min-h-0 flex-col justify-between px-4 pb-4 pt-3">
      <div>
        <div className="flex items-center justify-between text-[12.5px] font-medium text-ink3 tabular-nums">
          <span>
            {language === 'bn' ? `ধাপ ${idx + 1}/${rounds.length}` : `Round ${idx + 1}/${rounds.length}`}
          </span>
          <span className={isReverse ? 'font-bold text-amber-500' : 'font-semibold text-accent'}>
            {isReverse ? (language === 'bn' ? 'রিভার্স' : 'Reverse') : (language === 'bn' ? 'ফরোয়ার্ড' : 'Forward')} · {current.digits.length}
          </span>
        </div>
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-surface3">
          <div className="h-full rounded-full bg-accent transition-[width] duration-200" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {/* Stimulus / Input Slot */}
      <div className="my-auto flex flex-col items-center gap-3.5 text-center">
        <p
          className={cn(
            'text-[13.5px] font-semibold tabular-nums',
            stage === 'feedback'
              ? lastCorrect
                ? 'text-emerald-500'
                : 'text-rose-500'
              : 'text-ink2',
          )}
        >
          {promptText}
        </p>

        <div
          className={cn(
            'flex min-h-[84px] w-full max-w-[320px] items-center justify-center rounded-3xl border px-4 transition-colors',
            stage === 'feedback'
              ? lastCorrect
                ? 'border-emerald-500/60 bg-emerald-500/12 text-emerald-500'
                : 'border-rose-500/60 bg-rose-500/12 text-rose-500'
              : 'border-hairline bg-surface2 text-ink',
          )}
        >
          {stage === 'memorize' ? (
            <span className="text-[36px] font-bold tracking-[0.22em] tabular-nums">
              {current.digits}
            </span>
          ) : (
            <div className="flex items-center gap-2">
              {Array.from({ length: current.digits.length }).map((_, k) => {
                const ch = input[k];
                return (
                  <span
                    key={k}
                    className={cn(
                      'grid size-10 place-items-center rounded-xl border text-[20px] font-bold tabular-nums',
                      ch
                        ? 'border-accent/50 bg-accentsoft text-ink'
                        : 'border-hairline bg-surface3 text-ink3',
                    )}
                  >
                    {ch ?? '·'}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Custom Digit Keypad */}
      <div className="mx-auto w-full max-w-[320px]">
        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              disabled={stage !== 'recall'}
              onClick={() => pushDigit(d)}
              className="tap min-h-[50px] rounded-2xl border border-hairline bg-surface2 text-[19px] font-bold text-ink transition-colors hover:bg-surface3 disabled:opacity-35 tabular-nums"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            disabled={stage !== 'recall' || input.length === 0}
            aria-label="Backspace"
            onClick={() => updateInput(inputRef.current.slice(0, -1))}
            className="tap flex min-h-[50px] items-center justify-center rounded-2xl border border-hairline bg-surface3 text-ink2 disabled:opacity-35"
          >
            <Delete className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={stage !== 'recall'}
            onClick={() => pushDigit('0')}
            className="tap min-h-[50px] rounded-2xl border border-hairline bg-surface2 text-[19px] font-bold text-ink transition-colors hover:bg-surface3 disabled:opacity-35 tabular-nums"
          >
            0
          </button>
          <button
            type="button"
            disabled={stage !== 'recall' || input.length === 0}
            onClick={() => submitAnswer(input)}
            className="tap min-h-[50px] rounded-2xl bg-accent text-[14px] font-bold text-white disabled:opacity-35"
          >
            {language === 'bn' ? 'জমা' : 'Check'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Test 3: Visual Pattern Memory (Spatial Grid Matrix)                */
/* ------------------------------------------------------------------ */

export function VisualMatrixTest({
  language,
  onComplete,
}: {
  language: BrainLanguage;
  onComplete: (result: DomainTestResult) => void;
}) {
  const rounds = useMemo(() => generateMatrixRounds(), []);
  const [idx, setIdx] = useState(0);
  const [stage, setStage] = useState<'show' | 'pick' | 'feedback'>('show');
  const [picked, setPicked] = useState<number[]>([]);

  const trialsRef = useRef<TrialTelemetry[]>([]);
  const maxGridRef = useRef(3);
  const perfectCountRef = useRef(0);
  const pickStartRef = useRef(0);
  const completedRef = useRef(false);
  const lockedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const current = rounds[idx];

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!current || stage !== 'show') return;
    lockedRef.current = false;
    const timer = window.setTimeout(() => {
      pickStartRef.current = performance.now();
      setPicked([]);
      setStage('pick');
    }, current.revealMs);
    return () => window.clearTimeout(timer);
  }, [current, stage]);

  const finishRound = (finalPicked: number[]) => {
    if (!current || completedRef.current || lockedRef.current) return;
    lockedRef.current = true;
    const targetSet = new Set(current.targets);
    const hits = finalPicked.filter((c) => targetSet.has(c)).length;
    const itemAcc = Math.round((hits / current.targets.length) * 100);
    const exactMatch = hits === current.targets.length;
    const latencyMs = Math.min(15000, Math.max(250, Math.round(performance.now() - pickStartRef.current)));

    if (exactMatch) {
      maxGridRef.current = Math.max(maxGridRef.current, current.gridSize);
      perfectCountRef.current += 1;
    }

    trialsRef.current.push({
      index: idx,
      label: `${current.gridSize}×${current.gridSize} (${hits}/${current.targets.length})`,
      condition: `${current.gridSize}x${current.gridSize}`,
      correct: exactMatch,
      latencyMs,
      scoreContribution: itemAcc,
    });

    setStage('feedback');
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      if (idx + 1 >= rounds.length) {
        completedRef.current = true;
        onCompleteRef.current(
          evaluateVisualMemory(trialsRef.current, maxGridRef.current, perfectCountRef.current),
        );
      } else {
        setIdx((i) => i + 1);
        setPicked([]);
        setStage('show');
      }
    }, 680);
  };

  const toggleCell = (cell: number) => {
    if (!current || stage !== 'pick' || lockedRef.current) return;
    if (picked.includes(cell)) {
      setPicked((p) => p.filter((x) => x !== cell));
      return;
    }
    const next = [...picked, cell];
    setPicked(next);
    if (next.length >= current.targets.length) {
      finishRound(next);
    }
  };

  if (!current) return null;
  const totalCells = current.gridSize * current.gridSize;
  const targetSet = new Set(current.targets);
  const progressPct = ((idx + 1) / rounds.length) * 100;

  return (
    <div className="flex h-full min-h-0 flex-col justify-between px-4 pb-6 pt-3">
      <div>
        <div className="flex items-center justify-between text-[12.5px] font-medium text-ink3 tabular-nums">
          <span>
            {language === 'bn' ? `ধাপ ${idx + 1}/${rounds.length}` : `Level ${idx + 1}/${rounds.length}`}
          </span>
          <span className="font-semibold text-teal-500">
            {current.gridSize}×{current.gridSize} · {current.targets.length} {language === 'bn' ? 'টি ঘর' : 'tiles'}
          </span>
        </div>
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-surface3">
          <div className="h-full rounded-full bg-teal-500 transition-[width] duration-200" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      <div className="my-auto flex flex-col items-center gap-4">
        <p className="text-[14px] font-semibold text-ink2 tabular-nums">
          {stage === 'show'
            ? (language === 'bn' ? 'নকশাটি মনে রাখুন…' : 'Memorize the pattern…')
            : stage === 'pick'
              ? (language === 'bn'
                ? `সঠিক ঘরগুলো বাছুন (${picked.length}/${current.targets.length})`
                : `Tap matching tiles (${picked.length}/${current.targets.length})`)
              : (language === 'bn' ? 'ফলাফল দেখুন' : 'Result')}
        </p>

        <div
          style={{
            gridTemplateColumns: `repeat(${current.gridSize}, minmax(0, 1fr))`,
            width: 'min(312px, 100%)',
          }}
          className="grid aspect-square gap-2 rounded-3xl border border-hairline bg-surface2 p-3"
        >
          {Array.from({ length: totalCells }).map((_, cell) => {
            const isTarget = targetSet.has(cell);
            const isPicked = picked.includes(cell);

            let cellStyle = 'border-hairline bg-surface3 text-transparent';
            let mark: 'hit' | 'miss' | null = null;
            if (stage === 'show' && isTarget) {
              cellStyle = 'border-teal-400 bg-teal-500 text-transparent shadow-[0_0_16px_rgba(20,184,166,0.45)]';
            } else if (stage === 'pick' && isPicked) {
              cellStyle = 'border-accent bg-accent text-transparent';
            } else if (stage === 'feedback') {
              if (isTarget && isPicked) {
                cellStyle = 'border-emerald-400 bg-emerald-500 text-white';
                mark = 'hit';
              } else if (isTarget && !isPicked) {
                cellStyle = 'border-amber-400 bg-amber-500/35 text-amber-500';
              } else if (!isTarget && isPicked) {
                cellStyle = 'border-rose-400 bg-rose-500 text-white';
                mark = 'miss';
              }
            }

            return (
              <button
                key={cell}
                type="button"
                disabled={stage !== 'pick'}
                aria-label={`Tile ${cell + 1}`}
                onClick={() => toggleCell(cell)}
                className={cn(
                  'tap grid min-h-[44px] place-items-center rounded-xl border transition-all duration-150',
                  cellStyle,
                )}
              >
                {mark === 'hit' && <Check className="size-5 stroke-[2.6]" aria-hidden="true" />}
                {mark === 'miss' && <X className="size-5 stroke-[2.6]" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-center text-[12px] text-ink3 tabular-nums">
        {language === 'bn'
          ? 'জ্বলে ওঠা সবগুলো ঘর মনে রেখে ট্যাপ করুন'
          : 'Tap every highlighted cell after it fades'}
      </p>
    </div>
  );
}
