import { useEffect, useMemo, useRef, useState } from 'react';
import { Delete } from 'lucide-react';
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

  const trialsRef = useRef<TrialTelemetry[]>([]);
  const maxFwdRef = useRef(0);
  const maxRevRef = useRef(0);
  const recallStartRef = useRef(0);
  const completedRef = useRef(false);

  const current = rounds[idx];

  useEffect(() => {
    if (!current || stage !== 'memorize') return;
    const timer = window.setTimeout(() => {
      recallStartRef.current = performance.now();
      setInput('');
      setStage('recall');
    }, current.revealMs);
    return () => window.clearTimeout(timer);
  }, [current, stage]);

  const submitAnswer = (val: string) => {
    if (!current || stage !== 'recall' || completedRef.current) return;
    const expected =
      current.mode === 'reverse'
        ? current.digits.split('').reverse().join('')
        : current.digits;
    const correct = val === expected;
    const latencyMs = Math.max(200, Math.round(performance.now() - recallStartRef.current));

    if (correct) {
      if (current.mode === 'forward') maxFwdRef.current = Math.max(maxFwdRef.current, current.digits.length);
      else maxRevRef.current = Math.max(maxRevRef.current, current.digits.length);
    }

    trialsRef.current.push({
      index: idx,
      label: `${current.digits.length}d ${current.mode === 'reverse' ? (language === 'bn' ? 'উল্টো' : 'Rev') : (language === 'bn' ? 'সোজা' : 'Fwd')}`,
      condition: current.mode,
      correct,
      latencyMs,
      scoreContribution: correct ? 100 : 0,
    });

    setLastCorrect(correct);
    setStage('feedback');

    window.setTimeout(() => {
      if (idx + 1 >= rounds.length) {
        completedRef.current = true;
        onComplete(evaluateWorkingMemory(trialsRef.current, maxFwdRef.current, maxRevRef.current));
      } else {
        setIdx((i) => i + 1);
        setInput('');
        setLastCorrect(null);
        setStage('memorize');
      }
    }, 620);
  };

  const pushDigit = (d: string) => {
    if (stage !== 'recall' || !current) return;
    if (input.length >= current.digits.length) return;
    const next = input + d;
    setInput(next);
    if (next.length === current.digits.length) {
      submitAnswer(next);
    }
  };

  if (!current) return null;

  const isReverse = current.mode === 'reverse';
  const promptText =
    stage === 'memorize'
      ? language === 'bn'
        ? 'সংখ্যাগুলো মনে রাখুন'
        : 'Memorize sequence'
      : isReverse
        ? language === 'bn'
          ? 'উল্টো ক্রমে লিখুন'
          : 'Enter in REVERSE order'
        : language === 'bn'
          ? 'একই ক্রমে লিখুন'
          : 'Enter in exact order';

  return (
    <div className="flex h-full min-h-0 flex-col justify-between px-4 pb-4 pt-3">
      {/* Round Header */}
      <div className="flex items-center justify-between text-[12.5px] font-medium text-ink3 tabular-nums">
        <span>
          {language === 'bn' ? `ধাপ ${idx + 1}/${rounds.length}` : `Round ${idx + 1}/${rounds.length}`}
        </span>
        <span className={isReverse ? 'font-bold text-amber-500' : 'font-semibold text-accent'}>
          {isReverse ? (language === 'bn' ? 'রিভার্স' : 'Reverse') : (language === 'bn' ? 'ফরোয়ার্ড' : 'Forward')} · {current.digits.length}d
        </span>
      </div>

      {/* Stimulus / Input Slot */}
      <div className="my-auto flex flex-col items-center gap-4 text-center">
        <p className="text-[13.5px] font-semibold text-ink2">{promptText}</p>

        <div
          className={cn(
            'flex min-h-[82px] w-full max-w-[320px] items-center justify-center rounded-[24px] border px-4 transition-colors',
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
            <div className="flex items-center gap-2.5">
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

      {/* Custom Android Digit Keypad */}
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
            onClick={() => setInput((s) => s.slice(0, -1))}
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

  const current = rounds[idx];

  useEffect(() => {
    if (!current || stage !== 'show') return;
    const timer = window.setTimeout(() => {
      pickStartRef.current = performance.now();
      setPicked([]);
      setStage('pick');
    }, current.revealMs);
    return () => window.clearTimeout(timer);
  }, [current, stage]);

  const finishRound = (finalPicked: number[]) => {
    if (!current || completedRef.current) return;
    const targetSet = new Set(current.targets);
    const hits = finalPicked.filter((c) => targetSet.has(c)).length;
    const itemAcc = Math.round((hits / current.targets.length) * 100);
    const exactMatch = hits === current.targets.length;
    const latencyMs = Math.max(250, Math.round(performance.now() - pickStartRef.current));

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
    window.setTimeout(() => {
      if (idx + 1 >= rounds.length) {
        completedRef.current = true;
        onComplete(evaluateVisualMemory(trialsRef.current, maxGridRef.current, perfectCountRef.current));
      } else {
        setIdx((i) => i + 1);
        setPicked([]);
        setStage('show');
      }
    }, 680);
  };

  const toggleCell = (cell: number) => {
    if (!current || stage !== 'pick') return;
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

  return (
    <div className="flex h-full min-h-0 flex-col justify-between px-4 pb-6 pt-3">
      <div className="flex items-center justify-between text-[12.5px] font-medium text-ink3 tabular-nums">
        <span>
          {language === 'bn' ? `ধাপ ${idx + 1}/${rounds.length}` : `Level ${idx + 1}/${rounds.length}`}
        </span>
        <span className="font-semibold text-teal-500">
          {current.gridSize}×{current.gridSize} · {current.targets.length} {language === 'bn' ? 'টি ঘর' : 'tiles'}
        </span>
      </div>

      <div className="my-auto flex flex-col items-center gap-4">
        <p className="text-[14px] font-semibold text-ink2 tabular-nums">
          {stage === 'show'
            ? (language === 'bn' ? 'নকশাটি মনে রাখুন…' : 'Memorize the pattern…')
            : stage === 'pick'
              ? (language === 'bn'
                ? `সঠিক ঘরগুলো বাছুন (${picked.length}/${current.targets.length})`
                : `Tap matching tiles (${picked.length}/${current.targets.length})`)
              : (language === 'bn' ? 'মূল্যায়ন সম্পন্ন' : 'Checked')}
        </p>

        <div
          style={{
            gridTemplateColumns: `repeat(${current.gridSize}, minmax(0, 1fr))`,
            width: 'min(312px, 100%)',
          }}
          className="grid aspect-square gap-2 rounded-[24px] border border-hairline bg-surface2 p-3"
        >
          {Array.from({ length: totalCells }).map((_, cell) => {
            const isTarget = targetSet.has(cell);
            const isPicked = picked.includes(cell);

            let cellStyle = 'border-hairline bg-surface3';
            if (stage === 'show' && isTarget) {
              cellStyle = 'border-teal-400 bg-teal-500 shadow-[0_0_16px_rgba(20,184,166,0.45)]';
            } else if (stage === 'pick' && isPicked) {
              cellStyle = 'border-accent bg-accent';
            } else if (stage === 'feedback') {
              if (isTarget && isPicked) cellStyle = 'border-emerald-400 bg-emerald-500';
              else if (isTarget && !isPicked) cellStyle = 'border-amber-400 bg-amber-500/45';
              else if (!isTarget && isPicked) cellStyle = 'border-rose-400 bg-rose-500';
            }

            return (
              <button
                key={cell}
                type="button"
                disabled={stage !== 'pick'}
                aria-label={`Tile ${cell + 1}`}
                onClick={() => toggleCell(cell)}
                className={cn(
                  'tap min-h-[44px] rounded-xl border transition-all duration-150',
                  cellStyle,
                )}
              />
            );
          })}
        </div>
      </div>

      <p className="text-center text-[12px] text-ink3 tabular-nums">
        {language === 'bn'
          ? 'জ্বলে ওঠা সবগুলো ঘর মনে রেখে ট্যাপ করুন'
          : 'Reconstruct every highlighted cell after it fades'}
      </p>
    </div>
  );
}
