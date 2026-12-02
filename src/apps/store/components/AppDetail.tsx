import { motion } from 'framer-motion';
import { ArrowLeft, CloudDownload, Play, Share2, Star, Trash2 } from 'lucide-react';
import { AppIcon } from '../../../components/ui/AppIcon';
import { CustomButton } from '../../../components/CustomButton';
import { ProgressBar } from '../../../components/ui/DataViz';
import { useOS } from '../../../context/OSContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { cn } from '../../../utils/cn';
import { buildAppUrl, formatAppHash } from '../../../utils/appRouting';
import type { AppManifest } from '../../../types';
import { formatRatingLabel, ratingDistribution } from '../storeModel';

export interface AppDetailProps {
  app: AppManifest;
  installed: boolean;
  progress?: number;
  onInstall: () => void;
  onUninstall: () => void;
  onOpen: () => void;
  onClose: () => void;
  onManage: () => void;
}

export function AppDetail({
  app,
  installed,
  progress,
  onInstall,
  onUninstall,
  onOpen,
  onClose,
}: AppDetailProps) {
  const { notify } = useOS();
  const { frame } = useResponsive();
  const Icon = app.icon;
  const downloading = progress !== undefined;
  const ratingText = formatRatingLabel(app);
  const isNew = ratingText === 'New';
  const distribution = ratingDistribution(app.rating);

  const handleShare = async () => {
    const appUrl = buildAppUrl(app.id);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: app.name, text: app.description, url: appUrl });
        return;
      } catch {
        // User cancelled or share unavailable; fall through cleanly.
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(appUrl);
        notify({ title: 'App link copied', description: formatAppHash(app.id), tone: 'info' });
        return;
      } catch {
        // Clipboard unavailable; show URL hash cleanly.
      }
    }
    notify({ title: app.name, description: formatAppHash(app.id), tone: 'info' });
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 18 }}
      transition={{ duration: 0.18 }}
      className="flex h-full min-h-0 flex-col bg-surface text-ink"
    >
      {/* Compact sticky top bar */}
      <header
        className={cn(
          'sticky top-0 z-30 flex shrink-0 items-center justify-between gap-2 border-b border-hairline bg-surface/92 px-3 backdrop-blur-xl',
          frame ? 'pb-2 pt-10' : 'py-2',
        )}
      >
        <button
          type="button"
          aria-label="Back to Store"
          onClick={onClose}
          className="tap grid size-11 shrink-0 place-items-center rounded-full text-ink2 transition-colors hover:bg-surface2 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          <ArrowLeft className="size-5" />
        </button>

        <div className="min-w-0 flex-1 text-center">
          <h1 className="truncate text-[14.5px] font-semibold text-ink">{app.name}</h1>
        </div>

        <button
          type="button"
          aria-label={`Share ${app.name}`}
          onClick={() => void handleShare()}
          className="tap grid size-11 shrink-0 place-items-center rounded-full text-ink2 transition-colors hover:bg-surface2 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Share2 className="size-[18px]" />
        </button>
      </header>

      {/* Scrollable body */}
      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto pb-28">
        {/* Hero lockup */}
        <section className="px-5 pt-6">
          <div className="flex items-start gap-4">
            <AppIcon icon={Icon} gradient={app.gradient} size="xl" />
            <div className="min-w-0 flex-1 pt-1">
              <h2 className="text-[22px] font-bold leading-tight tracking-tight text-ink [text-wrap:balance]">
                {app.name}
              </h2>
              <p className="mt-1 text-[13.5px] font-semibold text-accent">{app.developer}</p>
              <p className="mt-1.5 text-[12px] text-ink3">
                {app.category}
                {app.subcategory !== app.category && (
                  <>
                    <span aria-hidden="true"> · </span>
                    {app.subcategory}
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Primary CTA area */}
          <div className="mt-6">
            {installed ? (
              <div className="flex gap-2.5">
                <CustomButton
                  fullWidth
                  size="lg"
                  variant="primary"
                  onClick={onOpen}
                  leadingIcon={<Play className="size-4" />}
                >
                  Open
                </CustomButton>
                {!app.core && (
                  <CustomButton
                    size="lg"
                    variant="outline"
                    onClick={onUninstall}
                    leadingIcon={<Trash2 className="size-4 text-red-400" />}
                    className="shrink-0 text-red-400 hover:bg-red-500/10"
                  >
                    Uninstall
                  </CustomButton>
                )}
              </div>
            ) : (
              <CustomButton
                fullWidth
                size="lg"
                variant="primary"
                onClick={onInstall}
                loading={downloading}
                leadingIcon={downloading ? undefined : <CloudDownload className="size-[18px]" />}
              >
                {downloading ? `Installing ${Math.round(progress ?? 0)}%` : 'Install'}
              </CustomButton>
            )}

            {downloading && (
              <div className="mt-3">
                <ProgressBar value={progress ?? 0} height={6} tone="good" />
              </div>
            )}
          </div>
        </section>

        {/* Clean 4-column specs bar */}
        <section
          aria-label="App specifications"
          className="mt-6 grid grid-cols-4 divide-x divide-hairline border-y border-hairline bg-surface2/50 py-3.5 text-center"
        >
          <SpecItem
            value={
              isNew ? (
                <span className="text-accent">New</span>
              ) : (
                <span className="inline-flex items-center gap-0.5">
                  {ratingText}
                  <Star className="size-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                </span>
              )
            }
            label={isNew ? 'Release' : `${app.reviews} reviews`}
          />
          <SpecItem value={`${app.sizeMb} MB`} label="Size" />
          <SpecItem value={app.installs === '—' ? 'New' : app.installs} label="Installs" />
          <SpecItem value={`v${app.version}`} label="Version" />
        </section>

        {/* Feature highlights deck */}
        {app.highlights.length > 0 && (
          <section className="mt-6" aria-labelledby="detail-preview-heading">
            <h3 id="detail-preview-heading" className="px-5 text-[15px] font-bold text-ink">
              Feature highlights
            </h3>
            <div className="no-scrollbar mt-3 flex snap-x gap-3 overflow-x-auto px-5 pb-1">
              {app.highlights.map((item, idx) => (
                <div
                  key={item}
                  className="flex w-[216px] shrink-0 snap-start flex-col justify-between rounded-[20px] border border-hairline bg-surface2 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] font-semibold text-ink3 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span
                      className="grid size-7 place-items-center rounded-lg bg-surface3"
                      style={{ color: app.accent }}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-5 text-[13.5px] font-semibold leading-snug text-ink">
                    {item}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* About this app */}
        <section className="mt-7 px-5" aria-labelledby="detail-about-heading">
          <h3 id="detail-about-heading" className="text-[15px] font-bold text-ink">
            About this app
          </h3>
          <p className="mt-2 text-[14px] leading-relaxed text-ink2">
            {app.description}
          </p>
          <dl className="mt-4 divide-y divide-hairline rounded-2xl border border-hairline bg-surface2/60 px-4">
            <InfoRow label="Developer" value={app.developer} />
            <InfoRow label="Category" value={`${app.category}${app.subcategory !== app.category ? ` · ${app.subcategory}` : ''}`} />
            <InfoRow label="Storage" value="Local IndexedDB (offline-ready)" />
          </dl>
        </section>

        {/* Ratings & reviews */}
        <section className="mt-7 border-t border-hairline px-5 pt-6" aria-labelledby="detail-ratings-heading">
          <h3 id="detail-ratings-heading" className="text-[15px] font-bold text-ink">
            Ratings & reviews
          </h3>
          {isNew ? (
            <p className="mt-2.5 rounded-2xl border border-hairline bg-surface2 px-4 py-3.5 text-[13px] leading-relaxed text-ink2">
              This app was recently added to Web OS. No user ratings or reviews yet.
            </p>
          ) : (
            <div className="mt-3.5 flex items-center gap-6">
              <div className="shrink-0 text-center">
                <p className="text-[40px] font-bold leading-none tracking-tight text-ink tabular-nums">
                  {ratingText}
                </p>
                <div className="mt-1.5 flex justify-center gap-0.5" aria-label={`${ratingText} out of 5 stars`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={
                        i < Math.round(app.rating)
                          ? 'size-3 fill-amber-400 text-amber-400'
                          : 'size-3 text-ink3/40'
                      }
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <p className="mt-1 text-[11px] font-medium text-ink3 tabular-nums">
                  {app.reviews} reviews
                </p>
              </div>

              <div className="flex-1 space-y-1.5">
                {distribution.map((pct, i) => (
                  <div key={5 - i} className="flex items-center gap-2.5">
                    <span className="w-2.5 text-right text-[11px] font-semibold text-ink3 tabular-nums">
                      {5 - i}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface3">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <p className="mt-8 px-5 text-center text-[11.5px] text-ink3">
          Web OS mini-app · Data stays stored locally on your device
        </p>
      </div>
    </motion.div>
  );
}

function SpecItem({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center px-2">
      <span className="text-[14px] font-bold text-ink tabular-nums">{value}</span>
      <span className="mt-0.5 truncate text-[11px] text-ink3">{label}</span>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 text-[12.5px]">
      <dt className="shrink-0 text-ink3">{label}</dt>
      <dd className="truncate font-medium text-ink">{value}</dd>
    </div>
  );
}
