import { AnimatePresence, motion } from 'framer-motion';
import type { BreathPhase } from '../techniques';
import type { SessionStatus } from '../useBreathingSession';
import { cn } from '../../../utils/cn';

export interface PhaseCueProps {
  phase: BreathPhase | null;
  status: SessionStatus;
  cycles: number;
  color: string;
  steps?: string[];
  stepIndex?: number;
}

/** Live instruction block: big label, guidance, step trail, cycle counter. */
export function PhaseCue({ phase, status, cycles, color, steps, stepIndex }: PhaseCueProps) {
  const running = status === 'running' || status === 'paused';
  const key = phase ? `${phase.kind}-${phase.label}` : 'idle';

  return (
    <div className="flex w-full flex-col items-center gap-2.5">
      {running && (
        <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-ink3">
          Cycle {cycles + 1}
        </span>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={key}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 6 }}
          transition={{ duration: 0.2 }}
          className="flex flex-col items-center gap-1.5 text-center"
        >
          {phase ? (
            <>
              <p className="text-[28px] font-semibold leading-none tracking-tight text-ink">
                {phase.label}
              </p>
              <p className="max-w-[280px] text-[13px] font-medium leading-relaxed text-ink2">
                {phase.instruction}
              </p>
            </>
          ) : (
            <p className="text-[28px] font-semibold leading-none tracking-tight text-ink">Ready</p>
          )}
        </motion.div>
      </AnimatePresence>

      {steps && steps.length > 0 && (
        <div className="no-scrollbar mt-1 flex max-w-full gap-1.5 overflow-x-auto px-4 pb-0.5">
          {steps.map((step, i) => {
            const active = i === stepIndex && running;
            return (
              <span
                key={`${step}-${i}`}
                className={cn(
                  'flex h-7 shrink-0 items-center rounded-full px-3 text-[10.5px] font-bold transition-colors',
                  active ? 'text-white' : 'bg-surface3 text-ink3',
                )}
                style={active ? { background: color } : undefined}
              >
                {step}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
