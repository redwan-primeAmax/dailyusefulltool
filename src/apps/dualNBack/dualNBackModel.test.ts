import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLiveSummary,
  computeUpdatedStreak,
  generateSequence,
  summarizeSession,
  type NBackTrial,
  type TrialResponse,
} from './dualNBackModel';

function seededRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test('generateSequence creates exact trial count and accurate N-back match flags', () => {
  for (const n of [1, 2, 3, 4]) {
    const seq = generateSequence(n, 20, seededRng(42 + n));
    assert.equal(seq.length, 20);
    for (let i = 0; i < seq.length; i++) {
      assert.ok(seq[i].position >= 0 && seq[i].position <= 8);
      if (i < n) {
        assert.equal(seq[i].isPosMatch, false);
        assert.equal(seq[i].isAudioMatch, false);
      } else {
        assert.equal(seq[i].isPosMatch, seq[i].position === seq[i - n].position);
        assert.equal(seq[i].isAudioMatch, seq[i].letter === seq[i - n].letter);
      }
    }
  }
});

test('summarizeSession scores perfect play at 100% and penalizes false alarms and misses', () => {
  const seq = generateSequence(2, 20, seededRng(99));
  const perfectResponses: TrialResponse[] = seq.map((t) => ({
    posPressed: t.isPosMatch,
    audioPressed: t.isAudioMatch,
  }));

  const perfect = summarizeSession(seq, perfectResponses, 2, 'dual');
  assert.equal(perfect.combinedAccuracy, 100);
  assert.equal(perfect.position.falseAlarms, 0);
  assert.equal(perfect.position.misses, 0);
  assert.equal(perfect.recommendLevelUp, true);

  const emptyResponses: TrialResponse[] = seq.map(() => ({ posPressed: false, audioPressed: false }));
  const missed = summarizeSession(seq, emptyResponses, 2, 'dual');
  assert.equal(missed.position.hits, 0);
  assert.ok(missed.combinedAccuracy < 50);
  assert.equal(missed.recommendLevelDown, true);
});

test('computeLiveSummary tracks live accuracy accurately and matches final summary', () => {
  const trials: NBackTrial[] = [
    { index: 0, position: 0, letter: 'C', isPosMatch: false, isAudioMatch: false },
    { index: 1, position: 0, letter: 'H', isPosMatch: true, isAudioMatch: false },
    { index: 2, position: 4, letter: 'H', isPosMatch: false, isAudioMatch: true },
  ];
  const responses: TrialResponse[] = [
    { posPressed: false, audioPressed: false },
    { posPressed: false, audioPressed: false },
    { posPressed: false, audioPressed: false },
  ];

  // Warmup starts at 100%
  assert.equal(computeLiveSummary(trials, responses, 0, 1, 'dual').accuracy, 100);

  // Active trial 1 before user presses is still 100%
  assert.equal(computeLiveSummary(trials, responses, 1, 1, 'dual').accuracy, 100);

  // User presses Position (hit) & false-taps Audio -> pos 100%, audio 0%, combined 50%
  responses[1] = { posPressed: true, audioPressed: true };
  const liveMid = computeLiveSummary(trials, responses, 1, 1, 'dual');
  assert.equal(liveMid.posAccuracy, 100);
  assert.equal(liveMid.audioAccuracy, 0);
  assert.equal(liveMid.accuracy, 50);

  // Advance to trial 2, user hits Audio -> pos 100%, audio 50%, combined 75%
  responses[2] = { posPressed: false, audioPressed: true };
  const liveLate = computeLiveSummary(trials, responses, 2, 1, 'dual');
  assert.equal(liveLate.posAccuracy, 100);
  assert.equal(liveLate.audioAccuracy, 50);
  assert.equal(liveLate.accuracy, 75);

  // At round end, live summary equals final summary
  const atEnd = computeLiveSummary(trials, responses, trials.length, 1, 'dual');
  const finalSummary = summarizeSession(trials, responses, 1, 'dual');
  assert.equal(atEnd.accuracy, finalSummary.combinedAccuracy);
});

test('computeUpdatedStreak increments across consecutive days and resets on gaps', () => {
  const day1 = computeUpdatedStreak(0, 0, null, '2026-11-28');
  assert.equal(day1.streak, 1);
  assert.equal(day1.bestStreak, 1);

  const sameDay = computeUpdatedStreak(day1.streak, day1.bestStreak, day1.lastPlayedDate, '2026-11-28');
  assert.equal(sameDay.streak, 1);

  const day2 = computeUpdatedStreak(sameDay.streak, sameDay.bestStreak, sameDay.lastPlayedDate, '2026-11-29');
  assert.equal(day2.streak, 2);
  assert.equal(day2.bestStreak, 2);

  const gap = computeUpdatedStreak(day2.streak, day2.bestStreak, day2.lastPlayedDate, '2026-12-03');
  assert.equal(gap.streak, 1);
  assert.equal(gap.bestStreak, 2);
});
