export type BrainLanguage = 'en' | 'bn';

export type BrainDomain =
  | 'workingMemory'
  | 'focus'
  | 'visualMemory'
  | 'reactionSpeed'
  | 'logicReasoning'
  | 'flexibility'
  | 'visualSearch'
  | 'mentalFluency';

export type CheckupMode = 'full8' | 'quick4';

export type ScoreTier = 'exceptional' | 'sharp' | 'strong' | 'steady' | 'developing';

export interface TrialTelemetry {
  index: number;
  label: string;
  condition: string;
  correct: boolean;
  latencyMs: number;
  scoreContribution: number;
}

export interface SubSkillMetric {
  id: string;
  labelEn: string;
  labelBn: string;
  valueText: string;
  valueTextBn?: string;
  comparisonText?: string;
  comparisonTextBn?: string;
  ratio: number; // 0..1 bar fill
  tone: 'good' | 'warn' | 'bad' | 'accent';
}

export interface DomainTestResult {
  id: string;
  domain: BrainDomain;
  timestamp: number;
  score: number; // 0..100
  accuracyPct: number; // 0..100
  avgLatencyMs: number;
  speedScore: number; // 0..100 normalized speed rating for quadrant plot
  headlineValue: string;
  headlineValueBn?: string;
  trials: TrialTelemetry[];
  subMetrics: SubSkillMetric[];
  strengthKey: string;
  tipKey: string;
}

export interface DomainRecord {
  domain: BrainDomain;
  latestScore: number;
  bestScore: number;
  attempts: number;
  lastUpdated: number;
  lastResult: DomainTestResult;
}

export interface CheckupSummary {
  id: string;
  timestamp: number;
  mode: CheckupMode;
  brainPowerIndex: number;
  confidencePct: number;
  archetypeKey: string;
  domainScores: Partial<Record<BrainDomain, number>>;
  strongestDomain: BrainDomain;
  growthDomain: BrainDomain;
  sessionIds: string[];
}

export interface BrainPowerState {
  language: BrainLanguage;
  domains: Partial<Record<BrainDomain, DomainRecord>>;
  history: DomainTestResult[];
  checkups: CheckupSummary[];
  streak: number;
  lastTestDate: string | null;
}

export interface DomainMeta {
  id: BrainDomain;
  quick4: boolean;
  durationSec: number;
  color: string;
  weight: number;
}

export const BRAIN_DOMAINS: readonly DomainMeta[] = [
  { id: 'workingMemory', quick4: true, durationSec: 55, color: '#0ea5e9', weight: 1.15 },
  { id: 'focus', quick4: true, durationSec: 45, color: '#8b5cf6', weight: 1.15 },
  { id: 'visualMemory', quick4: false, durationSec: 50, color: '#14b8a6', weight: 1.05 },
  { id: 'reactionSpeed', quick4: true, durationSec: 35, color: '#22c55e', weight: 1.0 },
  { id: 'logicReasoning', quick4: true, durationSec: 65, color: '#f59e0b', weight: 1.15 },
  { id: 'flexibility', quick4: false, durationSec: 45, color: '#ec4899', weight: 1.0 },
  { id: 'visualSearch', quick4: false, durationSec: 45, color: '#06b6d4', weight: 0.95 },
  { id: 'mentalFluency', quick4: false, durationSec: 50, color: '#f97316', weight: 1.0 },
];

export const FULL_CHECKUP_ORDER: readonly BrainDomain[] = BRAIN_DOMAINS.map((d) => d.id);
export const QUICK_CHECKUP_ORDER: readonly BrainDomain[] = BRAIN_DOMAINS.filter((d) => d.quick4).map((d) => d.id);

export const DEFAULT_BRAIN_POWER_STATE: BrainPowerState = {
  language: 'en',
  domains: {},
  history: [],
  checkups: [],
  streak: 0,
  lastTestDate: null,
};

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function average(nums: readonly number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((sum, n) => sum + n, 0) / nums.length;
}

export function median(nums: readonly number[]): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function stdDev(nums: readonly number[]): number {
  if (nums.length <= 1) return 0;
  const mean = average(nums);
  const variance = nums.reduce((acc, n) => acc + (n - mean) ** 2, 0) / nums.length;
  return Math.sqrt(variance);
}

export function getScoreTier(score: number): ScoreTier {
  if (score >= 88) return 'exceptional';
  if (score >= 76) return 'sharp';
  if (score >= 62) return 'strong';
  if (score >= 46) return 'steady';
  return 'developing';
}

