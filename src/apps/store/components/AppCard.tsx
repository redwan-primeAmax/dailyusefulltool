import { Star, Trash2 } from 'lucide-react';
import { AppIcon } from '../../../components/ui/AppIcon';
import { ProgressBar } from '../../../components/ui/DataViz';
import type { AppManifest } from '../../../types';
import { cn } from '../../../utils/cn';
import { formatRatingLabel } from '../storeModel';

export interface AppCardProps {
  app: AppManifest;
  index?: number;
  installed: boolean;
  progress?: number;
  onOpen: () => void;
  onInstall: () => void;
  onLaunch: () => void;
  onUninstall: () => void;
  /** Optional rank number (1, 2, 3...) for curated chart lists. */
  rank?: number;
  /** Show inline uninstall button beside Open (e.g. in search or games list). */
  showUninstall?: boolean;
}

/**
 * Clean native-feeling app list row:
 * left tap area opens details, right controls install/launch/remove without nested buttons.
 */
export function AppCard({
  app,
  installed,
  progress,
  onOpen,
  onInstall,
  onLaunch,
  onUninstall,
  rank,
  showUninstall = false,
}: AppCardProps) {
  const downloading = progress !== undefined;
  const rating = formatRatingLabel(app);
  const isNew = rating === 'New';

  return (
    <article className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface2/60">
      {rank !== undefined && (
        <span className="w-5 shrink-0 text-center text-[13px] font-semibold text-ink3 tabular-nums">
          {rank}
        </span>
      )}

      <button
        type="button"
        onClick={onOpen}
        aria-label={`View ${app.name} details`}
        className="flex min-w-0 flex-1 items-center gap-3.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-xl"
      >
        <div className="shrink-0">
          <AppIcon icon={app.icon} gradient={app.gradient} size="md" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[14.5px] font-semibold leading-snug text-ink">
            {app.name}
          </p>
          <p className="mt-0.5 truncate text-[12px] text-ink2">
            {app.subcategory}
            <span aria-hidden="true"> · </span>
            {app.developer}
          </p>

          {downloading ? (
            <div className="mt-2 max-w-[160px] space-y-1">
              <ProgressBar value={progress} height={4} tone="good" />
              <p className="text-[11px] font-medium text-accent tabular-nums">
                Installing {Math.round(progress)}%
              </p>
            </div>
          ) : (
            <div className="mt-1 flex items-center gap-1.5 text-[11.5px] font-medium text-ink3 tabular-nums">
              {isNew ? (
                <span className="font-semibold text-accent">New</span>
              ) : (
                <span className="inline-flex items-center gap-0.5 text-ink2">
                  {rating}
                  <Star className="size-2.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                </span>
              )}
              <span aria-hidden="true">·</span>
              <span>{app.sizeMb} MB</span>
              {app.installs !== '—' && (
                <>
                  <span aria-hidden="true" className="hidden sm:inline">·</span>
                  <span className="hidden sm:inline">{app.installs}</span>
                </>
              )}
            </div>
          )}
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-1.5">
        {installed ? (
          <>
            <button
              type="button"
              onClick={onLaunch}
              aria-label={`Open ${app.name}`}
              className="tap inline-flex min-h-[36px] min-w-[72px] items-center justify-center rounded-xl bg-accentsoft px-3.5 text-[12.5px] font-semibold text-accent transition-colors hover:bg-accent/20 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Open
            </button>
            {showUninstall && !app.core && (
              <button
                type="button"
                onClick={onUninstall}
                aria-label={`Uninstall ${app.name}`}
                className="tap grid size-9 shrink-0 place-items-center rounded-xl text-ink3 transition-colors hover:bg-red-500/12 hover:text-red-400 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            )}
          </>
        ) : (
          <button
            type="button"
            disabled={downloading}
            onClick={onInstall}
            aria-label={downloading ? `Installing ${app.name} ${Math.round(progress)}%` : `Install ${app.name}`}
            className={cn(
              'tap inline-flex min-h-[36px] min-w-[76px] items-center justify-center rounded-xl px-3.5 text-[12.5px] font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
              'bg-accent text-white hover:brightness-110',
              downloading && 'cursor-wait opacity-70',
            )}
          >
            {downloading ? `${Math.round(progress)}%` : 'Install'}
          </button>
        )}
      </div>
    </article>
  );
}
