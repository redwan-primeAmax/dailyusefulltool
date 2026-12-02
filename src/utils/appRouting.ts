import type { AppId, ScreenId } from '../types';

export interface AppRouteMeta {
  id: AppId;
  name: string;
  version: string;
  core: boolean;
  hasSettings: boolean;
  aliases: readonly string[];
}

export const DEFAULT_DOCUMENT_TITLE = 'Web OS · App Store & Tracker Ecosystem';

/**
 * Static routing metadata for every mini-app.
 * Kept separate from registry.tsx so OSContext, URL utilities, and Node tests
 * can resolve app URLs without pulling in lazy React component chunks.
 */
export const APP_ROUTE_DIRECTORY: readonly AppRouteMeta[] = [
  {
    id: 'store',
    name: 'Play Store',
    version: '15.0.0',
    core: true,
    hasSettings: true,
    aliases: ['playstore', 'play-store', 'appstore', 'apps'],
  },
  {
    id: 'backup',
    name: 'Data Backup',
    version: '1.1.0',
    core: true,
    hasSettings: false,
    aliases: ['data-backup', 'databackup', 'restore'],
  },
  {
    id: 'dualnback',
    name: 'Dual N-Back',
    version: '1.0.0',
    core: false,
    hasSettings: false,
    aliases: ['dual-n-back', 'dual-nback', 'n-back', 'nback'],
  },
  {
    id: 'mathpractice',
    name: 'Math Practice',
    version: '1.0.0',
    core: false,
    hasSettings: false,
    aliases: ['math-practice', 'math', 'maths'],
  },
  {
    id: 'brainpower',
    name: 'Brain Power',
    version: '1.0.0',
    core: false,
    hasSettings: false,
    aliases: ['brain-power', 'brain', 'cognitive', 'iq'],
  },
  {
    id: 'addiction',
    name: 'Addiction Challenge',
    version: '2.1.0',
    core: false,
    hasSettings: false,
    aliases: ['addiction-challenge', 'addiction-remover', 'challenge', 'recovery'],
  },
  {
    id: 'water',
    name: 'Water Tracker',
    version: '1.5.0',
    core: false,
    hasSettings: true,
    aliases: ['water-tracker', 'watertracker', 'hydration'],
  },
  {
    id: 'bmi',
    name: 'BMI Calculator',
    version: '2.2.0',
    core: false,
    hasSettings: true,
    aliases: ['bmi-calculator', 'bmicalculator'],
  },
  {
    id: 'breathe',
    name: 'Breathe',
    version: '1.4.0',
    core: false,
    hasSettings: true,
    aliases: ['breathing', 'breath'],
  },
  {
    id: 'exam',
    name: 'Exam Tracker',
    version: '1.0.0',
    core: false,
    hasSettings: false,
    aliases: ['exam-tracker', 'examtracker', 'study'],
  },
  {
    id: 'pomodoro',
    name: 'Pomodoro',
    version: '3.1.0',
    core: false,
    hasSettings: true,
    aliases: ['pomodoro-timer', 'timer', 'focus'],
  },
  {
    id: 'habits',
    name: 'Habit Tracker',
    version: '1.9.0',
    core: false,
    hasSettings: true,
    aliases: ['habit', 'habit-tracker', 'habittracker'],
  },
  {
    id: 'todo',
    name: 'To-Do List',
    version: '4.2.0',
    core: false,
    hasSettings: true,
    aliases: ['to-do', 'todo-list', 'todolist', 'tasks'],
  },
  {
    id: 'read',
    name: 'Read',
    version: '1.1.0',
    core: false,
    hasSettings: true,
    aliases: ['reading', 'readings'],
  },
  {
    id: 'weather',
    name: 'Weather',
    version: '2.6.0',
    core: false,
    hasSettings: true,
    aliases: ['forecast'],
  },
  {
    id: 'expense',
    name: 'Expense Limiter',
    version: '3.3.0',
    core: false,
    hasSettings: true,
    aliases: ['expenses', 'expense-limiter', 'expense-tracker', 'budget'],
  },
  {
    id: 'wordcounter',
    name: 'Word Counter',
    version: '1.0.0',
    core: false,
    hasSettings: false,
    aliases: ['word-counter', 'words', 'wordcount'],
  },
  {
    id: 'pdftoimages',
    name: 'PDF to Images Converter',
    version: '1.0.0',
    core: false,
    hasSettings: false,
    aliases: ['pdf-to-images', 'pdf-images', 'pdfimages', 'pdf'],
  },
  {
    id: 'texttospeech',
    name: 'Text to Speech',
    version: '1.0.0',
    core: false,
    hasSettings: false,
    aliases: ['text-to-speech', 'speech', 'tts'],
  },
  {
    id: 'calculator',
    name: 'Calculator',
    version: '5.1.0',
    core: false,
    hasSettings: true,
    aliases: ['calc'],
  },
  {
    id: 'reader',
    name: 'Reader',
    version: '1.0.0',
    core: false,
    hasSettings: true,
    aliases: ['speed-reader', 'speedreader'],
  },
  {
    id: 'triver',
    name: 'Triver',
    version: '1.0.0',
    core: false,
    hasSettings: true,
    aliases: ['docs-export'],
  },
  {
    id: 'zipprocessor',
    name: 'ZIP Processor',
    version: '2.0.0',
    core: false,
    hasSettings: false,
    aliases: ['zip-processor', 'zip'],
  },
  {
    id: 'htmlpreview',
    name: 'HTML App Previewer',
    version: '1.0.0',
    core: false,
    hasSettings: false,
    aliases: ['html-preview', 'html-previewer', 'html-app-previewer', 'preview'],
  },
];

