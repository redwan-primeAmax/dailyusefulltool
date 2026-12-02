import {
  CalendarDays,
  Clock3,
  Hourglass,
  Sparkles,
  Timer,
  Trophy,
} from 'lucide-react';
import { CustomButton } from '../../../components/CustomButton';
import type { AddictionChallenge, ChallengeTimeUnit } from '../../../types';
import {
  COUNTDOWN_OPTIONS,
  getChallengeDay,
  getCountdownValue,
  getDailyMessage,
  getChallengeOption,
  getNormalCountdown,
  getRemainingMs,
} from '../addictionModel';

const TIME_ICONS = {
  seconds: Timer,
  minutes: Clock3,
  normal: CalendarDays,
  hours: Hourglass,
} satisfies Record<ChallengeTimeUnit, typeof Timer>;

const NORMAL_UNITS = [
  { key: 'days', label: 'Days' },
  { key: 'hours', label: 'Hours' },
  { key: 'minutes', label: 'Min' },
  { key: 'seconds', label: 'Sec' },
] as const;

const SINGLE_UNIT_LABELS: Record<Exclude<ChallengeTimeUnit, 'normal'>, string> = {
  seconds: 'seconds left',
  minutes: 'minutes left',
  hours: 'hours left',
};

export function ChallengeDashboard({
  challenge,
  displayUnit,
  now,
  onDisplayUnitChange,
  onNewChallenge,
}: {
  challenge: AddictionChallenge;
  displayUnit: ChallengeTimeUnit;
  now: number;
  onDisplayUnitChange: (unit: ChallengeTimeUnit) => void;
  onNewChallenge: () => void;
}) {
  const remainingMs = getRemainingMs(challenge, now);
  const complete = remainingMs === 0;
  const day = getChallengeDay(challenge, now);
  const progress = Math.min(100, Math.max(0, ((now - challenge.startTs) / (challenge.durationDays * 86_400_000)) * 100));
  const challengeOption = getChallengeOption(challenge.difficulty);
  const normalCountdown = getNormalCountdown(challenge, now);

  return (
    <div className="space-y-3.5 px-4 pb-2">
      <section className="card p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="break-words text-[20px] font-bold leading-tight tracking-tight text-ink">
            {challenge.name}
          </h2>
          {complete && <Trophy className="size-5 shrink-0 text-emerald-500" />}
        </div>
        <p className="mt-1 text-[12px] text-ink3">
          {complete
            ? 'Complete'
            : `${challengeOption.title} · ${challenge.durationDays.toLocaleString('en-US')} days`}
        </p>
      </section>

      <section className="card overflow-hidden p-4">
        <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Countdown display format">
          {COUNTDOWN_OPTIONS.map((option) => {
            const Icon = TIME_ICONS[option.id];
            const active = displayUnit === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => onDisplayUnitChange(option.id)}
                className={`tap flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl border px-1 py-1.5 transition-colors ${
                  active
                    ? 'border-accent/40 bg-accentsoft text-accent'
                    : 'border-hairline bg-surface3/50 text-ink3 hover:text-ink'
                }`}
              >
                <Icon className="size-4" aria-hidden="true" />
                <span className="text-[9.5px] font-bold leading-none">{option.label}</span>
              </button>
            );
          })}
        </div>

        {displayUnit === 'normal' ? (
          <div className="mt-3.5 grid grid-cols-4 gap-1.5 text-center">
            {NORMAL_UNITS.map((unit) => (
              <div key={unit.key} className="min-w-0 rounded-xl bg-surface3/60 px-1 py-3">
                <p className="text-[20px] font-bold leading-none tabular-nums text-ink sm:text-[24px]">
                  {normalCountdown[unit.key].toLocaleString('en-US')}
                </p>
                <p className="mt-1.5 text-[9.5px] font-semibold text-ink3">{unit.label}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-3.5 rounded-2xl bg-surface3/60 px-3 py-5 text-center">
            <p className="break-all text-[36px] font-bold leading-none tabular-nums tracking-tight text-ink sm:text-[44px]">
              {getCountdownValue(challenge, displayUnit, now).toLocaleString('en-US')}
            </p>
            <p className="mt-2 text-[11px] font-semibold text-ink3">
              {SINGLE_UNIT_LABELS[displayUnit]}
            </p>
          </div>
        )}

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-ink2">Day {day.toLocaleString('en-US')} / {challenge.durationDays.toLocaleString('en-US')}</span>
            <span className="font-semibold text-ink3 tabular-nums">{complete ? '100%' : `${Math.floor(progress).toLocaleString('en-US')}%`}</span>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-surface3"
            role="progressbar"
            aria-label="Challenge progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={complete ? 100 : Math.floor(progress)}
          >
            <div
              className="h-full rounded-full bg-emerald-500 transition-[width] duration-500"
              style={{ width: `${complete ? 100 : progress}%` }}
            />
          </div>
        </div>
      </section>

      <section className="card flex items-start gap-3 p-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accentsoft text-accent">
          <Sparkles className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-ink3">Day {day.toLocaleString('en-US')}</p>
          <p className="mt-1 text-[13px] font-semibold leading-relaxed text-ink">
            {getDailyMessage(day, challenge.durationDays)}
          </p>
        </div>
      </section>

      <CustomButton fullWidth variant="outline" onClick={onNewChallenge}>
        New challenge
      </CustomButton>
    </div>
  );
}
