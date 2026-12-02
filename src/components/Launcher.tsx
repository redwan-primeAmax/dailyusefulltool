import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { AppIcon } from './ui/AppIcon';
import { BrandLogo } from './ui/BrandLogo';
import { useOS } from '../context/OSContext';
import { APP_CATALOG } from '../apps/registry';
import { useClock, useResponsive } from '../hooks/useResponsive';
import { formatClock } from '../utils/date';
import { cn } from '../utils/cn';

export function Launcher() {
  const { installed, launchApp, device } = useOS();
  const { frame } = useResponsive();
  const now = useClock(10_000);
  const [query, setQuery] = useState('');
  const [searchActive, setSearchActive] = useState(false);

  const installedApps = useMemo(
    () => APP_CATALOG.filter((a) => installed.includes(a.id)),
    [installed],
  );

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return installedApps;
    return installedApps.filter(
      (a) => a.name.toLowerCase().includes(q) || a.category.toLowerCase().includes(q) || a.shortName.toLowerCase().includes(q),
    );
  }, [installedApps, query]);

  const closeSearch = () => { setSearchActive(false); setQuery(''); };

  return (
    <div className="relative flex h-full min-h-0 flex-col select-none">
      {/* Clock header */}
      <section className={cn('flex items-start justify-between gap-3 px-5 pb-4', frame ? 'pt-12' : 'pt-7')}>
        <div>
          <h1 className="text-[36px] font-light leading-none tracking-tight text-white tabular-nums">
            {formatClock(now, device.clock24h)}
          </h1>
          <p className="mt-1.5 text-[13px] font-medium text-white/60">
            {now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <BrandLogo size="sm" className="mt-0.5 shadow-lg shadow-cyan-500/20" />
      </section>

      {/* Search */}
      <div className="px-4 pb-2 relative z-10">
        <div className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-black/25 px-3.5 py-2.5 backdrop-blur-xl">
          <Search className="size-[17px] text-white/70" />
          <input
            type="search"
            name="launcher-search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            inputMode="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setSearchActive(true)}
            placeholder="Search apps"
            className="flex-1 bg-transparent text-[14px] font-medium text-white outline-none placeholder:text-white/45"
          />
          <AnimatePresence>
            {(searchActive || query) && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.15 }}
                type="button"
                aria-label="Clear search"
                onClick={closeSearch}
                className="tap rounded-full bg-white/15 p-1 hover:bg-white/25"
              >
                <X className="size-4 text-white" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* App grid */}
      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6">
        <AnimatePresence mode="wait">
          {searchActive || query ? (
            <motion.div key="search-results" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="space-y-4 pt-2">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-[14px] font-semibold text-white/80 tabular-nums">
                  {filteredApps.length} {filteredApps.length === 1 ? 'app' : 'apps'}
                </h2>
                <button type="button" onClick={closeSearch} className="text-[12px] font-semibold text-white/60 hover:text-white">
                  Clear
                </button>
              </div>

              {filteredApps.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="text-[14px] font-semibold text-white/75">No matches</p>
                </div>
              ) : (
                <div className="grid grid-cols-4 justify-items-center gap-x-2.5 gap-y-5">
                  {filteredApps.map((app) => (
                    <AppIcon
                      key={app.id}
                      icon={app.icon}
                      gradient={app.gradient}
                      label={app.shortName}
                      size="lg"
                      onClick={() => { closeSearch(); launchApp(app.id); }}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div key="home-grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pt-3">
              <div className="grid grid-cols-4 justify-items-center gap-x-2.5 gap-y-6">
                {installedApps.map((app) => (
                  <AppIcon
                    key={app.id}
                    icon={app.icon}
                    gradient={app.gradient}
                    label={app.shortName}
                    size="lg"
                    onClick={() => launchApp(app.id)}
                  />
                ))}
              </div>

              {installedApps.length === 0 && (
                <div className="py-16 text-center">
                  <p className="text-[14px] font-semibold text-white/75">No apps installed</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
