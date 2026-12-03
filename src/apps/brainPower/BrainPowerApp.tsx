import { useCallback, useRef, useState } from 'react';
import { Play, X } from 'lucide-react';
import { ConfirmDialog } from '../../components/Modal';
import { SETTINGS_KEYS } from '../../db/trackerService';
import { useResponsive } from '../../hooks/useResponsive';
import { useSettings } from '../../hooks/useTracker';
import { toDateKey } from '../../utils/date';
import { cn } from '../../utils/cn';
import {
  BRAIN_DOMAINS,
  classifyArchetypeKey,
  computeBrainPowerIndex,
  computeProfileConfidence,
  computeUpdatedBrainStreak,
  DEFAULT_BRAIN_POWER_STATE,
  FULL_CHECKUP_ORDER,
  identifyExtremes,
  QUICK_CHECKUP_ORDER,
  type BrainDomain,
  type BrainLanguage,
  type BrainPowerState,
  type CheckupMode,
  type CheckupSummary,
  type DomainTestResult,
} from './brainPowerModel';
import { DOMAIN_COPY, tr } from './brainPowerI18n';
import { BrainHub, DOMAIN_ICONS } from './components/BrainHub';
import { TestReportView } from './components/TestReportView';
import { FullProfileView } from './components/FullProfileView';
import { VisualMatrixTest, WorkingMemoryTest } from './tests/MemoryAndMatrixTests';
import { ReactionSpeedTest, StroopFocusTest } from './tests/FocusAndSpeedTests';
import {
  LogicalReasoningTest,
  MentalFluencyTest,
  TaskSwitchingTest,
  VisualTrailSearchTest,
} from './tests/ReasoningAndExecTests';

type ViewMode = 'hub' | 'briefing' | 'active' | 'testReport' | 'fullProfile';

