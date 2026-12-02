import { AlertTriangle } from 'lucide-react';

export function HealthSafetyCard() {
  return (
    <aside className="flex items-start gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-500">
        <AlertTriangle className="size-4" />
      </span>
      <p className="text-[11.5px] leading-relaxed text-ink2">
        Consult a clinician before stopping medication or substances abruptly.
      </p>
    </aside>
  );
}
