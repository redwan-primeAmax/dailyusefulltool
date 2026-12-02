import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../../../utils/cn';
import {
  evaluateReactionSpeed,
  evaluateStroopFocus,
  type BrainLanguage,
  type DomainTestResult,
  type TrialTelemetry,
} from '../brainPowerModel';
import {
  generateSpeedTrials,
  generateStroopTrials,
  STROOP_COLORS,
  type StroopColorId,
} from '../brainPowerGenerators';

/* ------------------------------------------------------------------ */
/*  Test 2: Focus & Impulse Control (Stroop Color-Word Test)           */
/* ------------------------------------------------------------------ */

export function StroopFocusTest({
  language,
  onComplete,
}: {
  language: BrainLanguage;
  onComplete: (result: DomainTestResult) => void;
}) {
  const trialsSpec = useMemo(() => generateStroopTrials(14), []);
  const [idx, setIdx] = useState(0);
  const [flash, setFlash] = useState<'idle' | 'hit' | 'miss'>('idle');

  const resultsRef = useRef<TrialTelemetry[]>([]);
  const shownAtRef = useRef(performance.now());
  const lockedRef = useRef(false);

  const current = trialsSpec[idx];

  useEffect(() => {
    shownAtRef.current = performance.now();
    lockedRef.current = false;
  }, [idx]);

  const handlePick = (chosenColor: StroopColorId) => {
    if (!current || lockedRef.current) return;
    lockedRef.current = true;
    const latencyMs = Math.max(180, Math.round(performance.now() - shownAtRef.current));
    const correct = chosenColor === current.inkColor;

    const wordMeta = STROOP_COLORS.find((c) => c.id === current.wordColor)!;
    resultsRef.current.push({
      index: idx,
      label: `${language === 'bn' ? wordMeta.labelBn : wordMeta.labelEn} (${
        current.congruent
          ? language === 'bn'
            ? 'মিল'
            : 'Match'
          : language === 'bn'
            ? 'ভিন্ন কালি'
            : 'Conflict'
      })`,
      condition: current.congruent ? 'congruent' : 'incongruent',
      correct,
      latencyMs,
      scoreContribution: correct ? 100 : 0,
    });

    setFlash(correct ? 'hit' : 'miss');
    window.setTimeout(() => {
      setFlash('idle');
      if (idx + 1 >= trialsSpec.length) {
        onComplete(evaluateStroopFocus(resultsRef.current));
      } else {
        setIdx((i) => i + 1);
      }
    }, 240);
  };

  if (!current) return null;
  const wordMeta = STROOP_COLORS.find((c) => c.id === current.wordColor)!;
  const inkMeta = STROOP_COLORS.find((c) => c.id === current.inkColor)!;

  return (
    <div className="flex h-full min-h-0 flex-col justify-between px-4 pb-5 pt-3">
      <div className="flex items-center justify-between text-[12.5px] font-medium text-ink3 tabular-nums">
        <span>
          {language === 'bn' ? `প্রশ্ন ${idx + 1}/${trialsSpec.length}` : `Trial ${idx + 1}/${trialsSpec.length}`}
        </span>
        <span className="font-semibold text-violet-400">
          {language === 'bn' ? 'কালির আসল রং বাছুন' : 'Match INK color'}
        </span>
      </div>

      {/* Center Stroop Word Stimulus */}
      <div className="my-auto flex flex-col items-center gap-3 text-center">
        <p className="text-[12.5px] text-ink3">
          {language === 'bn' ? 'লেখাটি কোন রঙের কালিতে?' : 'What COLOR is the text drawn in?'}
        </p>

        <div
          className={cn(
            'flex min-h-[136px] w-full max-w-[320px] items-center justify-center rounded-[28px] border bg-surface2 px-6 transition-colors',
            flash === 'hit'
              ? 'border-emerald-500/70'
              : flash === 'miss'
                ? 'border-rose-500/70'
                : 'border-hairline',
          )}
        >
          <span
            style={{ color: inkMeta.hex }}
            className="text-[44px] font-black tracking-wide select-none"
          >
            {language === 'bn' ? wordMeta.labelBn : wordMeta.labelEn}
          </span>
        </div>
      </div>

      {/* Bottom 2x2 Color Choice Grid */}
      <div className="mx-auto grid w-full max-w-[340px] grid-cols-2 gap-3">
        {STROOP_COLORS.map((color) => (
          <button
            key={color.id}
            type="button"
            onClick={() => handlePick(color.id)}
            className="tap flex min-h-[60px] items-center justify-center gap-2.5 rounded-2xl border border-hairline bg-surface2 px-4 text-[16px] font-bold text-ink transition-colors hover:bg-surface3"
          >
            <span
              className="size-4 shrink-0 rounded-full"
              style={{ backgroundColor: color.hex }}
              aria-hidden="true"
            />
            <span>{language === 'bn' ? color.labelBn : color.labelEn}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Test 4: Processing Speed & Vigilance (Go / No-Go Reaction)         */
/* ------------------------------------------------------------------ */

export function ReactionSpeedTest({
  language,
  onComplete,
}: {
  language: BrainLanguage;
  onComplete: (result: DomainTestResult) => void;
}) {
  const trialsSpec = useMemo(() => generateSpeedTrials(10), []);
  const [idx, setIdx] = useState(0);
  const [stage, setStage] = useState<'wait' | 'go' | 'nogo' | 'feedback'>('wait');
  const [message, setMessage] = useState('');
  const [falseStarts, setFalseStarts] = useState(0);

  const resultsRef = useRef<TrialTelemetry[]>([]);
  const falseStartRef = useRef(0);
  const cueTimeRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const clearAll = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    timerRef.current = null;
    timeoutRef.current = null;
  };

  const advance = (delay = 520) => {
    clearAll();
    timerRef.current = window.setTimeout(() => {
      if (idx + 1 >= trialsSpec.length) {
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete(evaluateReactionSpeed(resultsRef.current, falseStartRef.current));
        }
      } else {
        setIdx((i) => i + 1);
        setMessage('');
        setStage('wait');
      }
    }, delay);
  };

  useEffect(() => {
    const spec = trialsSpec[idx];
    if (!spec || stage !== 'wait') return;

    timerRef.current = window.setTimeout(() => {
      cueTimeRef.current = performance.now();
      if (spec.kind === 'go') {
        setStage('go');
        timeoutRef.current = window.setTimeout(() => {
          resultsRef.current.push({
            index: idx,
            label: language === 'bn' ? 'সময় শেষ' : 'Go (Timeout)',
            condition: 'go',
            correct: false,
            latencyMs: 1200,
            scoreContribution: 0,
          });
          setMessage(language === 'bn' ? 'সময় শেষ!' : 'Too slow');
          setStage('feedback');
          advance();
        }, 1400);
      } else {
        setStage('nogo');
        timeoutRef.current = window.setTimeout(() => {
          // Held back cleanly on No-Go trap!
          resultsRef.current.push({
            index: idx,
            label: language === 'bn' ? 'বিরত (সঠিক)' : 'No-Go Held',
            condition: 'nogo',
            correct: true,
            latencyMs: 950,
            scoreContribution: 100,
          });
          setMessage(language === 'bn' ? 'সঠিক নিয়ন্ত্রণ!' : 'Good hold!');
          setStage('feedback');
          advance();
        }, 1250);
      }
    }, spec.delayMs);

    return clearAll;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, stage]);

  const handleTap = () => {
    const spec = trialsSpec[idx];
    if (!spec || stage === 'feedback') return;

    if (stage === 'wait') {
      falseStartRef.current += 1;
      setFalseStarts(falseStartRef.current);
      setMessage(language === 'bn' ? 'আগেই ট্যাপ করেছেন! অপেক্ষা করুন' : 'Too early! Wait for green');
      clearAll();
      timerRef.current = window.setTimeout(() => {
        setMessage('');
        setStage('wait');
      }, 650);
      return;
    }

    if (stage === 'go') {
      const rt = Math.max(120, Math.round(performance.now() - cueTimeRef.current));
      resultsRef.current.push({
        index: idx,
        label: `${language === 'bn' ? 'দ্রুত চাপ' : 'Go'} ${rt}ms`,
        condition: 'go',
        correct: true,
        latencyMs: rt,
        scoreContribution: 100,
      });
      setMessage(`${rt} ms`);
      setStage('feedback');
      advance(480);
      return;
    }

    if (stage === 'nogo') {
      const rt = Math.max(120, Math.round(performance.now() - cueTimeRef.current));
      resultsRef.current.push({
        index: idx,
        label: language === 'bn' ? 'ভুল চাপ' : 'No-Go Tap',
        condition: 'nogo',
        correct: false,
        latencyMs: rt,
        scoreContribution: 0,
      });
      setMessage(language === 'bn' ? 'ভুল সংকেত! ট্যাপ করা যাবে না' : 'Trap! Hold on Amber/Red');
      setStage('feedback');
      advance(650);
    }
  };

  const zoneColors =
    stage === 'go'
      ? 'border-emerald-400 bg-emerald-500 text-white'
      : stage === 'nogo'
        ? 'border-rose-400 bg-rose-500 text-white'
        : stage === 'feedback'
          ? 'border-hairline bg-surface2 text-ink'
          : 'border-hairline bg-surface2 text-ink2';

  return (
    <div className="flex h-full min-h-0 flex-col justify-between px-4 pb-5 pt-3">
      <div className="flex items-center justify-between text-[12.5px] font-medium text-ink3 tabular-nums">
        <span>
          {language === 'bn' ? `ধাপ ${idx + 1}/${trialsSpec.length}` : `Trial ${idx + 1}/${trialsSpec.length}`}
        </span>
        <span>
          {language === 'bn' ? `আগাম ট্যাপ: ${falseStarts}` : `Early taps: ${falseStarts}`}
        </span>
      </div>

      <button
        type="button"
        onPointerDown={handleTap}
        className={cn(
          'my-3 flex flex-1 flex-col items-center justify-center gap-3 rounded-[28px] border-2 px-6 text-center transition-colors select-none',
          zoneColors,
        )}
      >
        <span className="text-[28px] font-black tracking-tight tabular-nums">
          {stage === 'wait'
            ? (message || (language === 'bn' ? 'সবুজের জন্য অপেক্ষা করুন…' : 'Wait for GREEN…'))
            : stage === 'go'
              ? (language === 'bn' ? 'এখন ট্যাপ করুন!' : 'TAP NOW!')
              : stage === 'nogo'
                ? (language === 'bn' ? 'থামুন! ট্যাপ নয়' : 'HOLD! DO NOT TAP')
                : message}
        </span>
        <span className="text-[13px] font-medium opacity-80">
          {stage === 'wait'
            ? (language === 'bn' ? 'লাল/হলুদ এলে হাত সরিয়ে রাখুন' : 'Do not tap if Amber/Red appears')
            : ''}
        </span>
      </button>
    </div>
  );
}
