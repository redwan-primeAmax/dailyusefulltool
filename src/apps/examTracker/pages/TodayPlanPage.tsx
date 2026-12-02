import { useMemo } from 'react';
import { Check, CheckCircle2, Clock3 } from 'lucide-react';
import type { ExamSubject } from '../../../types';
import { CustomButton } from '../../../components/CustomButton';
import { buildTodayPlan } from '../examModel';

interface Props {
  subjects: ExamSubject[];
  onComplete: (subjectId: string, categoryId: string) => void;
  onAddSubject: () => void;
}

export function TodayPlanPage({ subjects, onComplete, onAddSubject }: Props) {
  const plan = useMemo(() => buildTodayPlan(subjects), [subjects]);
  const totalMinutes = plan.reduce((total, item) => total + item.category.recommendedMinutes, 0);

  return (
    <main className="space-y-3.5 px-4 pb-6">
      <div className="card flex items-center justify-between px-4 py-3 text-[12.5px] tabular-nums">
        <span className="font-semibold text-ink">
          {plan.length} {plan.length === 1 ? 'subject' : 'subjects'}
        </span>
        <span className="inline-flex items-center gap-1.5 text-ink3">
          <Clock3 className="size-3.5" /> {totalMinutes} min
        </span>
      </div>

      {plan.length === 0 ? (
        <section className="card flex min-h-48 flex-col items-center justify-center gap-3 p-6 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-500">
            <CheckCircle2 className="size-6" />
          </span>
          <h2 className="text-[15px] font-bold text-ink">
            {subjects.length ? 'All sections complete' : 'No subjects yet'}
          </h2>
          <CustomButton size="sm" onClick={onAddSubject}>
            Add subject
          </CustomButton>
        </section>
      ) : (
        <section className="space-y-3" aria-label="Today's scheduled subjects">
          {plan.map(({ subject, category }, index) => (
            <article key={`${subject.id}-${category.id}`} className="card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="grid size-8 shrink-0 place-items-center rounded-xl text-[13px] font-bold text-slate-950"
                    style={{ backgroundColor: subject.color }}
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-[14px] font-bold text-ink">{subject.name}</h3>
                    <p className="truncate text-[12px] text-ink3">{category.name}</p>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-surface3 px-2 py-1 text-[11px] font-semibold text-ink2 tabular-nums">
                  <Clock3 className="size-3" /> {category.recommendedMinutes}m
                </span>
              </div>
              <div className="space-y-3 p-4">
                <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink2">{category.instructions}</p>
                {category.topics.length > 0 && (
                  <ul className="flex flex-wrap gap-1.5">
                    {category.topics.map((topic, topicIndex) => (
                      <li
                        key={`${topic}-${topicIndex}`}
                        className="rounded-lg border border-hairline bg-surface3/60 px-2.5 py-1 text-[11.5px] text-ink2"
                      >
                        {topic}
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  onClick={() => onComplete(subject.id, category.id)}
                  className="tap inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-accentsoft px-4 text-[13px] font-semibold text-accent"
                >
                  <Check className="size-4" /> Mark complete
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
