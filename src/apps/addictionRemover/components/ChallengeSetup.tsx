import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import type { ChallengeDifficulty } from '../../../types';
import { CustomButton } from '../../../components/CustomButton';
import { TextField } from '../../../components/ui/controls';
import { CHALLENGE_OPTIONS } from '../addictionModel';

export function ChallengeSetup({
  onStart,
}: {
  onStart: (difficulty: ChallengeDifficulty, name: string) => void;
}) {
  const [difficulty, setDifficulty] = useState<ChallengeDifficulty | null>(null);
  const [name, setName] = useState('');
  const selected = CHALLENGE_OPTIONS.find((option) => option.id === difficulty);
  const canStart = Boolean(selected && name.trim());

  return (
    <div className="space-y-3.5 px-4 pb-2">
      <section className="card space-y-2.5 p-4">
        <p className="text-[13px] font-bold text-ink">Duration</p>
        <div className="space-y-2">
          {CHALLENGE_OPTIONS.map((option) => {
            const active = difficulty === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => setDifficulty(option.id)}
                className={`tap flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                  active ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-hairline bg-surface3/50 hover:bg-surface3'
                }`}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface3 text-[20px]" aria-hidden="true">
                  {option.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="text-[14px] font-bold text-ink">{option.title}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="text-[15px] font-bold tabular-nums text-ink">
                    {option.durationDays.toLocaleString('en-US')} <span className="text-[11px] font-semibold text-ink3">days</span>
                  </span>
                  {active && <Check className="size-4 text-emerald-500" />}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {selected && (
        <section className="card space-y-3 p-4">
          <TextField
            label="Habit or addiction"
            placeholder="e.g. smoking, scrolling"
            value={name}
            onChange={setName}
          />
          <CustomButton
            fullWidth
            size="lg"
            disabled={!canStart}
            trailingIcon={<ArrowRight className="size-4" />}
            onClick={() => selected && name.trim() && onStart(selected.id, name.trim())}
          >
            Start challenge
          </CustomButton>
        </section>
      )}
    </div>
  );
}
