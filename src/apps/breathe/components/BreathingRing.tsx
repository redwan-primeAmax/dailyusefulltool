import { motion } from 'framer-motion';
import type { PhaseKind } from '../techniques';

export interface BreathingRingProps {
  color: string;
  kind: PhaseKind;
  secondsLeft: number;
  progress: number;
  targetScale: number;
  duration: number;
  totalSeconds: number;
  active: boolean;
}

/**
 * Central respiration visual — a soft disc that expands on inhale,
 * shrinks on exhale, and holds steady during holds.
 */
export function BreathingRing({
  color, kind, secondsLeft, progress, targetScale, duration, totalSeconds, active,
}: BreathingRingProps) {
  const radius = 96;
  const circumference = 2 * Math.PI * radius;
  const restScale = kind === 'inhale' ? 0.78 : kind === 'exhale' ? 1.18 : targetScale;
  const ease: 'easeIn' | 'easeOut' | 'linear' =
    kind === 'inhale' ? 'easeIn' : kind === 'exhale' ? 'easeOut' : 'linear';

  return (
    <div className="relative grid size-[224px] place-items-center">
      {active && [0, 1].map((ring) => (
        <motion.span
          key={ring}
          className="absolute rounded-full"
          style={{ width: 204, height: 204, border: `1px solid ${color}${['38', '1e'][ring]}` }}
          animate={{ scale: targetScale + ring * 0.06, opacity: kind === 'hold' ? 0.45 : 0.7 }}
          transition={{ duration: Math.max(1, duration), ease }}
        />
      ))}

      <motion.div
        className="relative grid size-[188px] place-items-center rounded-full"
        style={{
          background: `radial-gradient(circle at 50% 38%, ${color}28, ${color}0c 70%)`,
        }}
        animate={active ? { scale: targetScale } : { scale: restScale }}
        transition={{ duration: active ? Math.max(1, duration) : 0.6, ease }}
        initial={false}
      >
        <svg className="absolute inset-0 -rotate-90" width="188" height="188" viewBox="0 0 200 200">
          <circle cx="100" cy="100" r={radius} fill="none" strokeWidth="4.5" className="stroke-surface3" />
          <motion.circle
            cx="100" cy="100" r={radius} fill="none" strokeWidth="4.5" strokeLinecap="round"
            stroke={color}
            strokeDasharray={circumference}
            animate={{ strokeDashoffset: circumference * (1 - progress) }}
            transition={{ duration: 0.18, ease: 'linear' }}
          />
        </svg>

        <div className="relative z-10 flex flex-col items-center">
          <span className="text-[60px] font-light leading-none tabular-nums text-ink">
            {secondsLeft}
          </span>
          <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.24em]" style={{ color }}>
            {active ? 'sec' : 'ready'}
          </span>
          {active && totalSeconds > 0 && (
            <span className="mt-1.5 text-[11px] font-semibold tabular-nums text-ink3">
              {Math.floor(totalSeconds / 60)}:{String(totalSeconds % 60).padStart(2, '0')}
            </span>
          )}
        </div>
      </motion.div>
    </div>
  );
}
