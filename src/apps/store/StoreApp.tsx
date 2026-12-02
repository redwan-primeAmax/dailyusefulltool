import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, Gamepad2, SearchX } from 'lucide-react';
import { AppDetail } from './components/AppDetail';
import { AppCard } from './components/AppCard';
import { AppTile } from './components/AppTile';
import { FeaturedSpotlight } from './components/FeaturedSpotlight';
import { ProfileSheet } from './components/ProfileSheet';
import { StoreHeader } from './components/StoreHeader';
import { useOS } from '../../context/OSContext';
import { STORED_APPS, GAME_APPS, APP_APPS, APP_CATEGORIES } from '../registry';
import type { AppId, AppManifest } from '../../types';
import { cn } from '../../utils/cn';
import { curateForYou, filterApps, getAppsByCategory, type StoreTab } from './storeModel';

interface StoreActions {
  isInstalled: Set<AppId>;
  installing: Partial<Record<AppId, number>>;
  onSelect: (id: AppId) => void;
  onInstall: (id: AppId, version: string) => void;
  onUninstall: (id: AppId) => void;
  onLaunch: (id: AppId) => void;
}

const APP_FILTER_CATEGORIES = ['All', ...APP_CATEGORIES.filter((c) => c !== 'Games')];

export function StoreApp() {
  const { installed, install, uninstall, installing, launchApp, openScreen, device, setDevice } = useOS();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<StoreTab>('foryou');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<AppId | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);

  const isInstalled = useMemo(() => new Set(installed), [installed]);
  const searchResults = useMemo(() => filterApps(STORED_APPS, query), [query]);

  const handleInstall = (id: AppId, version: string) => {
    void install(id, version);
  };

  const handleUninstall = (id: AppId) => {
    void uninstall(id);
    if (selectedId === id) setSelectedId(null);
  };

  const selectedApp = selectedId ? STORED_APPS.find((a) => a.id === selectedId) : undefined;
  if (selectedApp) {
    return (
      <AppDetail
        app={selectedApp}
        installed={isInstalled.has(selectedApp.id)}
        progress={installing[selectedApp.id]}
        onInstall={() => handleInstall(selectedApp.id, selectedApp.version)}
        onUninstall={() => handleUninstall(selectedApp.id)}
        onOpen={() => launchApp(selectedApp.id)}
        onClose={() => setSelectedId(null)}
        onManage={() => setProfileOpen(true)}
      />
    );
  }

  const actions: StoreActions = {
    isInstalled,
    installing,
    onSelect: setSelectedId,
    onInstall: handleInstall,
    onUninstall: handleUninstall,
    onLaunch: launchApp,
  };

  const hasQuery = query.trim().length > 0;

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden bg-surface text-ink">
      <StoreHeader
        query={query}
        onQueryChange={setQuery}
        tab={tab}
        onTabChange={setTab}
        profileAvatar={device.profileAvatar}
        profileName={device.profileName}
        onOpenProfile={() => setProfileOpen(true)}
      />

      <main className="no-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden pb-8">
        <AnimatePresence mode="wait">
          {hasQuery ? (
            <motion.section
              key="search-results"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="py-4"
            >
              <div className="mb-2 flex items-baseline justify-between gap-3 px-4">
                <h2 className="truncate text-[16px] font-bold text-ink">
                  Results for “{query.trim()}”
                </h2>
                <span className="shrink-0 text-[12px] font-medium text-ink3 tabular-nums">
                  {searchResults.length} {searchResults.length === 1 ? 'app' : 'apps'}
                </span>
              </div>

              {searchResults.length === 0 ? (
                <div className="mx-4 mt-4 flex flex-col items-center rounded-3xl border border-hairline bg-surface2 px-6 py-12 text-center">
                  <SearchX className="size-8 text-ink3" aria-hidden="true" />
                  <p className="mt-3 text-[15px] font-semibold text-ink">No matching apps</p>
                  <p className="mt-1 text-[13px] text-ink2">
                    Try another keyword, developer, or category.
                  </p>
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="tap mt-4 rounded-xl bg-accentsoft px-4 py-2 text-[13px] font-semibold text-accent"
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-hairline">
                  {searchResults.map((app, i) => (
                    <AppCard
                      key={app.id}
                      app={app}
                      index={i}
                      installed={isInstalled.has(app.id)}
                      progress={installing[app.id]}
                      showUninstall
                      onOpen={() => setSelectedId(app.id)}
                      onInstall={() => handleInstall(app.id, app.version)}
                      onLaunch={() => launchApp(app.id)}
                      onUninstall={() => handleUninstall(app.id)}
                    />
                  ))}
                </div>
              )}
            </motion.section>
          ) : (
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="pb-6 pt-4"
            >
              {tab === 'foryou' && (
                <ForYouView
                  actions={actions}
                  onBrowseCategory={(category) => {
                    setSelectedCategory(category);
                    setTab('apps');
                  }}
                />
              )}
              {tab === 'apps' && (
                <AppsView
                  selectedCategory={selectedCategory}
                  onSelectCategory={setSelectedCategory}
                  actions={actions}
                />
              )}
              {tab === 'games' && <GamesView actions={actions} />}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <ProfileSheet
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        name={device.profileName}
        avatar={device.profileAvatar}
        onSave={(name, avatar) => setDevice({ profileName: name, profileAvatar: avatar })}
        catalog={STORED_APPS}
        isInstalled={isInstalled}
        onLaunch={launchApp}
        onUninstall={handleUninstall}
        onOpenSettings={() => openScreen('store', 'settings')}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  For You feed — alternating editorial rhythm                        */
/* ------------------------------------------------------------------ */

function ForYouView({
  actions,
  onBrowseCategory,
}: {
  actions: StoreActions;
  onBrowseCategory: (category: string) => void;
}) {
  const curated = useMemo(() => curateForYou(STORED_APPS, APP_CATEGORIES), []);

  return (
    <div className="space-y-7">
      {curated.featured && (
        <div className="px-4">
          <FeaturedSpotlight
            app={curated.featured}
            installed={actions.isInstalled.has(curated.featured.id)}
            progress={actions.installing[curated.featured.id]}
            onOpenDetails={() => actions.onSelect(curated.featured!.id)}
            onInstall={() => actions.onInstall(curated.featured!.id, curated.featured!.version)}
            onLaunch={() => actions.onLaunch(curated.featured!.id)}
          />
        </div>
      )}

      {/* Horizontal icon shelf: Top rated */}
      {curated.topRated.length > 0 && (
        <HorizontalShelf
          title="Top rated"
          apps={curated.topRated}
          actions={actions}
          onSeeAll={() => onBrowseCategory('All')}
        />
      )}

      {/* Vertical crisp list: New & noteworthy */}
      {curated.newest.length > 0 && (
        <section aria-labelledby="shelf-new-heading">
          <div className="mb-1 flex items-center justify-between px-4">
            <h2 id="shelf-new-heading" className="text-[17px] font-bold tracking-tight text-ink">
              New & noteworthy
            </h2>
          </div>
          <div className="mt-1 divide-y divide-hairline">
            {curated.newest.map((app, i) => (
              <AppCard
                key={app.id}
                app={app}
                rank={i + 1}
                installed={actions.isInstalled.has(app.id)}
                progress={actions.installing[app.id]}
                onOpen={() => actions.onSelect(app.id)}
                onInstall={() => actions.onInstall(app.id, app.version)}
                onLaunch={() => actions.onLaunch(app.id)}
                onUninstall={() => actions.onUninstall(app.id)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Remaining category shelves */}
      {curated.categories.map((group) => (
        <HorizontalShelf
          key={group.name}
          title={group.name}
          apps={group.apps}
          actions={actions}
          onSeeAll={group.name !== 'Games' ? () => onBrowseCategory(group.name) : undefined}
        />
      ))}
    </div>
  );
}

function HorizontalShelf({
  title,
  subtitle,
  apps,
  actions,
  onSeeAll,
}: {
  title: string;
  subtitle?: string;
  apps: AppManifest[];
  actions: StoreActions;
  onSeeAll?: () => void;
}) {
  if (apps.length === 0) return null;
  return (
    <section>
      <div className="mb-2.5 flex items-center justify-between gap-2 px-4">
        <div className="min-w-0">
          <h2 className="truncate text-[17px] font-bold tracking-tight text-ink">{title}</h2>
          {subtitle && <p className="text-[12px] text-ink3">{subtitle}</p>}
        </div>
        {onSeeAll && (
          <button
            type="button"
            onClick={onSeeAll}
            className="tap inline-flex min-h-[36px] shrink-0 items-center gap-0.5 rounded-xl px-2 text-[12.5px] font-semibold text-accent hover:bg-accentsoft whitespace-nowrap"
          >
            See all
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="no-scrollbar flex snap-x gap-2.5 overflow-x-auto px-3 pb-1">
        {apps.map((app) => (
          <AppTile
            key={app.id}
            app={app}
            installed={actions.isInstalled.has(app.id)}
            progress={actions.installing[app.id]}
            onOpenDetails={() => actions.onSelect(app.id)}
          />
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Apps tab — functional category filter bar + clean list             */
/* ------------------------------------------------------------------ */

function AppsView({
  selectedCategory,
  onSelectCategory,
  actions,
}: {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  actions: StoreActions;
}) {
  const filteredApps = useMemo(
    () => getAppsByCategory(APP_APPS, selectedCategory),
    [selectedCategory],
  );

  return (
    <div className="space-y-4">
      {/* Interactive category filter controls */}
      <div
        role="tablist"
        aria-label="Filter apps by category"
        className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-4 pb-1"
      >
        {APP_FILTER_CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectCategory(category)}
              className={cn(
                'tap min-h-[36px] shrink-0 whitespace-nowrap rounded-xl px-3.5 text-[12.5px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-accent',
                active
                  ? 'bg-ink text-surface shadow-sm'
                  : 'bg-surface2 text-ink2 hover:bg-surface3 hover:text-ink',
              )}
            >
              {category}
            </button>
          );
        })}
      </div>

      <div className="flex items-baseline justify-between px-4">
        <h2 className="text-[17px] font-bold tracking-tight text-ink">
          {selectedCategory === 'All' ? 'All apps' : selectedCategory}
        </h2>
        <span className="text-[12px] font-medium text-ink3 tabular-nums">
          {filteredApps.length} {filteredApps.length === 1 ? 'app' : 'apps'}
        </span>
      </div>

      {filteredApps.length === 0 ? (
        <p className="mx-4 rounded-2xl border border-hairline bg-surface2 py-10 text-center text-[13px] text-ink3">
          No apps in this category yet.
        </p>
      ) : (
        <div className="divide-y divide-hairline">
          {filteredApps.map((app, i) => (
            <AppCard
              key={app.id}
              app={app}
              index={i}
              installed={actions.isInstalled.has(app.id)}
              progress={actions.installing[app.id]}
              showUninstall
              onOpen={() => actions.onSelect(app.id)}
              onInstall={() => actions.onInstall(app.id, app.version)}
              onLaunch={() => actions.onLaunch(app.id)}
              onUninstall={() => actions.onUninstall(app.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Games tab                                                          */
/* ------------------------------------------------------------------ */

function GamesView({ actions }: { actions: StoreActions }) {
  return (
    <div className="space-y-5">
      <section className="mx-4 overflow-hidden rounded-[22px] border border-hairline bg-surface2 p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-[18px] font-bold leading-snug tracking-tight text-ink">
              Brain Games
            </h2>
            <p className="mt-0.5 text-[12px] font-medium text-ink3 tabular-nums">
              {GAME_APPS.length} {GAME_APPS.length === 1 ? 'game' : 'games'}
            </p>
          </div>
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accentsoft text-accent">
            <Gamepad2 className="size-5" aria-hidden="true" />
          </span>
        </div>
      </section>

      {GAME_APPS.length === 0 ? (
        <p className="mx-4 rounded-2xl border border-hairline bg-surface2 py-10 text-center text-[13px] text-ink3">
          No games available yet.
        </p>
      ) : (
        <section aria-labelledby="games-list-heading">
          <div className="mb-1 px-4">
            <h3 id="games-list-heading" className="text-[16px] font-bold text-ink">
              Playable now
            </h3>
          </div>
          <div className="divide-y divide-hairline">
            {GAME_APPS.map((app, i) => (
              <AppCard
                key={app.id}
                app={app}
                index={i}
                installed={actions.isInstalled.has(app.id)}
                progress={actions.installing[app.id]}
                showUninstall
                onOpen={() => actions.onSelect(app.id)}
                onInstall={() => actions.onInstall(app.id, app.version)}
                onLaunch={() => actions.onLaunch(app.id)}
                onUninstall={() => actions.onUninstall(app.id)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