const ROUTE_BY_ID = new Map<AppId, AppRouteMeta>(
  APP_ROUTE_DIRECTORY.map((meta) => [meta.id, meta]),
);

function normalizeSlug(raw: string): string {
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }
  return decoded
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

const SLUG_TO_APP_ID = new Map<string, AppId>();
for (const meta of APP_ROUTE_DIRECTORY) {
  const candidates = [
    meta.id,
    meta.name,
    ...meta.aliases,
  ];
  for (const candidate of candidates) {
    const normalized = normalizeSlug(candidate);
    if (normalized) {
      SLUG_TO_APP_ID.set(normalized, meta.id);
      const compact = normalized.replace(/-/g, '');
      if (compact) SLUG_TO_APP_ID.set(compact, meta.id);
    }
  }
}

export function getAppRouteMeta(appId: AppId): AppRouteMeta | undefined {
  return ROUTE_BY_ID.get(appId);
}

export function resolveAppId(rawSegment: string): AppId | null {
  const normalized = normalizeSlug(rawSegment);
  if (!normalized) return null;
  return SLUG_TO_APP_ID.get(normalized) ?? SLUG_TO_APP_ID.get(normalized.replace(/-/g, '')) ?? null;
}

export function formatAppHash(appId: AppId, screen: ScreenId = 'main'): string {
  const meta = ROUTE_BY_ID.get(appId);
  if (screen === 'settings' && meta?.hasSettings) {
    return `#/${appId}/settings`;
  }
  return `#/${appId}`;
}

export type ParsedHashRoute =
  | { status: 'home' }
  | { status: 'app'; appId: AppId; screen: ScreenId; canonicalHash: string }
  | { status: 'unknown'; raw: string };

/**
 * Parses GitHub Pages-safe hash routes such as:
 * - `#/dualnback`
 * - `#dualnback`
 * - `#/dual-n-back`
 * - `#/app/dualnback`
 * - `#/water/settings`
 * - `` / `#` / `#/` -> home
 */
export function parseAppHash(rawHash: string): ParsedHashRoute {
  const trimmed = (rawHash ?? '').trim();
  const withoutHash = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed;
  const pathOnly = withoutHash.split('?')[0] ?? '';
  const segments = pathOnly
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);

  if (segments.length === 0) {
    return { status: 'home' };
  }

  let cursor = 0;
  if (segments[0].toLowerCase() === 'app' || segments[0].toLowerCase() === 'apps') {
    cursor = 1;
  }

  const appSegment = segments[cursor];
  if (!appSegment) {
    return { status: 'home' };
  }

  const normalizedFirst = normalizeSlug(appSegment);
  if (normalizedFirst === 'home' || normalizedFirst === 'launcher') {
    return { status: 'home' };
  }

  const appId = resolveAppId(appSegment);
  if (!appId) {
    return { status: 'unknown', raw: appSegment };
  }

  const meta = ROUTE_BY_ID.get(appId);
  const subSegment = segments[cursor + 1]?.toLowerCase();
  const screen: ScreenId = subSegment === 'settings' && meta?.hasSettings ? 'settings' : 'main';

  return {
    status: 'app',
    appId,
    screen,
    canonicalHash: formatAppHash(appId, screen),
  };
}

/**
 * Builds an absolute shareable URL for a mini-app that works on GitHub Pages
 * project subpaths (`https://user.github.io/repo/#/dualnback`) and root hosts.
 */
export function buildAppUrl(
  appId: AppId,
  screen: ScreenId = 'main',
  baseHref?: string,
): string {
  const hash = formatAppHash(appId, screen);
  const sourceHref = baseHref ?? (typeof window !== 'undefined' ? window.location.href : 'https://localhost/');
  try {
    const url = new URL(sourceHref);
    url.hash = hash;
    return url.toString();
  } catch {
    return hash;
  }
}
