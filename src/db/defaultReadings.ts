export interface BreathePattern {
  id: string;
  name: string;
  emoji: string;
  color: string;
  description: string;
  inhale: number;
  hold1: number;
  exhale: number;
  hold2: number;
  builtin: boolean;
}

export interface BreatheSettings {
  patterns: BreathePattern[];
}

export const DEFAULT_BREATHE_PATTERNS: BreathePattern[] = [
  { id: 'p1', name: '4-7-8', emoji: '😴', color: '#0ea5e9', description: 'Calming & sleep-inducing', inhale: 4, hold1: 7, exhale: 8, hold2: 0, builtin: true },
  { id: 'p2', name: 'Box', emoji: '🎯', color: '#06b6d4', description: 'Focus & balance', inhale: 4, hold1: 4, exhale: 4, hold2: 4, builtin: true },
  { id: 'p3', name: 'Relaxed', emoji: '🌿', color: '#22c55e', description: 'Stress relief', inhale: 4, hold1: 0, exhale: 6, hold2: 2, builtin: true },
  { id: 'p4', name: 'Energize', emoji: '⚡', color: '#f59e0b', description: 'Energizing breath', inhale: 6, hold1: 0, exhale: 2, hold2: 0, builtin: true },
  { id: 'p5', name: 'Deep', emoji: '🧘', color: '#14b8a6', description: 'Deep relaxation', inhale: 5, hold1: 2, exhale: 7, hold2: 0, builtin: true },
];

export const DEFAULT_BREATHE: BreatheSettings = { patterns: DEFAULT_BREATHE_PATTERNS };

export interface ReadSettings {
  fontSize: number;
  theme: 'dark' | 'sepia' | 'paper';
  lineHeight: number;
}

export const DEFAULT_READ: ReadSettings = {
  fontSize: 17,
  theme: 'dark',
  lineHeight: 1.7,
};

export interface Reading {
  id: string;
  ts: number;
  dateKey: string;
  title: string;
  author: string;
  body: string;
  builtin: boolean;
}

export const DEFAULT_READINGS: Omit<Reading, 'id' | 'ts' | 'dateKey'>[] = [
  {
    title: 'The Road Not Taken',
    author: 'Robert Frost',
    builtin: true,
    body:
      'Two roads diverged in a yellow wood,\nAnd sorry I could not travel both\nAnd be one traveler, long I stood\nAnd looked down one as far as I could\nTo where it bent in the undergrowth;\n\nThen took the other, as just as fair,\nAnd having perhaps the better claim,\nBecause it was grassy and wanted wear;\nThough as for that the passing there\nHad worn them really about the same.\n\nI shall be telling this with a sigh\nSomewhere ages and ages hence:\nTwo roads diverged in a wood, and I—\nI took the one less traveled by,\nAnd that has made all the difference.',
  },
  {
    title: 'Invictus',
    author: 'William Ernest Henley',
    builtin: true,
    body:
      'Out of the night that covers me,\nBlack as the pit from pole to pole,\nI thank whatever gods may be\nFor my unconquerable soul.\n\nIn the fell clutch of circumstance\nI have not winced nor cried aloud.\nUnder the bludgeonings of chance\nMy head is bloody, but unbowed.\n\nIt matters not how strait the gate,\nHow charged with punishments the scroll,\nI am the master of my fate,\nI am the captain of my soul.',
  },
  {
    title: 'Ozymandias',
    author: 'Percy Bysshe Shelley',
    builtin: true,
    body:
      'I met a traveller from an antique land,\nWho said—“Two vast and trunkless legs of stone\nStand in the desert. . . . Near them, on the sand,\nHalf sunk a shattered visage lies, whose frown,\nAnd wrinkled lip, and sneer of cold command,\nTell that its sculptor well those passions read\nWhich yet survive, stamped on these lifeless things,\nThe hand that mocked them, and the heart that fed.\n\nMy name is Ozymandias, King of Kings;\nLook on my Works, ye Mighty, and despair!\nNothing beside remains. Round the decay\nOf that colossal Wreck, boundless and bare\nThe lone and level sands stretch far away.”',
  },
  {
    title: 'Down the Rabbit-Hole (excerpt)',
    author: 'Lewis Carroll',
    builtin: true,
    body:
      'Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do: once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it, “and what is the use of a book,” thought Alice, “without pictures or conversations?”\n\nSo she was considering in her own mind (as well as she could, for the hot day made her feel very sleepy and stupid), whether the pleasure of making a daisy-chain would be worth the trouble of getting up and picking the daisies, when suddenly a White Rabbit with pink eyes ran close by her.',
  },
];
