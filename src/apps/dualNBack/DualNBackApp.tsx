import { useCallback, useEffect, useRef, useState } from 'react';
import { SETTINGS_KEYS } from '../../db/trackerService';
import { useSettings } from '../../hooks/useTracker';
import { toDateKey } from '../../utils/date';
import {
  playFeedbackTone,
  speakStimulusLetter,
  stopDualNBackAudio,
} from './dualNBackAudio';
import {
  computeLiveSummary,
  computeUpdatedStreak,
  DEFAULT_DUAL_N_BACK,
  generateSequence,
  SPEED_MS,
  summarizeSession,
  type DualNBackSettings,
  type NBackTrial,
  type SessionSummary,
  type TrialResponse,
} from './dualNBackModel';
import { DualNBackPlay, type PressFeedback } from './components/DualNBackPlay';
import { DualNBackResult } from './components/DualNBackResult';
import { DualNBackStart } from './components/DualNBackStart';

type GamePhase = 'title' | 'playing' | 'paused' | 'result';

export function DualNBackApp() {
  const { settings, update, loaded } = useSettings<DualNBackSettings>(
    SETTINGS_KEYS.dualnback,
    DEFAULT_DUAL_N_BACK,
  );

  const [phase, setPhase] = useState<GamePhase>('title');
  const [sequence, setSequence] = useState<NBackTrial[]>([]);
  const [trialIndex, setTrialIndex] = useState(0);
  const [stimulusVisible, setStimulusVisible] = useState(false);
  const [posFeedback, setPosFeedback] = useState<PressFeedback>('idle');
  const [audioFeedback, setAudioFeedback] = useState<PressFeedback>('idle');
  const [responseTick, setResponseTick] = useState(0);
  const [summary, setSummary] = useState<SessionSummary | null>(null);

  const responsesRef = useRef<TrialResponse[]>([]);
  const sequenceRef = useRef<NBackTrial[]>([]);
  const trialIndexRef = useRef(0);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const hideTimerRef = useRef<number | null>(null);
  const nextTimerRef = useRef<number | null>(null);
  const autostartDoneRef = useRef(false);

  const clearTimers = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
  }, []);

  // Mirror state on document.body.dataset.state for predictable testing & accessibility
  useEffect(() => {
    document.body.dataset.state = phase;
    return () => {
      if (document.body.dataset.state === phase) {
        delete document.body.dataset.state;
      }
    };
  }, [phase]);

  useEffect(() => {
    return () => {
      clearTimers();
      stopDualNBackAudio();
    };
  }, [clearTimers]);

  const finishRound = useCallback(
    (finalSeq: NBackTrial[], nLevel: number, mode: DualNBackSettings['mode']) => {
      clearTimers();
      stopDualNBackAudio();
      const result = summarizeSession(finalSeq, responsesRef.current, nLevel, mode);
      setSummary(result);
      setPhase('result');

      const cur = settingsRef.current;
      playFeedbackTone('complete', cur.soundEnabled);

      const streakPatch = computeUpdatedStreak(
        cur.streak,
        cur.bestStreak,
        cur.lastPlayedDate,
        toDateKey(new Date()),
      );
      update({
        ...streakPatch,
        totalSessions: cur.totalSessions + 1,
        highestN:
          result.combinedAccuracy >= 70 ? Math.max(cur.highestN, nLevel) : cur.highestN,
        bestAccuracy: Math.max(cur.bestAccuracy, result.combinedAccuracy),
      });
    },
    [clearTimers, update],
  );

  const runTrial = useCallback(
    (index: number, activeSeq: NBackTrial[], activeSettings: DualNBackSettings) => {
      clearTimers();
      if (index >= activeSeq.length) {
        finishRound(activeSeq, activeSettings.nLevel, activeSettings.mode);
        return;
      }

      trialIndexRef.current = index;
      setTrialIndex(index);
      setPosFeedback('idle');
      setAudioFeedback('idle');
      setStimulusVisible(true);

      const trial = activeSeq[index];
      if (activeSettings.mode !== 'position') {
        speakStimulusLetter(trial.letter, activeSettings.soundEnabled);
      }

      const timing = SPEED_MS[activeSettings.speed];
      hideTimerRef.current = window.setTimeout(() => {
        setStimulusVisible(false);
      }, timing.showMs);

      nextTimerRef.current = window.setTimeout(() => {
        runTrial(index + 1, activeSeq, settingsRef.current);
      }, timing.intervalMs);
    },
    [clearTimers, finishRound],
  );

  const startRound = useCallback(
    (overrideNLevel?: number) => {
      clearTimers();
      stopDualNBackAudio();
      const nextN = overrideNLevel ?? settingsRef.current.nLevel;
      const effectiveSettings: DualNBackSettings = {
        ...settingsRef.current,
        nLevel: nextN,
      };
      if (overrideNLevel !== undefined && overrideNLevel !== settingsRef.current.nLevel) {
        update({ nLevel: overrideNLevel });
      }

      const seq = generateSequence(effectiveSettings.nLevel, effectiveSettings.trials);
      sequenceRef.current = seq;
      responsesRef.current = seq.map(() => ({ posPressed: false, audioPressed: false }));
      setSequence(seq);
      setTrialIndex(0);
      trialIndexRef.current = 0;
      setResponseTick((t) => t + 1);
      setSummary(null);
      setPhase('playing');

      // Brief 350ms breath before first stimulus so screen transition feels intentional
      nextTimerRef.current = window.setTimeout(() => {
        runTrial(0, seq, effectiveSettings);
      }, 350);
    },
    [clearTimers, runTrial, update],
  );

  // Support ?autostart=1 for automated testing
  useEffect(() => {
    if (!loaded || autostartDoneRef.current) return;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        autostartDoneRef.current = true;
        startRound();
      }
    }
  }, [loaded, startRound]);

  const handlePressPos = useCallback(() => {
    if (phase !== 'playing') return;
    const idx = trialIndexRef.current;
    const curSettings = settingsRef.current;
    if (curSettings.mode === 'audio' || idx < curSettings.nLevel) return;
    const trial = sequenceRef.current[idx];
    const resp = responsesRef.current[idx];
    if (!trial || !resp || resp.posPressed) return;

    resp.posPressed = true;
    setResponseTick((t) => t + 1);
    if (trial.isPosMatch) {
      setPosFeedback('hit');
      playFeedbackTone('hit', curSettings.soundEnabled);
    } else {
      setPosFeedback('false');
      playFeedbackTone('miss', curSettings.soundEnabled);
    }
  }, [phase]);

  const handlePressAudio = useCallback(() => {
    if (phase !== 'playing') return;
    const idx = trialIndexRef.current;
    const curSettings = settingsRef.current;
    if (curSettings.mode === 'position' || idx < curSettings.nLevel) return;
    const trial = sequenceRef.current[idx];
    const resp = responsesRef.current[idx];
    if (!trial || !resp || resp.audioPressed) return;

    resp.audioPressed = true;
    setResponseTick((t) => t + 1);
    if (trial.isAudioMatch) {
      setAudioFeedback('hit');
      playFeedbackTone('hit', curSettings.soundEnabled);
    } else {
      setAudioFeedback('false');
      playFeedbackTone('miss', curSettings.soundEnabled);
    }
  }, [phase]);

  const handlePause = useCallback(() => {
    if (phase !== 'playing') return;
    clearTimers();
    stopDualNBackAudio();
    setPhase('paused');
  }, [phase, clearTimers]);

  const handleResume = useCallback(() => {
    if (phase !== 'paused') return;
    setPhase('playing');
    const idx = trialIndexRef.current;
    const seq = sequenceRef.current;
    if (seq[idx]) {
      responsesRef.current[idx] = { posPressed: false, audioPressed: false };
      runTrial(idx, seq, settingsRef.current);
    }
  }, [phase, runTrial]);

  const handleExitToSetup = useCallback(() => {
    clearTimers();
    stopDualNBackAudio();
    setPhase('title');
  }, [clearTimers]);

  const handleToggleSound = useCallback(() => {
    const next = !settingsRef.current.soundEnabled;
    if (!next) stopDualNBackAudio();
    update({ soundEnabled: next });
  }, [update]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const inControl =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');
      if (inControl) return;

      if (phase === 'title') {
        if ((e.key === 'Enter' || e.key === ' ') && target?.tagName !== 'BUTTON') {
          e.preventDefault();
          startRound();
        }
        return;
      }

      if (phase === 'playing') {
        const key = e.key.toLowerCase();
        if (key === 'a') {
          e.preventDefault();
          handlePressPos();
        } else if (key === 'l') {
          e.preventDefault();
          handlePressAudio();
        } else if (e.key === 'Escape' || key === 'p') {
          e.preventDefault();
          handlePause();
        }
        return;
      }

      if (phase === 'paused' && (e.key === 'Escape' || e.key.toLowerCase() === 'p')) {
        e.preventDefault();
        handleResume();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, startRound, handlePressPos, handlePressAudio, handlePause, handleResume]);

  if (phase === 'title') {
    return (
      <DualNBackStart
        settings={settings}
        onUpdate={update}
        onStart={() => startRound()}
      />
    );
  }

  if (phase === 'result' && summary) {
    return (
      <DualNBackResult
        summary={summary}
        settings={settings}
        onPlayAgain={(nextN) => startRound(nextN)}
        onBackToSetup={handleExitToSetup}
      />
    );
  }

  // void responseTick ensures liveAccuracy recomputes immediately after every tap
  void responseTick;
  const liveStats = computeLiveSummary(
    sequence,
    responsesRef.current,
    trialIndex,
    settings.nLevel,
    settings.mode,
  );

  return (
    <DualNBackPlay
      settings={settings}
      trial={sequence[trialIndex] ?? null}
      trialIndex={trialIndex}
      totalTrials={sequence.length || settings.trials}
      liveAccuracy={liveStats.accuracy}
      stimulusVisible={stimulusVisible}
      posFeedback={posFeedback}
      audioFeedback={audioFeedback}
      paused={phase === 'paused'}
      onPressPos={handlePressPos}
      onPressAudio={handlePressAudio}
      onToggleSound={handleToggleSound}
      onUpdateGridSize={(gridSize) => update({ gridSize })}
      onPause={handlePause}
      onResume={handleResume}
      onRestart={() => startRound()}
      onExitToSetup={handleExitToSetup}
    />
  );
}
