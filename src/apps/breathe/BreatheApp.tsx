import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, Clock, Flame, Pause, Play, RotateCcw, Square, Wind, X } from 'lucide-react';
import { ScreenShell } from '../../components/ui/ScreenShell';
import { useOS } from '../../context/OSContext';
import { useSettings } from '../../hooks/useTracker';
import { useResponsive } from '../../hooks/useResponsive';
import { readAll, writeRecord } from '../../db/indexedDB';
import { uid } from '../../utils/format';
import { toDateKey, relativeTime } from '../../utils/date';
import { cn } from '../../utils/cn';
import {
  DEFAULT_BREATHE, DEFAULT_BREATHE_PATTERNS, SETTINGS_KEYS, STORE_BREATHE_SESSIONS,
  type BreatheSession, type BreatheSettings,
} from '../../db/trackerService';
import { TECHNIQUES, cycleSeconds, patternToTechnique, type Technique } from './techniques';
import { useBreathingSession } from './useBreathingSession';
import { BreathingRing } from './components/BreathingRing';
import { PhaseCue } from './components/PhaseCue';

type View = 'library' | 'session';

export function BreatheApp() {
  const { openScreen } = useOS();
  const { settings } = useSettings<BreatheSettings>(SETTINGS_KEYS.breathe, DEFAULT_BREATHE);

  const library = useMemo<Technique[]>(() => {
    const builtinNames = new Set(TECHNIQUES.map((t) => t.name.toLowerCase()));
    const custom = (settings.patterns.length > 0 ? settings.patterns : DEFAULT_BREATHE_PATTERNS)
      .map(patternToTechnique)
      .filter((t) => !builtinNames.has(t.name.toLowerCase()));
    return [...TECHNIQUES, ...custom];
  }, [settings.patterns]);

  const [selected, setSelected] = useState<Technique | null>(null);
  const [view, setView] = useState<View>('library');
  const [history, setHistory] = useState<BreatheSession[]>([]);

  useEffect(() => {
    readAll<BreatheSession>(STORE_BREATHE_SESSIONS)
      .then((rows) => setHistory(rows.sort((a, b) => b.ts - a.ts).slice(0, 30)));
  }, []);

  return (
    <AnimatePresence mode="wait">
      {view === 'session' && selected ? (
        <SessionView
          key={selected.id}
          technique={selected}
          onClose={() => { setView('library'); setSelected(null); }}
          onSaveSession={(entry) => setHistory((prev) => [entry, ...prev].slice(0, 30))}
        />
      ) : (
        <LibraryView
          key="library"
          library={library}
          history={history}
          onOpen={(t) => { setSelected(t); setView('session'); }}
          onSettings={() => openScreen('breathe', 'settings')}
        />
      )}
    </AnimatePresence>
  );
}

/* ══════════════════════════════════════════════════════════════════ */
/*  Library                                                           */
/* ══════════════════════════════════════════════════════════════════ */

