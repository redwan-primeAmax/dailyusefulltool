import { motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { useResponsive } from '../../../hooks/useResponsive';
import { cn } from '../../../utils/cn';
import type { StoreTab } from '../storeModel';

const TABS: { id: StoreTab; label: string }[] = [
  { id: 'foryou', label: 'For you' },
  { id: 'apps', label: 'Apps' },
  { id: 'games', label: 'Games' },
];

export interface StoreHeaderProps {
  query: string;
  onQueryChange: (value: string) => void;
  tab: StoreTab;
  onTabChange: (tab: StoreTab) => void;
  profileAvatar: string;
  profileName: string;
  onOpenProfile: () => void;
}

/**
 * Compact, high-contrast sticky Store header:
 * single search bar + profile avatar on row 1, clean animated tabs on row 2.
 */
export function StoreHeader({
  query,
  onQueryChange,
  tab,
  onTabChange,
  profileAvatar,
  profileName,
  onOpenProfile,
}: StoreHeaderProps) {
  const { frame } = useResponsive();
  const avatarIsUrl = profileAvatar.startsWith('http');

  return (
    <header
      className={cn(
        'relative z-20 shrink-0 border-b border-hairline bg-surface/92 px-4 backdrop-blur-xl',
        frame ? 'pt-11' : 'pt-3.5',
      )}
    >
      {/* Row 1: Search bar + Profile avatar */}
      <div className="flex items-center gap-2.5">
        <label className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2.5 rounded-2xl border border-hairline bg-surface2 px-3.5 transition-colors focus-within:border-accent/60 focus-within:bg-surface2">
          <Search className="size-[17px] shrink-0 text-ink3" aria-hidden="true" />
          <input
            type="search"
            name="store-search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            inputMode="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search apps & games"
            aria-label="Search apps and games"
            className="min-w-0 flex-1 bg-transparent py-2 text-[14px] font-medium text-ink outline-none placeholder:text-ink3"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Clear search"
              className="tap -mr-1 grid size-8 shrink-0 place-items-center rounded-full text-ink3 transition-colors hover:bg-surface3 hover:text-ink"
            >
              <X className="size-4" />
            </button>
          )}
        </label>

        <button
          type="button"
          onClick={onOpenProfile}
          aria-label={`Open profile for ${profileName || 'You'} and manage apps`}
          className="tap grid size-11 shrink-0 place-items-center overflow-hidden rounded-full border border-hairline bg-surface2 text-[19px] shadow-sm transition-transform hover:border-accent/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {avatarIsUrl ? (
            <img
              src={profileAvatar}
              alt={`${profileName || 'User'} avatar`}
              referrerPolicy="no-referrer"
              className="size-full object-cover"
            />
          ) : (
            <span aria-hidden="true">{profileAvatar || '🙂'}</span>
          )}
        </button>
      </div>

      {/* Row 2: Clean single-line section tabs */}
      <nav aria-label="Store sections" className="mt-1.5 flex items-center gap-6">
        {TABS.map((item) => {
          const active = tab === item.id && !query.trim();
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onTabChange(item.id);
                if (query) onQueryChange('');
              }}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative shrink-0 whitespace-nowrap py-2.5 text-[13.5px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                active ? 'text-ink' : 'text-ink3 hover:text-ink2',
              )}
            >
              {item.label}
              {active && (
                <motion.span
                  layoutId="store-active-tab"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-accent"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