export function BrainPowerApp() {
  const { frame } = useResponsive();
  const { settings: state, update, loaded } = useSettings<BrainPowerState>(
    SETTINGS_KEYS.brainpower,
    DEFAULT_BRAIN_POWER_STATE,
  );

  const [view, setView] = useState<ViewMode>('hub');
  const [activeDomain, setActiveDomain] = useState<BrainDomain>('workingMemory');
  const [attemptNonce, setAttemptNonce] = useState(0);
  const [checkupQueue, setCheckupQueue] = useState<BrainDomain[] | null>(null);
  const [checkupIdx, setCheckupIdx] = useState(0);
  const [checkupMode, setCheckupMode] = useState<CheckupMode>('full8');
  const [lastResult, setLastResult] = useState<DomainTestResult | null>(null);
  const [prevScoreSnapshot, setPrevScoreSnapshot] = useState<number | undefined>(undefined);
  const [confirmExit, setConfirmExit] = useState(false);

  const checkupSessionIdsRef = useRef<string[]>([]);
  const lang = state.language;

  const startSingle = useCallback((domain: BrainDomain) => {
    setCheckupQueue(null);
    setCheckupIdx(0);
    checkupSessionIdsRef.current = [];
    setActiveDomain(domain);
    setAttemptNonce((n) => n + 1);
    setView('briefing');
  }, []);

  const startCheckup = useCallback((mode: CheckupMode) => {
    const queue = [...(mode === 'full8' ? FULL_CHECKUP_ORDER : QUICK_CHECKUP_ORDER)];
    setCheckupMode(mode);
    setCheckupQueue(queue);
    setCheckupIdx(0);
    checkupSessionIdsRef.current = [];
    setActiveDomain(queue[0]);
    setAttemptNonce((n) => n + 1);
    setView('briefing');
  }, []);

  const handleTestComplete = useCallback(
    (result: DomainTestResult) => {
      const priorRecord = state.domains[result.domain];
      setPrevScoreSnapshot(priorRecord?.latestScore);

      const updatedDomains: BrainPowerState['domains'] = {
        ...state.domains,
        [result.domain]: {
          domain: result.domain,
          latestScore: result.score,
          bestScore: priorRecord ? Math.max(priorRecord.bestScore, result.score) : result.score,
          attempts: (priorRecord?.attempts ?? 0) + 1,
          lastUpdated: result.timestamp,
          lastResult: result,
        },
      };

      const todayKey = toDateKey(new Date());
      const nextStreak = computeUpdatedBrainStreak(state.lastTestDate, state.streak, todayKey);
      const nextHistory = [...state.history, result].slice(-60);
      let nextCheckups = state.checkups;

      if (checkupQueue) {
        checkupSessionIdsRef.current = [...checkupSessionIdsRef.current, result.id];
        if (checkupIdx + 1 >= checkupQueue.length) {
          const domainScores: Partial<Record<BrainDomain, number>> = {};
          for (const key of Object.keys(updatedDomains) as BrainDomain[]) {
            const rec = updatedDomains[key];
            if (rec) domainScores[key] = rec.latestScore;
          }
          const { strongest, growth } = identifyExtremes(updatedDomains);
          const { confidencePct } = computeProfileConfidence(updatedDomains);
          const summary: CheckupSummary = {
            id: `checkup-${Date.now()}`,
            timestamp: Date.now(),
            mode: checkupMode,
            brainPowerIndex: computeBrainPowerIndex(updatedDomains),
            confidencePct,
            archetypeKey: classifyArchetypeKey(updatedDomains),
            domainScores,
            strongestDomain: strongest ?? result.domain,
            growthDomain: growth ?? result.domain,
            sessionIds: checkupSessionIdsRef.current,
          };
          nextCheckups = [...state.checkups, summary].slice(-20);
        }
      }

      update({
        domains: updatedDomains,
        history: nextHistory,
        checkups: nextCheckups,
        streak: nextStreak,
        lastTestDate: todayKey,
      });

      setLastResult(result);
      setView('testReport');
    },
    [checkupIdx, checkupMode, checkupQueue, state, update],
  );

  const handleNextCheckup = useCallback(() => {
    if (!checkupQueue) {
      setView('hub');
      return;
    }
    if (checkupIdx + 1 >= checkupQueue.length) {
      setCheckupQueue(null);
      setView('fullProfile');
      return;
    }
    const nextIdx = checkupIdx + 1;
    setCheckupIdx(nextIdx);
    setActiveDomain(checkupQueue[nextIdx]);
    setAttemptNonce((n) => n + 1);
    setView('briefing');
  }, [checkupIdx, checkupQueue]);

  if (!loaded) {
    return (
      <div className="flex h-full items-center justify-center bg-surface text-[13px] text-ink3">
        Loading…
      </div>
    );
  }

  if (view === 'hub') {
    return (
      <BrainHub
        state={state}
        onToggleLanguage={(language: BrainLanguage) => update({ language })}
        onStartCheckup={startCheckup}
        onStartSingle={startSingle}
        onOpenProfile={() => setView('fullProfile')}
      />
    );
  }

  if (view === 'fullProfile') {
    return <FullProfileView state={state} onBack={() => setView('hub')} />;
  }

  if (view === 'testReport' && lastResult) {
    return (
      <TestReportView
        result={lastResult}
        previousScore={prevScoreSnapshot}
        language={lang}
        checkupStep={checkupQueue ? { current: checkupIdx + 1, total: checkupQueue.length } : null}
        onNextCheckup={checkupQueue ? handleNextCheckup : undefined}
        onRetake={() => {
          setAttemptNonce((n) => n + 1);
          setView('active');
        }}
        onBackHub={() => setView('hub')}
      />
    );
  }

  const copy = DOMAIN_COPY[lang][activeDomain];
  const domainMeta = BRAIN_DOMAINS.find((d) => d.id === activeDomain)!;
  const DomainIcon = DOMAIN_ICONS[activeDomain];

  if (view === 'briefing') {
    return (
      <div className="flex h-full min-h-0 flex-col justify-between bg-surface text-ink">
        <header
          className={cn(
            'shrink-0 border-b border-hairline bg-surface/94 px-4 pb-3 backdrop-blur-xl',
            frame ? 'pt-11' : 'pt-4',
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-bold text-accent tabular-nums">
              {checkupQueue
                ? tr(lang, 'checkupProgress', { curr: checkupIdx + 1, total: checkupQueue.length })
                : copy.tagline}
            </span>
            <button
              type="button"
              onClick={() => {
                setCheckupQueue(null);
                setView('hub');
              }}
              className="tap rounded-xl bg-surface2 px-3 py-1.5 text-[12px] font-semibold text-ink2 hover:text-ink"
            >
              {tr(lang, 'cancel')}
            </button>
          </div>
        </header>

        <main className="my-auto px-6 text-center">
          <div
            className="mx-auto grid size-16 place-items-center rounded-2xl border border-hairline bg-surface2"
            style={{ color: domainMeta.color }}
          >
            <DomainIcon className="size-8" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-[24px] font-extrabold tracking-tight text-ink [text-wrap:balance]">
            {copy.name}
          </h1>
          <p className="mx-auto mt-3 max-w-[300px] text-[14.5px] leading-relaxed text-ink2">
            {copy.briefing}
          </p>
          <p className="mt-4 text-[12px] font-medium text-ink3 tabular-nums">
            {copy.tagline} · ~{domainMeta.durationSec}s
          </p>
        </main>

        <footer className="shrink-0 border-t border-hairline bg-surface/95 px-4 py-3 backdrop-blur-xl">
          <button
            type="button"
            data-testid="begin-test-btn"
            onClick={() => {
              setAttemptNonce((n) => n + 1);
              setView('active');
            }}
            className="tap flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-accent text-[15px] font-bold text-white shadow-md shadow-accent/20"
          >
            <Play className="size-4 fill-current" aria-hidden="true" />
            <span>{tr(lang, 'beginTest')}</span>
          </button>
        </footer>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface text-ink">
      {/* Active Test Top Bar */}
      <header
        className={cn(
          'shrink-0 border-b border-hairline bg-surface/94 px-4 pb-2.5 backdrop-blur-xl',
          frame ? 'pt-11' : 'pt-3',
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate text-[16px] font-bold text-ink">{copy.name}</h1>
            {checkupQueue && (
              <p className="text-[11px] font-semibold text-accent tabular-nums">
                {tr(lang, 'checkupProgress', { curr: checkupIdx + 1, total: checkupQueue.length })}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label={tr(lang, 'cancel')}
            onClick={() => setConfirmExit(true)}
            className="tap grid size-10 shrink-0 place-items-center rounded-xl bg-surface2 text-ink2 hover:text-ink"
          >
            <X className="size-4.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Active Test Stage */}
      <div key={`${activeDomain}-${attemptNonce}`} className="min-h-0 flex-1">
        {activeDomain === 'workingMemory' && (
          <WorkingMemoryTest language={lang} onComplete={handleTestComplete} />
        )}
        {activeDomain === 'focus' && (
          <StroopFocusTest language={lang} onComplete={handleTestComplete} />
        )}
        {activeDomain === 'visualMemory' && (
          <VisualMatrixTest language={lang} onComplete={handleTestComplete} />
        )}
        {activeDomain === 'reactionSpeed' && (
          <ReactionSpeedTest language={lang} onComplete={handleTestComplete} />
        )}
        {activeDomain === 'logicReasoning' && (
          <LogicalReasoningTest language={lang} onComplete={handleTestComplete} />
        )}
        {activeDomain === 'flexibility' && (
          <TaskSwitchingTest language={lang} onComplete={handleTestComplete} />
        )}
        {activeDomain === 'visualSearch' && (
          <VisualTrailSearchTest language={lang} onComplete={handleTestComplete} />
        )}
        {activeDomain === 'mentalFluency' && (
          <MentalFluencyTest language={lang} onComplete={handleTestComplete} />
        )}
      </div>

      <ConfirmDialog
        open={confirmExit}
        tone="danger"
        title={tr(lang, 'pauseExitTitle')}
        description={tr(lang, 'pauseExitDesc')}
        confirmLabel={tr(lang, 'leaveTest')}
        cancelLabel={tr(lang, 'stayHere')}
        onCancel={() => setConfirmExit(false)}
        onConfirm={() => {
          setConfirmExit(false);
          setCheckupQueue(null);
          setView('hub');
        }}
      />
    </div>
  );
}