function LibraryView({
  library, history, onOpen, onSettings,
}: {
  library: Technique[];
  history: BreatheSession[];
  onOpen: (t: Technique) => void;
  onSettings: () => void;
}) {
  const totalSessions = history.length;
  const totalMinutes = Math.round(history.reduce((s, h) => s + h.seconds, 0) / 60);

  return (
    <ScreenShell
      title="Breathe"
      icon={<Wind className="size-[18px]" />}
      onOpenSettings={onSettings}
      contentClassName="space-y-4"
    >
      {totalSessions > 0 && (
        <div className="grid grid-cols-2 gap-2.5">
          <StatChip icon={<Flame className="size-4 text-orange-500" />} value={`${totalSessions}`} label="Sessions" />
          <StatChip icon={<Clock className="size-4 text-sky-500" />} value={`${totalMinutes}m`} label="Total" />
        </div>
      )}

      {library[0] && <FeaturedCard technique={library[0]} onOpen={onOpen} />}

      <section className="space-y-2.5">
        <p className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-ink3">
          Techniques
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          {library.slice(1).map((tech, i) => (
            <TechniqueCard key={tech.id} technique={tech} index={i} onOpen={onOpen} />
          ))}
        </div>
      </section>

      {history.length > 0 && (
        <section className="space-y-2.5">
          <p className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-ink3">
            Recent
          </p>
          <div className="card overflow-hidden">
            <ul className="divide-y divide-hairline">
              {history.slice(0, 6).map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface3 text-[15px]">🫧</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-ink">{s.patternName}</p>
                    <p className="text-[11px] text-ink3">{relativeTime(s.ts)}</p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="text-[12.5px] font-bold text-ink">{s.cycles} cycles</p>
                    <p className="text-[10.5px] text-ink3">{Math.floor(s.seconds / 60)}m {s.seconds % 60}s</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </ScreenShell>
  );
}

function StatChip({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="card flex items-center gap-3 px-3.5 py-3">
      <span className="grid size-9 place-items-center rounded-xl bg-surface3">{icon}</span>
      <div>
        <p className="text-[17px] font-bold leading-none text-ink tabular-nums">{value}</p>
        <p className="mt-1 text-[10.5px] font-semibold uppercase tracking-wider text-ink3">{label}</p>
      </div>
    </div>
  );
}

function FeaturedCard({ technique, onOpen }: { technique: Technique; onOpen: (t: Technique) => void }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.985 }}
      onClick={() => onOpen(technique)}
      className="relative w-full overflow-hidden rounded-[24px] p-5 text-left text-white shadow-md"
      style={{ background: `linear-gradient(135deg, ${technique.color}, ${technique.color2})` }}
    >
      <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[22px] font-bold leading-tight text-white">{technique.name}</p>
            <p className="mt-1 text-[12.5px] font-semibold text-white/85">{technique.tagline}</p>
          </div>
          <span className="text-[38px] leading-none">{technique.emoji}</span>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[12.5px] font-bold text-slate-900">
            <Play className="size-3.5 fill-current" /> Start
          </span>
          <span className="text-[11.5px] font-semibold text-white/80 tabular-nums">
            {Math.round(cycleSeconds(technique))}s / cycle
          </span>
        </div>
      </div>
    </motion.button>
  );
}

function TechniqueCard({ technique, index, onOpen }: { technique: Technique; index: number; onOpen: (t: Technique) => void }) {
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.04, 0.24), duration: 0.2 }}
      whileTap={{ scale: 0.97 }}
      onClick={() => onOpen(technique)}
      className="card group flex h-[132px] flex-col justify-between p-3.5 text-left"
    >
      <div className="flex items-start justify-between">
        <span
          className="grid size-10 place-items-center rounded-xl text-[20px]"
          style={{ background: `${technique.color}22` }}
        >
          {technique.emoji}
        </span>
        <ChevronRight className="size-4 text-ink3 transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
      </div>
      <div>
        <p className="truncate text-[14px] font-bold leading-tight text-ink">{technique.name}</p>
        <p className="mt-0.5 text-[11px] font-semibold" style={{ color: technique.color }}>{technique.tagline}</p>
      </div>
    </motion.button>
  );
}

/* ══════════════════════════════════════════════════════════════════ */
/*  Session                                                           */
/* ══════════════════════════════════════════════════════════════════ */

