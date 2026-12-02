import test from 'node:test';
import assert from 'node:assert/strict';
import type { AppManifest } from '../../types';
import {
  AVATAR_EMOJIS,
  curateForYou,
  filterApps,
  formatRatingLabel,
  getAppsByCategory,
  getValidAvatarEmojis,
  ratingDistribution,
} from './storeModel';

const DummyIcon = () => null;

function makeApp(overrides: Partial<AppManifest> & Pick<AppManifest, 'id' | 'name'>): AppManifest {
  return {
    id: overrides.id,
    name: overrides.name,
    shortName: overrides.shortName ?? overrides.name,
    developer: overrides.developer ?? 'Web OS Labs',
    category: overrides.category ?? 'Tools',
    subcategory: overrides.subcategory ?? 'Utilities',
    kind: overrides.kind ?? 'app',
    version: overrides.version ?? '1.0.0',
    sizeMb: overrides.sizeMb ?? 5,
    rating: overrides.rating ?? 4.7,
    reviews: overrides.reviews ?? '10K',
    installs: overrides.installs ?? '100K+',
    description: overrides.description ?? 'A helpful app.',
    highlights: overrides.highlights ?? ['Fast', 'Local'],
    accent: overrides.accent ?? '#0ea5e9',
    gradient: overrides.gradient ?? 'from-sky-400 to-blue-600',
    icon: DummyIcon,
    core: overrides.core ?? false,
    updatedAt: overrides.updatedAt ?? 10,
    screens: [],
  };
}

const SAMPLE_APPS: AppManifest[] = [
  makeApp({ id: 'store', name: 'Play Store', kind: 'system', category: 'System', core: true, updatedAt: 99 }),
  makeApp({ id: 'htmlpreview', name: 'HTML App Previewer', category: 'Tools', subcategory: 'Developer tools', rating: 0, reviews: 'New', updatedAt: 32 }),
  makeApp({ id: 'texttospeech', name: 'Text to Speech', category: 'Tools', subcategory: 'Accessibility', rating: 0, reviews: 'New', updatedAt: 31 }),
  makeApp({ id: 'pdftoimages', name: 'PDF to Images Converter', category: 'Tools', subcategory: 'Files', rating: 0, reviews: 'New', updatedAt: 30 }),
  makeApp({ id: 'water', name: 'Water Tracker', developer: 'Hydra Studio', category: 'Health', rating: 4.8, updatedAt: 18 }),
  makeApp({ id: 'breathe', name: 'Breathe', developer: 'Calm Works', category: 'Health', rating: 4.9, updatedAt: 17 }),
  makeApp({ id: 'expense', name: 'Expense Limiter', developer: 'Frugal Works', category: 'Finance', rating: 4.9, updatedAt: 18 }),
  makeApp({ id: 'pomodoro', name: 'Pomodoro', category: 'Productivity', rating: 4.8, updatedAt: 17 }),
  makeApp({ id: 'todo', name: 'To-Do List', category: 'Productivity', rating: 4.8, updatedAt: 16 }),
  makeApp({ id: 'habits', name: 'Habit Tracker', category: 'Productivity', rating: 4.7, updatedAt: 18 }),
  makeApp({ id: 'calculator', name: 'Calculator', category: 'Tools', rating: 4.9, updatedAt: 13 }),
  makeApp({ id: 'weather', name: 'Weather', category: 'Lifestyle', rating: 4.5, updatedAt: 17 }),
  makeApp({ id: 'read', name: 'Read', category: 'Lifestyle', rating: 4.8, updatedAt: 20 }),
  makeApp({ id: 'dualnback', name: 'Dual N-Back', kind: 'game', category: 'Games', rating: 4.9, updatedAt: 20 }),
];

test('filterApps matches name, developer, category, and description case-insensitively', () => {
  assert.deepEqual(filterApps(SAMPLE_APPS, '   '), []);
  assert.deepEqual(filterApps(SAMPLE_APPS, 'hydra').map((a) => a.id), ['water']);
  assert.deepEqual(filterApps(SAMPLE_APPS, 'PDF').map((a) => a.id), ['pdftoimages']);
  assert.deepEqual(filterApps(SAMPLE_APPS, 'finance').map((a) => a.id), ['expense']);
});

test('curateForYou omits system apps and never duplicates app IDs across sections', () => {
  const curated = curateForYou(SAMPLE_APPS, ['Health', 'Productivity', 'Finance', 'Lifestyle', 'Tools', 'Games']);
  assert.ok(curated.featured);
  assert.equal(curated.featured.id, 'htmlpreview');

  const seen = new Set<string>([curated.featured.id]);
  for (const app of curated.topRated) {
    assert.equal(app.kind !== 'system', true);
    assert.equal(seen.has(app.id), false, `Duplicate in topRated: ${app.id}`);
    seen.add(app.id);
  }
  for (const app of curated.newest) {
    assert.equal(seen.has(app.id), false, `Duplicate in newest: ${app.id}`);
    seen.add(app.id);
  }
  for (const group of curated.categories) {
    for (const app of group.apps) {
      assert.equal(seen.has(app.id), false, `Duplicate in category ${group.name}: ${app.id}`);
      seen.add(app.id);
    }
  }
  assert.equal(seen.has('store'), false);
  assert.equal(seen.size, SAMPLE_APPS.filter((a) => a.kind !== 'system').length);
});

test('getAppsByCategory returns all non-system apps or filters cleanly by category', () => {
  const all = getAppsByCategory(SAMPLE_APPS, 'All');
  assert.equal(all.some((a) => a.kind === 'system'), false);
  assert.equal(all.length, SAMPLE_APPS.length - 1);

  const health = getAppsByCategory(SAMPLE_APPS, 'Health');
  assert.deepEqual(health.map((a) => a.id), ['water', 'breathe']);
});

test('getValidAvatarEmojis provides 12 unique non-empty emojis and filters blanks/duplicates', () => {
  const emojis = getValidAvatarEmojis(AVATAR_EMOJIS);
  assert.equal(emojis.length, 12);
  assert.equal(new Set(emojis).size, 12);

  const cleaned = getValidAvatarEmojis(['🙂', '', '  ', '🙂', '🦊']);
  assert.deepEqual(cleaned, ['🙂', '🦊']);
});

test('formatRatingLabel and ratingDistribution return valid display values', () => {
  assert.equal(formatRatingLabel({ rating: 0, reviews: 'New' }), 'New');
  assert.equal(formatRatingLabel({ rating: 4.8, reviews: '92K' }), '4.8');
  for (const r of [3.5, 4.0, 4.5, 4.8, 4.9, 5.0]) {
    const dist = ratingDistribution(r);
    assert.equal(dist.length, 5);
    assert.equal(dist.every((n) => n >= 1), true);
    assert.equal(dist.reduce((a, b) => a + b, 0), 100);
  }
});
