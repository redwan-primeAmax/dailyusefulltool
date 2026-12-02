import type { AppManifest } from '../../types';

export type StoreTab = 'foryou' | 'apps' | 'games';

export interface CuratedForYou {
  featured: AppManifest | null;
  topRated: AppManifest[];
  newest: AppManifest[];
  categories: { name: string; apps: AppManifest[] }[];
}

/** 12 unique, valid avatar emojis for user profiles. */
export const AVATAR_EMOJIS = [
  '🙂', '😎', '🦊', '🐯',
  '🐼', '🐸', '🐰', '🦉',
  '👾', '🚀', '🎨', '🎧',
] as const;

export function getValidAvatarEmojis(source: readonly string[] = AVATAR_EMOJIS): string[] {
  const seen = new Set<string>();
  const valid: string[] = [];
  for (const raw of source) {
    const emoji = raw.trim();
    if (!emoji || seen.has(emoji)) continue;
    seen.add(emoji);
    valid.push(emoji);
  }
  return valid;
}

/** Filters apps across name, developer, category, subcategory, and description. */
export function filterApps(apps: readonly AppManifest[], rawQuery: string): AppManifest[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];
  return apps.filter((app) => {
    const haystack = `${app.name} ${app.shortName} ${app.developer} ${app.category} ${app.subcategory} ${app.description}`.toLowerCase();
    return haystack.includes(q);
  });
}

/**
 * Curates the "For you" feed with zero duplicate app IDs across sections.
 * System apps are omitted from editorial shelves.
 */
export function curateForYou(
  apps: readonly AppManifest[],
  categoryOrder: readonly string[],
): CuratedForYou {
  const browseable = apps.filter((app) => app.kind !== 'system');
  if (browseable.length === 0) {
    return { featured: null, topRated: [], newest: [], categories: [] };
  }

  const byRecency = [...browseable].sort(
    (a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0) || b.rating - a.rating || a.name.localeCompare(b.name),
  );
  const [featured, ...rest] = byRecency;

  const topRated = [...rest]
    .sort((a, b) => b.rating - a.rating || (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
    .slice(0, 6);
  const used = new Set(topRated.map((a) => a.id));

  const newest = rest
    .filter((a) => !used.has(a.id))
    .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0) || b.rating - a.rating)
    .slice(0, 5);
  newest.forEach((a) => used.add(a.id));

  const remaining = rest.filter((a) => !used.has(a.id));
  const categories = categoryOrder
    .map((name) => ({
      name,
      apps: remaining.filter((a) => a.category === name),
    }))
    .filter((group) => group.apps.length > 0);

  return { featured, topRated, newest, categories };
}

/** Filters non-system apps by category ('All' returns every app). */
export function getAppsByCategory(apps: readonly AppManifest[], category: string): AppManifest[] {
  const clean = apps.filter((app) => app.kind !== 'system');
  if (category === 'All') return clean;
  return clean.filter((app) => app.category === category);
}

/** Returns clean unboxed rating label ('New' or formatted score like '4.8'). */
export function formatRatingLabel(app: Pick<AppManifest, 'rating' | 'reviews'>): string {
  if (app.reviews === 'New' || app.rating <= 0) return 'New';
  return app.rating.toFixed(1);
}

/** Returns deterministic rating breakdown percentages summing to 100 for a rated app. */
export function ratingDistribution(rating: number): number[] {
  const clamped = Math.max(3.5, Math.min(5, rating || 4.8));
  const five = Math.min(92, Math.round(58 + (clamped - 3.5) * 22));
  const remainderAfterFive = 100 - five;
  const four = Math.max(2, Math.min(remainderAfterFive - 3, Math.round(remainderAfterFive * 0.6)));
  const remainderAfterFour = remainderAfterFive - four;
  const three = Math.max(1, Math.min(remainderAfterFour - 2, Math.round(remainderAfterFour * 0.5)));
  const remainderAfterThree = remainderAfterFour - three;
  const two = Math.max(1, Math.min(remainderAfterThree - 1, Math.round(remainderAfterThree * 0.5)));
  const one = remainderAfterThree - two;
  return [five, four, three, two, one];
}