export function computeUpdatedBrainStreak(
  lastDate: string | null,
  currentStreak: number,
  todayKey: string,
): number {
  if (!lastDate) return 1;
  if (lastDate === todayKey) return Math.max(1, currentStreak);
  const prev = new Date(`${lastDate}T00:00:00Z`).getTime();
  const curr = new Date(`${todayKey}T00:00:00Z`).getTime();
  const diffDays = Math.round((curr - prev) / 86_400_000);
  return diffDays === 1 ? currentStreak + 1 : 1;
}

/**
 * Computes weighted Brain Power Index (0..100) across all completed domains.
 */
export function computeBrainPowerIndex(domains: Partial<Record<BrainDomain, DomainRecord>>): number {
  let weightedSum = 0;
  let weightTotal = 0;
  for (const meta of BRAIN_DOMAINS) {
    const rec = domains[meta.id];
    if (!rec) continue;
    weightedSum += rec.latestScore * meta.weight;
    weightTotal += meta.weight;
  }
  if (weightTotal === 0) return 0;
  return Math.round(clamp(weightedSum / weightTotal, 0, 100));
}

/**
 * Computes how complete and calibrated the cognitive assessment profile is (0..100%).
 * - Coverage (up to 88%): 11% per unique cognitive domain tested (8 * 11% = 88%).
 * - Calibration reliability (up to 12%): scales with repeated trials & multi-session consistency.
 */
export function computeProfileConfidence(domains: Partial<Record<BrainDomain, DomainRecord>>): {
  confidencePct: number;
  testedCount: number;
  calibratedDomains: number;
} {
  let testedCount = 0;
  let calibratedDomains = 0;
  let totalAttempts = 0;

  for (const meta of BRAIN_DOMAINS) {
    const rec = domains[meta.id];
    if (!rec) continue;
    testedCount += 1;
    totalAttempts += rec.attempts;
    if (rec.attempts >= 2) calibratedDomains += 1;
  }

  const coveragePct = testedCount * 11; // 88% when all 8 tests completed once
  const depthBonus = testedCount === 0
    ? 0
    : Math.min(12, Math.round(calibratedDomains * 1.5 + Math.max(0, totalAttempts - testedCount) * 0.75));
  const fullCoverageFloor = testedCount === BRAIN_DOMAINS.length ? Math.max(92, coveragePct + depthBonus) : coveragePct + depthBonus;

  return {
    confidencePct: Math.round(clamp(fullCoverageFloor, 0, 100)),
    testedCount,
    calibratedDomains,
  };
}

export function identifyExtremes(domains: Partial<Record<BrainDomain, DomainRecord>>): {
  strongest: BrainDomain | null;
  growth: BrainDomain | null;
} {
  const entries = BRAIN_DOMAINS
    .map((m) => domains[m.id])
    .filter((r): r is DomainRecord => Boolean(r));
  if (entries.length === 0) return { strongest: null, growth: null };
  const sorted = [...entries].sort((a, b) => b.latestScore - a.latestScore);
  return {
    strongest: sorted[0].domain,
    growth: sorted[sorted.length - 1].domain,
  };
}

export function classifyArchetypeKey(domains: Partial<Record<BrainDomain, DomainRecord>>): string {
  const entries = BRAIN_DOMAINS
    .map((m) => domains[m.id])
    .filter((r): r is DomainRecord => Boolean(r));
  if (entries.length < 2) return 'explorer';

  const avgScore = average(entries.map((e) => e.latestScore));
  const spread = Math.max(...entries.map((e) => e.latestScore)) - Math.min(...entries.map((e) => e.latestScore));
  if (spread <= 11 && avgScore >= 72) return 'polymath';

  const { strongest } = identifyExtremes(domains);
  switch (strongest) {
    case 'workingMemory':
    case 'visualMemory':
      return 'memoryArchitect';
    case 'focus':
    case 'flexibility':
      return 'focusSentinel';
    case 'reactionSpeed':
    case 'visualSearch':
      return 'neuralSprinter';
    case 'logicReasoning':
    case 'mentalFluency':
    default:
      return 'patternStrategist';
  }
}

