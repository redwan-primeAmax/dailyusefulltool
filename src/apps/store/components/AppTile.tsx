import { Check, Star } from 'lucide-react';
import { AppIcon } from '../../../components/ui/AppIcon';
import type { AppManifest } from '../../../types';
import { formatRatingLabel } from '../storeModel';

export interface AppTileProps {
  app: AppManifest;
  installed: boolean;
  progress?: number;
  onOpenDetails: () => void;
}

/**
 * Clean, airy horizontal-shelf tile inspired by native mobile App Stores.
 * Avoids cramped card-in-card clutter and lets the icon + title breathe.
 */
export function AppTile({ app, installed, progress, onOpenDetails }: AppTileProps) {
  const rating = formatRatingLabel(app);
  const isNew = rating === 'New';
  const downloading = progress !== undefined;

  return (
    <button
      type="button"
      onClick={onOpenDetails}
      aria-label={`View ${app.name} details`}
      className="tap group flex w-[112px] shrink-0 snap-start flex-col items-start rounded-2xl p-1.5 text-left transition-colors hover:bg-surface2 focus-visible:outline-2 focus-visible:outline-accent"
    >
      <div className="relative mb-2.5 transition-transform duration-150 group-hover:scale-[1.03]">
        <AppIcon icon={app.icon} gradient={app.gradient} size="lg" />
        {installed && !downloading && (
          <span
            aria-label="Installed"
            className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full border-2 border-surface bg-emerald-500 text-white"
          >
            <Check className="size-3" strokeWidth={3} aria-hidden="true" />
          </span>
        )}
      </div>

      <p className="line-clamp-2 w-full text-[13px] font-semibold leading-snug text-ink">
        {app.name}
      </p>

      <div className="mt-1 flex items-center gap-1 text-[11.5px] font-medium text-ink3 tabular-nums">
        {downloading ? (
          <span className="font-semibold text-accent">{Math.round(progress)}%</span>
        ) : isNew ? (
          <>
            <span className="font-semibold text-accent">New</span>
            <span aria-hidden="true">·</span>
            <span>{app.sizeMb} MB</span>
          </>
        ) : (
          <>
            <span>{rating}</span>
            <Star className="size-2.5 fill-amber-400 text-amber-400" aria-hidden="true" />
            <span aria-hidden="true">·</span>
            <span>{app.sizeMb} MB</span>
          </>
        )}
      </div>
    </button>
  );
}
