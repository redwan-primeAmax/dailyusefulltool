import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BRAIN_DOMAINS,
  classifyArchetypeKey,
  computeBrainPowerIndex,
  computeProfileConfidence,
  evaluateReactionSpeed,
  evaluateStroopFocus,
  evaluateTaskSwitching,
  evaluateWorkingMemory,
  type BrainDomain,
  type DomainRecord,
} from './brainPowerModel';
import {
  generateLogicQuestions,
  generateMatrixRounds,
  generateMemoryRounds,
  generateMentalMathDeck,
  generateSpeedTrials,
  generateStroopTrials,
  generateSwitchTrials,
  generateTrailBoards,
} from './brainPowerGenerators';
import {
  buildAreaSvgPath,
  buildSmoothSvgPath,
  findNearestPointIndex,
  mapSeriesToPlotPoints,
  polarPoint,
} from './charts/svgChartMath';

test('all 8 cognitive trial generators produce non-empty valid trials', () => {
  assert.equal(generateMemoryRounds().length, 7);
  assert.equal(generateStroopTrials(14).length, 14);
  assert.equal(generateMatrixRounds().length, 6);
  assert.equal(generateSpeedTrials(10).length, 10);
  assert.equal(generateLogicQuestions(8).length, 8);
  assert.equal(generateSwitchTrials(14).length, 14);
  assert.equal(generateTrailBoards().length, 2);
  assert.equal(generateMentalMathDeck(10).length, 10);
});

test('scoring evaluators compute bounded 0-100 scores and sub-skill breakdowns', () => {
  const wm = evaluateWorkingMemory(
    [
      { index: 0, label: '3d Fwd', condition: 'forward', correct: true, latencyMs: 1800, scoreContribution: 100 },
      { index: 1, label: '4d Rev', condition: 'reverse', correct: true, latencyMs: 2600, scoreContribution: 100 },
    ],
    6,
    5,
  );
  assert.ok(wm.score >= 70 && wm.score <= 100);
  assert.equal(wm.subMetrics.length, 3);

  const stroop = evaluateStroopFocus([
    { index: 0, label: 'RED', condition: 'congruent', correct: true, latencyMs: 520, scoreContribution: 100 },
    { index: 1, label: 'BLUE', condition: 'incongruent', correct: true, latencyMs: 740, scoreContribution: 100 },
  ]);
  assert.equal(stroop.accuracyPct, 100);
  assert.equal(stroop.subMetrics[2].valueText, '+220 ms');

  const rt = evaluateReactionSpeed(
    [
      { index: 0, label: 'Go 240ms', condition: 'go', correct: true, latencyMs: 240, scoreContribution: 100 },
      { index: 1, label: 'No-Go Held', condition: 'nogo', correct: true, latencyMs: 950, scoreContribution: 100 },
    ],
    0,
  );
  assert.ok(rt.score >= 80);

  const sw = evaluateTaskSwitching([
    { index: 0, label: '42', condition: 'repeat', correct: true, latencyMs: 650, scoreContribution: 100 },
    { index: 1, label: '73', condition: 'switch', correct: true, latencyMs: 850, scoreContribution: 100 },
  ]);
  assert.equal(sw.subMetrics[2].valueText, '+200 ms');
});

test('profile confidence scales from 0% to 100% across 8 domains & calibration', () => {
  assert.equal(computeProfileConfidence({}).confidencePct, 0);

  const partial: Partial<Record<BrainDomain, DomainRecord>> = {};
  for (let i = 0; i < 4; i++) {
    const id = BRAIN_DOMAINS[i].id;
    const res = evaluateStroopFocus([
      { index: 0, label: 'RED', condition: 'congruent', correct: true, latencyMs: 600, scoreContribution: 100 },
    ]);
    partial[id] = {
      domain: id,
      latestScore: 80,
      bestScore: 80,
      attempts: 1,
      lastUpdated: 1,
      lastResult: res,
    };
  }
  assert.equal(computeProfileConfidence(partial).confidencePct, 44);
  assert.equal(computeBrainPowerIndex(partial), 80);

  const full: Partial<Record<BrainDomain, DomainRecord>> = {};
  for (const meta of BRAIN_DOMAINS) {
    const res = evaluateStroopFocus([
      { index: 0, label: 'RED', condition: 'congruent', correct: true, latencyMs: 600, scoreContribution: 100 },
    ]);
    full[meta.id] = {
      domain: meta.id,
      latestScore: 85,
      bestScore: 85,
      attempts: 2,
      lastUpdated: 1,
      lastResult: res,
    };
  }
  assert.equal(computeProfileConfidence(full).confidencePct, 100);
  assert.equal(classifyArchetypeKey(full), 'polymath');
});

test('custom SVG chart math projects polar vertices, curves, and scrub points accurately', () => {
  const top = polarPoint(100, 100, 50, 0, 8);
  assert.equal(top.x, 100);
  assert.equal(top.y, 50);

  const mapped = mapSeriesToPlotPoints([100, 200, 300], 20, 20, 10, 20, 240, 130, 0, 400);
  assert.equal(mapped.points.length, 3);
  assert.ok(buildSmoothSvgPath(mapped.points).startsWith('M '));
  assert.ok(buildAreaSvgPath(mapped.points, mapped.baselineY).endsWith(' Z'));
  assert.equal(findNearestPointIndex(mapped.points[1].x + 2, mapped.points), 1);
});