function makeResultId(domain: BrainDomain): string {
  return `${domain}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeSpeedScore(avgLatencyMs: number, fastMs: number, slowMs: number): number {
  if (avgLatencyMs <= 0) return 50;
  const ratio = 1 - (avgLatencyMs - fastMs) / Math.max(1, slowMs - fastMs);
  return Math.round(clamp(ratio * 100, 10, 100));
}

/* ------------------------------------------------------------------ */
/*  Domain Scoring Evaluators (All 8 Cognitive Tests)                  */
/* ------------------------------------------------------------------ */

export function evaluateWorkingMemory(
  trials: TrialTelemetry[],
  maxForwardSpan: number,
  maxReverseSpan: number,
): DomainTestResult {
  const correctTrials = trials.filter((t) => t.correct);
  const accuracyPct = trials.length ? Math.round((correctTrials.length / trials.length) * 100) : 0;
  const avgLatencyMs = Math.round(average(trials.map((t) => t.latencyMs)));
  const spanScore = ((maxForwardSpan / 7) * 45) + ((maxReverseSpan / 6) * 55);
  const score = Math.round(clamp(spanScore * 0.68 + accuracyPct * 0.32, 12, 100));
  const reverseRetention = maxForwardSpan > 0 ? Math.min(1, maxReverseSpan / maxForwardSpan) : 0;

  return {
    id: makeResultId('workingMemory'),
    domain: 'workingMemory',
    timestamp: Date.now(),
    score,
    accuracyPct,
    avgLatencyMs,
    speedScore: normalizeSpeedScore(avgLatencyMs, 2400, 7500),
    headlineValue: `${maxForwardSpan}F / ${maxReverseSpan}R`,
    headlineValueBn: `সোজা ${maxForwardSpan} / উল্টো ${maxReverseSpan}`,
    trials,
    subMetrics: [
      {
        id: 'forward',
        labelEn: 'Forward Span',
        labelBn: 'সোজা স্প্যান',
        valueText: `${maxForwardSpan} digits`,
        valueTextBn: `${maxForwardSpan} অঙ্ক`,
        ratio: clamp(maxForwardSpan / 7, 0.1, 1),
        tone: maxForwardSpan >= 5 ? 'good' : 'accent',
      },
      {
        id: 'reverse',
        labelEn: 'Reverse Span',
        labelBn: 'উল্টো স্প্যান',
        valueText: `${maxReverseSpan} digits`,
        valueTextBn: `${maxReverseSpan} অঙ্ক`,
        ratio: clamp(maxReverseSpan / 6, 0.1, 1),
        tone: maxReverseSpan >= 4 ? 'good' : 'warn',
      },
      {
        id: 'retention',
        labelEn: 'Mental Reversal Retention',
        labelBn: 'উল্টো প্রক্রিয়াকরণ স্থায়িত্ব',
        valueText: `${Math.round(reverseRetention * 100)}%`,
        ratio: clamp(reverseRetention, 0.1, 1),
        tone: reverseRetention >= 0.75 ? 'good' : 'warn',
      },
    ],
    strengthKey: maxReverseSpan >= 4 ? 'wm_strong_reverse' : 'wm_steady_forward',
    tipKey: maxReverseSpan < maxForwardSpan - 1 ? 'wm_tip_chunking' : 'wm_tip_push',
  };
}

export function evaluateStroopFocus(trials: TrialTelemetry[]): DomainTestResult {
  const congruent = trials.filter((t) => t.condition === 'congruent');
  const incongruent = trials.filter((t) => t.condition === 'incongruent');
  const congRt = Math.round(average(congruent.map((t) => t.latencyMs)));
  const incongRt = Math.round(average(incongruent.map((t) => t.latencyMs)));
  const interferenceMs = Math.max(0, incongRt - congRt);

  const accuracyPct = trials.length
    ? Math.round((trials.filter((t) => t.correct).length / trials.length) * 100)
    : 0;
  const incongAcc = incongruent.length
    ? Math.round((incongruent.filter((t) => t.correct).length / incongruent.length) * 100)
    : accuracyPct;
  const avgLatencyMs = Math.round(average(trials.map((t) => t.latencyMs)));
  const speedPart = normalizeSpeedScore(avgLatencyMs, 550, 2100);
  const interferencePenalty = clamp(interferenceMs / 18, 0, 22);
  const score = Math.round(clamp(accuracyPct * 0.62 + speedPart * 0.38 - interferencePenalty * 0.35, 10, 100));

  return {
    id: makeResultId('focus'),
    domain: 'focus',
    timestamp: Date.now(),
    score,
    accuracyPct,
    avgLatencyMs,
    speedScore: speedPart,
    headlineValue: `${accuracyPct}% · +${interferenceMs}ms`,
    trials,
    subMetrics: [
      {
        id: 'incong-acc',
        labelEn: 'Conflict Accuracy',
        labelBn: 'বিভ্রান্তি জয়ে নির্ভুলতা',
        valueText: `${incongAcc}%`,
        ratio: clamp(incongAcc / 100, 0.05, 1),
        tone: incongAcc >= 85 ? 'good' : incongAcc >= 65 ? 'warn' : 'bad',
      },
      {
        id: 'cong-rt',
        labelEn: 'Matched Speed',
        labelBn: 'সাধারণ গতি',
        valueText: `${congRt} ms`,
        ratio: clamp(1 - congRt / 2200, 0.1, 1),
        tone: 'accent',
      },
      {
        id: 'interference',
        labelEn: 'Stroop Interference Cost',
        labelBn: 'স্ট্রুপ বিলম্ব খরচ',
        valueText: `+${interferenceMs} ms`,
        ratio: clamp(1 - interferenceMs / 650, 0.1, 1),
        tone: interferenceMs <= 160 ? 'good' : interferenceMs <= 300 ? 'warn' : 'bad',
      },
    ],
    strengthKey: incongAcc >= 85 ? 'focus_high_control' : 'focus_fast_base',
    tipKey: interferenceMs > 220 ? 'focus_tip_pause' : 'focus_tip_pace',
  };
}

export function evaluateVisualMemory(trials: TrialTelemetry[], maxGridSize: number, perfectLevels: number): DomainTestResult {
  const accuracyPct = trials.length ? Math.round((trials.filter((t) => t.correct).length / trials.length) * 100) : 0;
  const avgLatencyMs = Math.round(average(trials.map((t) => t.latencyMs)));
  const avgItemAccuracy = average(trials.map((t) => t.scoreContribution));
  const speedPart = normalizeSpeedScore(avgLatencyMs, 2000, 7500);
  const score = Math.round(clamp(avgItemAccuracy * 0.72 + speedPart * 0.15 + (perfectLevels / Math.max(1, trials.length)) * 13, 12, 100));

  return {
    id: makeResultId('visualMemory'),
    domain: 'visualMemory',
    timestamp: Date.now(),
    score,
    accuracyPct,
    avgLatencyMs,
    speedScore: speedPart,
    headlineValue: `${maxGridSize}×${maxGridSize} Grid`,
    headlineValueBn: `${maxGridSize}×${maxGridSize} গ্রিড`,
    trials,
    subMetrics: [
      {
        id: 'tile-precision',
        labelEn: 'Tile Precision',
        labelBn: 'সঠিক ঘর চিহ্নিতকরণ',
        valueText: `${Math.round(avgItemAccuracy)}%`,
        ratio: clamp(avgItemAccuracy / 100, 0.1, 1),
        tone: avgItemAccuracy >= 82 ? 'good' : 'warn',
      },
      {
        id: 'perfect-grids',
        labelEn: 'Flawless Grids',
        labelBn: 'নিখুঁত গ্রিড সংখ্যা',
        valueText: `${perfectLevels}/${trials.length}`,
        ratio: clamp(perfectLevels / Math.max(1, trials.length), 0.1, 1),
        tone: perfectLevels >= 4 ? 'good' : 'accent',
      },
      {
        id: 'recall-speed',
        labelEn: 'Spatial Recall Speed',
        labelBn: 'নকশা পুনরুদ্ধারের গতি',
        valueText: `${(avgLatencyMs / 1000).toFixed(1)} s`,
        valueTextBn: `${(avgLatencyMs / 1000).toFixed(1)} সে.`,
        ratio: clamp(speedPart / 100, 0.1, 1),
        tone: 'accent',
      },
    ],
    strengthKey: perfectLevels >= 4 ? 'vis_sharp_map' : 'vis_steady_scan',
    tipKey: avgItemAccuracy < 75 ? 'vis_tip_shape' : 'vis_tip_speed',
  };
}

export function evaluateReactionSpeed(trials: TrialTelemetry[], falseStarts: number): DomainTestResult {
  const goTrials = trials.filter((t) => t.condition === 'go' && t.correct);
  const noGoTrials = trials.filter((t) => t.condition === 'nogo');
  const goRts = goTrials.map((t) => t.latencyMs);
  const medRt = Math.round(median(goRts));
  const bestRt = goRts.length ? Math.round(Math.min(...goRts)) : 0;
  const rtSpread = Math.round(stdDev(goRts));
  const noGoPass = noGoTrials.length
    ? Math.round((noGoTrials.filter((t) => t.correct).length / noGoTrials.length) * 100)
    : 100;
  const accuracyPct = trials.length ? Math.round((trials.filter((t) => t.correct).length / trials.length) * 100) : 0;
  const speedPart = medRt > 0 ? normalizeSpeedScore(medRt, 200, 620) : 20;
  const consistencyScore = Math.round(clamp(100 - rtSpread * 0.45, 25, 100));
  const score = Math.round(clamp(speedPart * 0.52 + consistencyScore * 0.24 + noGoPass * 0.24 - falseStarts * 4, 10, 100));

  return {
    id: makeResultId('reactionSpeed'),
    domain: 'reactionSpeed',
    timestamp: Date.now(),
    score,
    accuracyPct,
    avgLatencyMs: medRt || 900,
    speedScore: speedPart,
    headlineValue: medRt ? `${medRt} ms` : '—',
    trials,
    subMetrics: [
      {
        id: 'median-rt',
        labelEn: 'Median Reaction Time',
        labelBn: 'মিডিয়ান রিয়েকশন টাইম',
        valueText: `${medRt || 0} ms`,
        comparisonText: bestRt ? `Best ${bestRt} ms` : undefined,
        comparisonTextBn: bestRt ? `সেরা ${bestRt} ms` : undefined,
        ratio: clamp(speedPart / 100, 0.1, 1),
        tone: medRt <= 310 ? 'good' : medRt <= 430 ? 'accent' : 'warn',
      },
      {
        id: 'consistency',
        labelEn: 'Neural Consistency',
        labelBn: 'ধারাবাহিকতা',
        valueText: `${consistencyScore}%`,
        comparisonText: `±${rtSpread} ms`,
        ratio: clamp(consistencyScore / 100, 0.1, 1),
        tone: consistencyScore >= 75 ? 'good' : 'warn',
      },
      {
        id: 'trap-guard',
        labelEn: 'No-Go Trap Control',
        labelBn: 'ভুল সংকেত নিয়ন্ত্রণ',
        valueText: `${noGoPass}%`,
        ratio: clamp(noGoPass / 100, 0.1, 1),
        tone: noGoPass >= 80 ? 'good' : 'bad',
      },
    ],
    strengthKey: medRt <= 310 ? 'rt_lightning' : 'rt_disciplined',
    tipKey: noGoPass < 80 || falseStarts > 1 ? 'rt_tip_control' : 'rt_tip_focus',
  };
}

export function evaluateSimpleTimedDomain(
  domain: 'logicReasoning' | 'visualSearch' | 'mentalFluency',
  trials: TrialTelemetry[],
  fastMs: number,
  slowMs: number,
): DomainTestResult {
  const accuracyPct = trials.length ? Math.round((trials.filter((t) => t.correct).length / trials.length) * 100) : 0;
  const avgLatencyMs = Math.round(average(trials.map((t) => t.latencyMs)));
  const speedPart = normalizeSpeedScore(avgLatencyMs, fastMs, slowMs);

  const half = Math.max(1, Math.floor(trials.length / 2));
  const firstHalfAcc = Math.round(average(trials.slice(0, half).map((t) => (t.correct ? 100 : 0))));
  const secondHalfAcc = Math.round(average(trials.slice(half).map((t) => (t.correct ? 100 : 0))));
  const staminaRatio = clamp(secondHalfAcc / 100, 0.1, 1);

  const score = Math.round(clamp(accuracyPct * 0.68 + speedPart * 0.32, 10, 100));
  const itemsPerSec = avgLatencyMs > 0 ? (1000 / avgLatencyMs).toFixed(2) : '0';

  return {
    id: makeResultId(domain),
    domain,
    timestamp: Date.now(),
    score,
    accuracyPct,
    avgLatencyMs,
    speedScore: speedPart,
    headlineValue: domain === 'visualSearch' ? `${itemsPerSec}/s · ${accuracyPct}%` : `${accuracyPct}%`,
    headlineValueBn: domain === 'visualSearch' ? `${itemsPerSec}/সে. · ${accuracyPct}%` : `${accuracyPct}%`,
    trials,
    subMetrics: [
      {
        id: 'accuracy',
        labelEn: 'Overall Accuracy',
        labelBn: 'মোট নির্ভুলতা',
        valueText: `${accuracyPct}%`,
        ratio: clamp(accuracyPct / 100, 0.08, 1),
        tone: accuracyPct >= 80 ? 'good' : accuracyPct >= 60 ? 'warn' : 'bad',
      },
      {
        id: 'pace',
        labelEn: 'Average Pace',
        labelBn: 'গড় সমাধান সময়',
        valueText: `${(avgLatencyMs / 1000).toFixed(1)} s`,
        valueTextBn: `${(avgLatencyMs / 1000).toFixed(1)} সে.`,
        ratio: clamp(speedPart / 100, 0.1, 1),
        tone: speedPart >= 70 ? 'good' : 'accent',
      },
      {
        id: 'stamina',
        labelEn: 'Late-Round Stamina',
        labelBn: 'শেষার্ধের স্থায়িত্ব',
        valueText: `${secondHalfAcc}%`,
        comparisonText: `Early ${firstHalfAcc}%`,
        comparisonTextBn: `প্রথমার্ধ ${firstHalfAcc}%`,
        ratio: staminaRatio,
        tone: secondHalfAcc >= firstHalfAcc - 5 ? 'good' : 'warn',
      },
    ],
    strengthKey: accuracyPct >= 80 ? `${domain}_sharp` : `${domain}_fast`,
    tipKey: secondHalfAcc < firstHalfAcc - 12 ? `${domain}_tip_stamina` : `${domain}_tip_precision`,
  };
}

export function evaluateTaskSwitching(trials: TrialTelemetry[]): DomainTestResult {
  const repeatTrials = trials.filter((t) => t.condition === 'repeat');
  const switchTrials = trials.filter((t) => t.condition === 'switch');
  const repeatRt = Math.round(average(repeatTrials.map((t) => t.latencyMs)));
  const switchRt = Math.round(average(switchTrials.map((t) => t.latencyMs)));
  const switchCostMs = Math.max(0, switchRt - repeatRt);

  const accuracyPct = trials.length ? Math.round((trials.filter((t) => t.correct).length / trials.length) * 100) : 0;
  const switchAcc = switchTrials.length
    ? Math.round((switchTrials.filter((t) => t.correct).length / switchTrials.length) * 100)
    : accuracyPct;
  const avgLatencyMs = Math.round(average(trials.map((t) => t.latencyMs)));
  const speedPart = normalizeSpeedScore(avgLatencyMs, 650, 2400);
  const switchPenalty = clamp(switchCostMs / 25, 0, 18);
  const score = Math.round(clamp(accuracyPct * 0.62 + speedPart * 0.38 - switchPenalty * 0.4, 10, 100));

  return {
    id: makeResultId('flexibility'),
    domain: 'flexibility',
    timestamp: Date.now(),
    score,
    accuracyPct,
    avgLatencyMs,
    speedScore: speedPart,
    headlineValue: `${switchAcc}% · +${switchCostMs}ms`,
    trials,
    subMetrics: [
      {
        id: 'switch-acc',
        labelEn: 'Rule-Switch Accuracy',
        labelBn: 'নিয়ম বদলে নির্ভুলতা',
        valueText: `${switchAcc}%`,
        ratio: clamp(switchAcc / 100, 0.1, 1),
        tone: switchAcc >= 80 ? 'good' : 'warn',
      },
      {
        id: 'repeat-rt',
        labelEn: 'Steady Rule Speed',
        labelBn: 'একই নিয়মে গতি',
        valueText: `${repeatRt} ms`,
        ratio: clamp(1 - repeatRt / 2400, 0.1, 1),
        tone: 'accent',
      },
      {
        id: 'switch-cost',
        labelEn: 'Switch Cost Delay',
        labelBn: 'সুইচিং খরচ',
        valueText: `+${switchCostMs} ms`,
        ratio: clamp(1 - switchCostMs / 750, 0.1, 1),
        tone: switchCostMs <= 200 ? 'good' : switchCostMs <= 380 ? 'warn' : 'bad',
      },
    ],
    strengthKey: switchCostMs <= 220 ? 'flex_agile' : 'flex_accurate',
    tipKey: switchCostMs > 260 ? 'flex_tip_cue' : 'flex_tip_speed',
  };
}
