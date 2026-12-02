import { ArrowRight, BookOpen, Plus } from 'lucide-react';
import type { ExamSubject } from '../../../types';
import { CustomButton } from '../../../components/CustomButton';
import { getProgressSummary, getSubjectRemainingPercent } from '../examModel';
import { LiquidProgressBar } from '../components/LiquidProgressBar';

interface Props {
  subjects: ExamSubject[];
  onStartStudy: () => void;
  onAddSubject: () => void;
}

export function ExamHomePage({ subjects, onStartStudy, onAddSubject }: Props) {
  const progress = getProgressSummary(subjects);
  const totalSubjects = subjects.length;
  const hasPlan = progress.totalCategories > 0;

  return (
    <main className="space-y-4 px-4 pb-6">
      {/* Progress overview */}
      <section className="card space-y-3.5 p-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[11.5px] font-semibold text-ink3">Overall completion</p>
            <p className="mt-0.5 text-[28px] font-bold leading-none tabular-nums text-ink">
              {Math.round(progress.completionPercent)}%
            </p>
          </div>
          <div className="text-right tabular-nums">
            <p className="text-[11.5px] font-semibold text-ink3">Remaining</p>
            <p className="mt-0.5 text-[18px] font-bold leading-none text-accent">
              {hasPlan ? `${progress.remainingPercent?.toFixed(1)}%` : '—'}
            </p>
          </div>
        </div>
        <LiquidProgressBar value={progress.completionPercent} />
        <div className="flex items-center justify-between text-[11.5px] text-ink3 tabular-nums">
          <span>
            {progress.completedCategories} / {progress.totalCategories} sections
          </span>
          <span>
            {totalSubjects} {totalSubjects === 1 ? 'subject' : 'subjects'}
          </span>
        </div>
      </section>

      {/* Subjects */}
      <section aria-labelledby="subject-progress-title" className="space-y-2.5">
        <div className="flex items-center justify-between gap-3 px-0.5">
          <h2 id="subject-progress-title" className="text-[14.5px] font-bold text-ink">
            Subjects
          </h2>
          <button
            type="button"
            onClick={onAddSubject}
            className="tap inline-flex items-center gap-1 rounded-xl bg-accentsoft px-3 py-1.5 text-[12px] font-semibold text-accent"
          >
            <Plus className="size-3.5" /> Add
          </button>
        </div>

        {subjects.length === 0 ? (
          <button
            type="button"
            onClick={onAddSubject}
            className="card flex min-h-32 w-full flex-col items-center justify-center gap-2 border-dashed p-5 text-center transition-colors hover:border-accent/50"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-accentsoft text-accent">
              <BookOpen className="size-5" />
            </span>
            <span className="text-[14px] font-semibold text-ink">Add first subject</span>
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {subjects.map((subject) => {
              const remaining = getSubjectRemainingPercent(subject);
              const completed = subject.categories.filter((category) => category.completed).length;
              return (
                <article key={subject.id} className="card space-y-3 p-3.5">
                  <div className="min-w-0">
                    <div className="mb-2 h-1 w-7 rounded-full" style={{ backgroundColor: subject.color }} />
                    <h3 className="truncate text-[13.5px] font-bold text-ink">{subject.name}</h3>
                  </div>
                  <div className="flex items-end justify-between gap-1 tabular-nums">
                    <div>
                      <p className="text-[10px] font-semibold text-ink3">Left</p>
                      <p className="text-[18px] font-bold leading-tight text-ink">
                        {remaining === null ? '—' : `${remaining.toFixed(0)}%`}
                      </p>
                    </div>
                    <p className="text-[11px] text-ink3">
                      {completed}/{subject.categories.length}
                    </p>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface3">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${remaining === null ? 0 : 100 - remaining}%`,
                        backgroundColor: subject.color,
                      }}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <CustomButton
        fullWidth
        size="lg"
        onClick={onStartStudy}
        disabled={subjects.length === 0}
        leadingIcon={<BookOpen className="size-4" />}
        trailingIcon={<ArrowRight className="size-4" />}
      >
        Start Study
      </CustomButton>
    </main>
  );
}