function SessionView({
  technique, onClose, onSaveSession,
}: {
  technique: Technique;
  onClose: () => void;
  onSaveSession: (entry: BreatheSession) => void;
}) {
  const session = useBreathingSession(technique);
  const { notify } = useOS();
  const { frame } = useResponsive();
  const active = session.status !== 'idle';

  const persistFinish = (payload: { cycles: number; seconds: number }) => {
    if (payload.cycles < 1 && payload.seconds < 10) return;
    const entry: BreatheSession = {
      id: uid(), ts: Date.now(), dateKey: toDateKey(new Date()),
      patternId: technique.id, patternName: technique.name,
      cycles: payload.cycles, seconds: payload.seconds,
    };
    void writeRecord(STORE_BREATHE_SESSIONS, entry as unknown as { id: string });
    onSaveSession(entry);
    notify({ title: 'Session saved', description: `${technique.name} · ${payload.cycles} cycles`, tone: 'success' });
  };

  const steps = technique.guided ? technique.phases.map((p) => p.hint ?? p.label) : undefined;

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="relative flex h-full flex-col overflow-hidden bg-surface text-ink"
    >
      {/* Top bar */}
      <div className={cn('relative z-20 flex items-center justify-between border-b border-hairline px-4 pb-3', frame ? 'pt-11' : 'pt-3.5')}>
        <div className="min-w-0">
          <p className="truncate text-[16px] font-bold text-ink">{technique.name}</p>
          <p className="text-[11px] font-semibold text-ink3">{technique.tagline}</p>
        </div>
        <button
          type="button"
          onClick={() => { if (active) session.stop(persistFinish); onClose(); }}
          aria-label="Close session"
          className="tap grid size-9 place-items-center rounded-xl border border-hairline bg-surface2 text-ink2 hover:text-ink"
        >
          {active ? <Square className="size-4" /> : <X className="size-4.5" />}
        </button>
      </div>

      {/* Center stage */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center gap-8 px-6">
        <PhaseCue
          phase={session.phase}
          status={session.status}
          cycles={session.cycles}
          color={technique.color}
          steps={steps}
          stepIndex={session.phaseIndex}
        />

        <BreathingRing
          color={technique.color}
          kind={session.phase?.kind ?? 'inhale'}
          secondsLeft={session.secondsLeft}
          progress={session.phaseProgress}
          targetScale={session.phase?.targetScale ?? 1}
          duration={session.phase?.seconds ?? 4}
          totalSeconds={session.totalSeconds}
          active={active}
        />

        {/* Phase timeline */}
        <div className="flex w-full max-w-[300px] justify-center gap-1.5">
          {technique.phases.map((p, i) => {
            const isCurrent = session.phaseIndex === i && active;
            return (
              <div key={i} className="flex-1 text-center">
                <div
                  className={cn('mb-1 h-1 rounded-full transition-all', !isCurrent && 'bg-surface3')}
                  style={isCurrent ? { background: technique.color } : undefined}
                />
                <p
                  className={cn('text-[11px] font-bold tabular-nums', !isCurrent && 'text-ink3')}
                  style={isCurrent ? { color: technique.color } : undefined}
                >
                  {p.seconds}s
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Controls dock */}
      <div className="relative z-20 flex items-center justify-center gap-6 px-6 pb-8 pt-3">
        <motion.button
          type="button" whileTap={{ scale: 0.9 }} onClick={session.reset}
          aria-label="Reset"
          className="grid size-12 place-items-center rounded-full border border-hairline bg-surface2 text-ink2 hover:text-ink"
        >
          <RotateCcw className="size-5" />
        </motion.button>

        <motion.button
          type="button" whileTap={{ scale: 0.92 }}
          onClick={() => {
            if (session.status === 'running') session.togglePause();
            else session.startOrResume();
          }}
          aria-label={session.status === 'running' ? 'Pause' : 'Start'}
          className="relative grid size-20 place-items-center rounded-full text-white shadow-lg"
          style={{ background: `linear-gradient(135deg, ${technique.color}, ${technique.color2})` }}
        >
          {session.status === 'running' ? <Pause className="size-8" /> : <Play className="size-8 ml-1" />}
        </motion.button>

        <div className="grid size-12 place-items-center rounded-full border border-hairline bg-surface2 text-[15px] font-bold text-ink tabular-nums">
          {session.cycles}
        </div>
      </div>
    </motion.div>
  );
}
