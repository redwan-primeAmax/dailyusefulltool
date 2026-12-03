import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SETTINGS_KEYS } from '../../db/trackerService';
import { useSettings } from '../../hooks/useTracker';
import { toDateKey } from '../../utils/date';
import { playMathTone } from './mathPracticeAudio';
import {
  computeMathStreak,
  generateChoices,
  generatePracticeDeck,
  isAnswerCorrect,
} from './mathPracticeModel';
import {
  DEFAULT_MATH_PRACTICE,
  type AnsweredRecord,
  type MathPracticeSettings,
  type MathQuestion,
} from './mathPracticeTypes';
import { MathPlayScreen, type AnswerFeedback } from './components/MathPlayScreen';
import { MathResultScreen } from './components/MathResultScreen';
import { MathStartScreen } from './components/MathStartScreen';

type PracticePhase = 'title' | 'playing' | 'paused' | 'result';

export function MathPracticeApp() {
  const { settings, update, loaded } = useSettings<MathPracticeSettings>(
    SETTINGS_KEYS.mathpractice,
    DEFAULT_MATH_PRACTICE,
  );

  const [phase, setPhase] = useState<PracticePhase>('title');
  const [deck, setDeck] = useState<MathQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [runStreak, setRunStreak] = useState(0);
  const [bestRunStreak, setBestRunStreak] = useState(0);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [remainingSec, setRemainingSec] = useState<number | null>(null);

  const questionStartRef = useRef<number>(Date.now());
  const advanceTimerRef = useRef<number | null>(null);
  const recordsRef = useRef<AnsweredRecord[]>([]);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const autostartDoneRef = useRef(false);

  const currentQuestion = deck[index] ?? null;

  const choices = useMemo(() => {
    if (!currentQuestion) return [];
    return generateChoices(currentQuestion.answer, currentQuestion.allowsDecimal);
  }, [currentQuestion]);

  const clearAdvanceTimer = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    document.body.dataset.state = phase;
    return () => {
      if (document.body.dataset.state === phase) {
        delete document.body.dataset.state;
      }
    };
  }, [phase]);

  useEffect(() => () => clearAdvanceTimer(), [clearAdvanceTimer]);

  const finishSession = useCallback(
    (finalRecords: AnsweredRecord[]) => {
      clearAdvanceTimer();
      setFeedback(null);
      setPhase('result');

      const cur = settingsRef.current;
      playMathTone('complete', cur.soundEnabled);

      const solvedCount = finalRecords.filter((r) => r.correct).length;
      const accuracy =
        finalRecords.length > 0 ? Math.round((solvedCount / finalRecords.length) * 100) : 0;

      const streakPatch = computeMathStreak(
        cur.streak,
        cur.bestStreak,
        cur.lastPlayedDate,
        toDateKey(new Date()),
      );

      update({
        ...streakPatch,
        totalSolved: cur.totalSolved + solvedCount,
        bestAccuracy: Math.max(cur.bestAccuracy, accuracy),
      });
    },
    [clearAdvanceTimer, update],
  );

  const startSession = useCallback(() => {
    clearAdvanceTimer();
    const cur = settingsRef.current;
    const nextDeck = generatePracticeDeck(cur);
    setDeck(nextDeck);
    setIndex(0);
    setInputValue('');
    recordsRef.current = [];
    setRecords([]);
    setRunStreak(0);
    setBestRunStreak(0);
    setFeedback(null);
    setRemainingSec(cur.timerSec > 0 ? cur.timerSec : null);
    questionStartRef.current = Date.now();
    setPhase('playing');
  }, [clearAdvanceTimer]);

  useEffect(() => {
    if (!loaded || autostartDoneRef.current) return;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        autostartDoneRef.current = true;
        startSession();
      }
    }
  }, [loaded, startSession]);

  // Countdown timer when timed mode is active
  useEffect(() => {
    if (phase !== 'playing' || remainingSec === null) return;
    if (remainingSec <= 0) {
      finishSession(recordsRef.current);
      return;
    }
    const id = window.setInterval(() => {
      setRemainingSec((prev) => (prev === null ? null : Math.max(0, prev - 1)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, remainingSec, finishSession]);

  const submitAnswer = useCallback(
    (rawAnswer: string) => {
      if (phase !== 'playing' || !currentQuestion || feedback !== null) return;
      const correct = isAnswerCorrect(rawAnswer, currentQuestion.answer);
      const elapsedMs = Math.max(100, Date.now() - questionStartRef.current);

      const nextRecord: AnsweredRecord = {
        question: currentQuestion,
        userAnswer: rawAnswer,
        correct,
        elapsedMs,
      };
      const nextRecords = [...recordsRef.current, nextRecord];
      recordsRef.current = nextRecords;
      setRecords(nextRecords);

      if (correct) {
        setRunStreak((prev) => {
          const next = prev + 1;
          setBestRunStreak((b) => Math.max(b, next));
          return next;
        });
        playMathTone('correct', settingsRef.current.soundEnabled);
      } else {
        setRunStreak(0);
        playMathTone('wrong', settingsRef.current.soundEnabled);
      }

      setFeedback({
        status: correct ? 'correct' : 'wrong',
        expected: currentQuestion.answer,
      });

      const delayMs = correct ? 420 : 950;
      advanceTimerRef.current = window.setTimeout(() => {
        setFeedback(null);
        setInputValue('');
        if (index + 1 >= deck.length) {
          finishSession(nextRecords);
        } else {
          setIndex((i) => i + 1);
          questionStartRef.current = Date.now();
        }
      }, delayMs);
    },
    [phase, currentQuestion, feedback, index, deck.length, finishSession],
  );

  const handleAppendKey = useCallback((key: string) => {
    setInputValue((prev) => {
      if (prev.length >= 10) return prev;
      if (key === '.' && prev.includes('.')) return prev;
      if (key === '.' && (prev === '' || prev === '-')) return `${prev}0.`;
      if (prev === '0' && key !== '.') return key;
      return `${prev}${key}`;
    });
  }, []);

  const handleBackspace = useCallback(() => {
    setInputValue((prev) => prev.slice(0, -1));
  }, []);

  const handleClearInput = useCallback(() => {
    setInputValue('');
  }, []);

  const handleToggleSign = useCallback(() => {
    setInputValue((prev) => (prev.startsWith('-') ? prev.slice(1) : `-${prev}`));
  }, []);

  const handleSubmitKeypad = useCallback(() => {
    const trimmed = inputValue.trim();
    if (!trimmed || trimmed === '-' || trimmed === '.' || trimmed === '-.') return;
    submitAnswer(trimmed);
  }, [inputValue, submitAnswer]);

  const handleToggleSound = useCallback(() => {
    update({ soundEnabled: !settingsRef.current.soundEnabled });
  }, [update]);

  const handlePause = useCallback(() => {
    clearAdvanceTimer();
    if (feedback !== null) {
      setFeedback(null);
      setInputValue('');
      if (index + 1 >= deck.length) {
        finishSession(recordsRef.current);
        return;
      }
      setIndex((i) => i + 1);
    }
    setPhase('paused');
  }, [clearAdvanceTimer, feedback, index, deck.length, finishSession]);

  const handleResume = useCallback(() => {
    setPhase('playing');
    questionStartRef.current = Date.now();
  }, []);

  // Physical keyboard support for fast desktop/tablet play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');
      if (inInput) return;

      if (phase === 'title') {
        if (e.key === 'Enter' && target?.tagName !== 'BUTTON') {
          e.preventDefault();
          startSession();
        }
        return;
      }

      if (phase === 'paused') {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          handleResume();
        }
        return;
      }

      if (phase !== 'playing') return;

      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        e.preventDefault();
        handlePause();
        return;
      }

      if (settingsRef.current.inputMode !== 'keypad' || feedback !== null) return;

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleAppendKey(e.key);
      } else if (e.key === '.') {
        e.preventDefault();
        handleAppendKey('.');
      } else if (e.key === '-') {
        e.preventDefault();
        handleToggleSign();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmitKeypad();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    feedback,
    startSession,
    handlePause,
    handleResume,
    handleAppendKey,
    handleToggleSign,
    handleBackspace,
    handleSubmitKeypad,
  ]);

  if (phase === 'title') {
    return <MathStartScreen settings={settings} onUpdate={update} onStart={startSession} />;
  }

  if (phase === 'result') {
    return (
      <MathResultScreen
        records={records}
        bestRunStreak={bestRunStreak}
        settings={settings}
        onPracticeAgain={startSession}
        onBackToSetup={() => setPhase('title')}
      />
    );
  }

  if (!currentQuestion) return null;

  return (
    <MathPlayScreen
      settings={settings}
      question={currentQuestion}
      index={index}
      total={deck.length}
      correctCount={records.filter((r) => r.correct).length}
      runStreak={runStreak}
      remainingSec={remainingSec}
      inputValue={inputValue}
      choices={choices}
      feedback={feedback}
      paused={phase === 'paused'}
      onAppendKey={handleAppendKey}
      onBackspace={handleBackspace}
      onClearInput={handleClearInput}
      onToggleSign={handleToggleSign}
      onSubmitKeypad={handleSubmitKeypad}
      onSelectChoice={(choice) => submitAnswer(String(choice))}
      onToggleSound={handleToggleSound}
      onPause={handlePause}
      onResume={handleResume}
      onRestart={startSession}
      onExitToSetup={() => {
        clearAdvanceTimer();
        setPhase('title');
      }}
    />
  );
}
