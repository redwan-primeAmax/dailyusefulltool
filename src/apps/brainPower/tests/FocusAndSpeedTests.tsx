import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  const timerRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const current = trialsSpec[idx];

  useEffect(() => {
    shownAtRef.current = performance.now();
    lockedRef.current = false;
  }, [idx]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handlePick = (chosenColor: StroopColorId) => {
    if (!current || lockedRef.current || completedRef.current) return;
    lockedRef.current = true;
    const latencyMs = Math.min(12000, Math.max(160, Math.round(performance.now() - shownAtRef.current)));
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
    timerRef.current = window.setTimeout(() => {
      setFlash('idle');
      if (idx + 1 >= trialsSpec.length) {
        completedRef.current = true;
        onComplete(evaluateStroopFocus(resultsRef.current));
      } else {
        setIdx((i) => i + 1);
      }
    }, 220);
  };

  if (!current) return null;
  const wordMeta = STROOP_COLORS.find((c) => c.id === current.wordColor)!;
  const inkMeta = STROOP_COLORS.find((c) => c.id === current.inkColor)!;
  const progressPct = ((idx + 1) / trialsSpec.length) * 100;

  return (
    <div className="flex h-full min-h-0 flex-col justify-between px-4 pb-5 pt-3">
      <div>
        <div className="flex items-center justify-between text-[12.5px] font-medium text-ink3 tabular-nums">
          <span>
            {language === 'bn' ? `প্রশ্ন ${idx + 1}/${trialsSpec.length}` : `Trial ${idx + 1}/${trialsSpec.length}`}
          </span>
          <span className="font-semibold text-violet-500">
            {language === 'bn' ? 'কালির আসল রং বাছুন' : 'Match INK color'}
          </span>
        </div>
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-surface3">
          <div className="h-full rounded-full bg-violet-500 transition-[width] duration-200" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {/* Center Stroop Word Stimulus */}
      <div className="my-auto flex flex-col items-center gap-3 text-center">
        <p className="text-[13px] font-medium text-ink2">
          {language === 'bn' ? 'লেখাটি কোন রঙের কালিতে?' : 'What COLOR is the ink?'}
        </p>

        <div
          className={cn(
            'flex min-h-[144px] w-full max-w-[320px] items-center justify-center rounded-3xl border bg-surface2 px-6 transition-colors duration-150',
            flash === 'hit'
              ? 'border-emerald-500 bg-emerald-500/8'
              : flash === 'miss'
                ? 'border-rose-500 bg-rose-500/8'
                : 'border-hairline',
          )}
        >
          <span
            data-testid="stroop-word"
            style={{ color: inkMeta.hex }}
            className="text-[46px] font-black tracking-wide select-none"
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
            data-testid={`stroop-btn-${color.id}`}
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

type ReactionStage = 'wait' | 'penalty' | 'go' | 'nogo' | 'feedback';

export function ReactionSpeedTest({
  language,
  onComplete,
}: {
  language: BrainLanguage;
  onComplete: (result: DomainTestResult) => void;
}) {
  const trialsSpec = useMemo(() => generateSpeedTrials(10), []);
  const [idx, setIdx] = useState(0);
  const [stage, setStage] = useState<ReactionStage>('wait');
  const [message, setMessage] = useState('');
  const [feedbackTone, setFeedbackTone] = useState<'good' | 'bad' | 'neutral'>('neutral');
  const [falseStarts, setFalseStarts] = useState(0);

  const resultsRef = useRef<TrialTelemetry[]>([]);
  const falseStartRef = useRef(0);
  const cueTimeRef = useRef(0);
  const stageLockRef = useRef(false);
  const stageTimerRef = useRef<number | null>(null);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const clearStageTimer = useCallback(() => {
    if (stageTimerRef.current !== null) {
      window.clearTimeout(stageTimerRef.current);
      stageTimerRef.current = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => clearStageTimer, [clearStageTimer]);

  // Independent, deterministic timer lifecycle per stage so transitions NEVER cancel their own target timer!
  useEffect(() => {
    if (completedRef.current) return;
    const spec = trialsSpec[idx];
    if (!spec) return;

    clearStageTimer();
    stageLockRef.current = false;

    if (stage === 'wait') {
      stageTimerRef.current = window.setTimeout(() => {
        setMessage('');
        setStage(spec.kind === 'go' ? 'go' : 'nogo');
      }, spec.delayMs);
      return clearStageTimer;
    }

    if (stage === 'penalty') {
      stageTimerRef.current = window.setTimeout(() => {
        setMessage('');
        setStage('wait');
      }, 680);
      return clearStageTimer;
    }

    if (stage === 'go') {
      cueTimeRef.current = performance.now();
      stageTimerRef.current = window.setTimeout(() => {
        if (stageLockRef.current) return;
        stageLockRef.current = true;
        resultsRef.current.push({
          index: idx,
          label: language === 'bn' ? 'সময় শেষ' : 'Go (Timeout)',
          condition: 'go',
          correct: false,
          latencyMs: 1350,
          scoreContribution: 0,
        });
        setFeedbackTone('bad');
        setMessage(language === 'bn' ? 'সময় শেষ!' : 'Too slow');
        setStage('feedback');
      }, 1450);
      return clearStageTimer;
    }

    if (stage === 'nogo') {
      cueTimeRef.current = performance.now();
      stageTimerRef.current = window.setTimeout(() => {
        if (stageLockRef.current) return;
        stageLockRef.current = true;
        resultsRef.current.push({
          index: idx,
          label: language === 'bn' ? 'বিরত (সঠিক)' : 'No-Go Held',
          condition: 'nogo',
          correct: true,
          latencyMs: 950,
          scoreContribution: 100,
        });
        setFeedbackTone('good');
        setMessage(language === 'bn' ? 'সঠিক নিয়ন্ত্রণ!' : 'Good hold!');
        setStage('feedback');
      }, 1150);
      return clearStageTimer;
    }

    if (stage === 'feedback') {
      stageTimerRef.current = window.setTimeout(() => {
        if (idx + 1 >= trialsSpec.length) {
          if (!completedRef.current) {
            completedRef.current = true;
            onCompleteRef.current(
              evaluateReactionSpeed(resultsRef.current, falseStartRef.current),
            );
          }
        } else {
          setMessage('');
          setFeedbackTone('neutral');
          setIdx((i) => i + 1);
          setStage('wait');
        }
      }, 520);
      return clearStageTimer;
    }

    return clearStageTimer;
  }, [idx, stage, trialsSpec, language, clearStageTimer]);

  const handleTap = useCallback(() => {
    if (completedRef.current || stageLockRef.current) return;
    const spec = trialsSpec[idx];
    if (!spec) return;

    if (stage === 'wait') {
      stageLockRef.current = true;
      clearStageTimer();
      falseStartRef.current += 1;
      setFalseStarts(falseStartRef.current);
      setFeedbackTone('bad');
      setMessage(language === 'bn' ? 'আগেই ট্যাপ করেছেন! অপেক্ষা করুন' : 'Too early! Wait for green');
      setStage('penalty');
      return;
    }

    if (stage === 'go') {
      stageLockRef.current = true;
      clearStageTimer();
      const rt = Math.max(110, Math.round(performance.now() - cueTimeRef.current));
      resultsRef.current.push({
        index: idx,
        label: `${language === 'bn' ? 'দ্রুত চাপ' : 'Go'} ${rt}ms`,
        condition: 'go',
        correct: true,
        latencyMs: rt,
        scoreContribution: 100,
      });
      setFeedbackTone('good');
      setMessage(`${rt} ms`);
      setStage('feedback');
      return;
    }

    if (stage === 'nogo') {
      stageLockRef.current = true;
      clearStageTimer();
      const rt = Math.max(110, Math.round(performance.now() - cueTimeRef.current));
      resultsRef.current.push({
        index: idx,
        label: language === 'bn' ? 'ভুল চাপ' : 'No-Go Tap',
        condition: 'nogo',
        correct: false,
        latencyMs: rt,
        scoreContribution: 0,
      });
      setFeedbackTone('bad');
      setMessage(language === 'bn' ? 'ভুল সংকেত! ট্যাপ করবেন না' : 'Trap! Hold on Red');
      setStage('feedback');
    }
  }, [idx, stage, trialsSpec, language, clearStageTimer]);

  // Allow keyboard Space / Enter on desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        handleTap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTap]);

  const progressPct = ((idx + 1) / trialsSpec.length) * 100;

  const arenaStyle =
    stage === 'go'
      ? 'border-emerald-400 bg-emerald-500 text-white shadow-lg shadow-emerald-500/25'
      : stage === 'nogo'
        ? 'border-rose-400 bg-rose-500 text-white shadow-lg shadow-rose-500/25'
        : stage === 'penalty'
          ? 'border-amber-500/70 bg-amber-500/12 text-amber-500'
          : stage === 'feedback'
            ? feedbackTone === 'good'
              ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-500'
              : 'border-rose-500/50 bg-rose-500/10 text-rose-500'
            : 'border-hairline bg-surface2 text-ink';

  const mainPrompt =
    stage === 'wait'
      ? (language === 'bn' ? 'সবুজের জন্য অপেক্ষা করুন…' : 'Wait for GREEN…')
      : stage === 'go'
        ? (language === 'bn' ? 'এখন ট্যাপ করুন!' : 'TAP NOW!')
        : stage === 'nogo'
          ? (language === 'bn' ? 'থামুন! ট্যাপ করবেন না' : 'HOLD! DO NOT TAP')
          : message;

  const subPrompt =
    stage === 'wait'
      ? (language === 'bn' ? 'লাল এলে হাত সরিয়ে রাখুন' : 'Hold back if RED appears')
      : stage === 'nogo'
        ? (language === 'bn' ? '১ সেকেন্ড অপেক্ষা করুন…' : 'Wait 1 second…')
        : '';

  return (
    <div className="flex h-full min-h-0 flex-col justify-between px-4 pb-5 pt-3">
      <div>
        <div className="flex items-center justify-between text-[12.5px] font-medium text-ink3 tabular-nums">
          <span>
            {language === 'bn' ? `ধাপ ${idx + 1}/${trialsSpec.length}` : `Trial ${idx + 1}/${trialsSpec.length}`}
          </span>
          <span>
            {language === 'bn' ? `আগাম ট্যাপ: ${falseStarts}` : `Early taps: ${falseStarts}`}
          </span>
        </div>
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-surface3">
          <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-200" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      <button
        type="button"
        data-testid="reaction-arena-btn"
        data-stage={stage}
        onPointerDown={(e) => {
          e.preventDefault();
          handleTap();
        }}
        className={cn(
          'my-4 flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border-2 px-6 text-center transition-colors duration-150 select-none',
          arenaStyle,
        )}
      >
        <div
          className={cn(
            'size-14 rounded-full border-4 transition-transform duration-150',
            stage === 'go'
              ? 'scale-110 border-white/80 bg-white/25'
              : stage === 'nogo'
                ? 'border-white/80 bg-white/15'
                : stage === 'wait'
                  ? 'border-ink3/30 bg-surface3'
                  : 'hidden',
          )}
          aria-hidden="true"
        />
        <span className="text-[28px] font-extrabold tracking-tight tabular-nums [text-wrap:balance]">
          {mainPrompt}
        </span>
        {subPrompt && (
          <span className="text-[13px] font-medium opacity-80">{subPrompt}</span>
        )}
      </button>
    </div>
  );
}
