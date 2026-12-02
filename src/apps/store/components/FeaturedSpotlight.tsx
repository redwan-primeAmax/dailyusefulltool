import { motion } from 'framer-motion';
import { Star } from 'lucide-react';
import { AppIcon } from '../../../components/ui/AppIcon';
import type { AppManifest } from '../../../types';
import { cn } from '../../../utils/cn';
import { formatRatingLabel } from '../storeModel';

export interface FeaturedSpotlightProps {
  app: AppManifest;
  installed: boolean;
  progress?: number;
  onOpenDetails: () => void;
  onInstall: () => void;
  onLaunch: () => void;
}

/**
 * Editorial hero spotlight card — single primary focal anchor on the For You feed.
 * Uses semantic OS surfaces with a subtle accent wash strictly confined to the top band.
 */
export function FeaturedSpotlight({
  app,
  installed,
  progress,
  onOpenDetails,
  onInstall,
  onLaunch,
}: FeaturedSpotlightProps) {
  const downloading = progress !== undefined;
  const ratingText = formatRatingLabel(app);
  const isNew = ratingText === 'New';

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      aria-label={`Featured app: ${app.name}`}
      className="overflow-hidden rounded-[24px] border border-hairline bg-surface2 shadow-sm"
    >
      {/* Top editorial showcase strip */}
      <button
        type="button"
        onClick={onOpenDetails}
        aria-label={`View ${app.name} details`}
        className="group relative block w-full overflow-hidden px-5 pb-4 pt-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
        style={{
          background: `linear-gradient(145deg, ${app.accent}24 0%, ${app.accent}0a 55%, transparent 100%)`,
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-medium text-ink2">
              {isNew ? 'Featured release' : 'Editor’s pick'}
              <span aria-hidden="true"> · </span>
              {app.category}
            </p>
            <h2 className="mt-1.5 text-[21px] font-bold leading-[1.2] tracking-tight text-ink [text-wrap:balance]">
              {app.name}
            </h2>
            <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-ink2">
              {app.description}
            </p>
          </div>
          <div className="shrink-0 pt-0.5 transition-transform duration-200 group-hover:scale-[1.03]">
            <AppIcon icon={app.icon} gradient={app.gradient} size="lg" />
          </div>
        </div>
      </button>

      {/* Bottom action & clean single-line metadata bar */}
      <div className="flex items-center justify-between gap-3 border-t border-hairline px-5 py-3.5">
        <div className="min-w-0 flex items-center gap-1.5 text-[12px] font-medium text-ink2 tabular-nums">
          {isNew ? (
            <span className="shrink-0 font-semibold text-accent">New</span>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-ink">
              {ratingText}
              <Star className="size-3 fill-amber-400 text-amber-400" aria-hidden="true" />
            </span>
          )}
          <span aria-hidden="true" className="shrink-0 text-ink3">·</span>
          <span className="shrink-0 whitespace-nowrap">{app.sizeMb} MB</span>
          <span aria-hidden="true" className="shrink-0 text-ink3">·</span>
          <span className="truncate text-ink3">{app.developer}</span>
        </div>

        <button
          type="button"
          disabled={downloading}
          onClick={() => (installed ? onLaunch() : onInstall())}
          aria-label={
            downloading
              ? `Installing ${app.name} ${Math.round(progress)}%`
              : installed
                ? `Open ${app.name}`
                : `Install ${app.name}`
          }
          className={cn(
            'tap inline-flex min-h-[38px] min-w-[86px] items-center justify-center rounded-xl px-4 text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
            installed
              ? 'bg-accentsoft text-accent hover:bg-accent/20'
              : 'bg-accent text-white shadow-sm hover:brightness-110',
            downloading && 'cursor-wait opacity-75',
          )}
        >
          {downloading ? `${Math.round(progress)}%` : installed ? 'Open' : 'Install'}
        </button>
      </div>
    </motion.section>
  );
}
