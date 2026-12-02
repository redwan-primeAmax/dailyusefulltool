import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  countAdditionCarries,
  countSubtractionBorrows,
  generateChoices,
  generatePracticeDeck,
  generateQuestionForOp,
  hasBorrowAcrossZero,
  isAnswerCorrect,
} from './mathPracticeModel';
import {
  DEFAULT_MATH_PRACTICE,
  OP_LIST,
  type MathComplexity,
  type OpConfig,
} from './mathPracticeTypes';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('Math Practice complexity & generators', () => {
  it('computes carries, borrows, and borrow-across-zero accurately', () => {
    assert.equal(countAdditionCarries(10, 20), 0);
    assert.equal(countAdditionCarries(24, 35), 0);
    assert.equal(countAdditionCarries(78, 89), 2);
    assert.equal(countAdditionCarries(798, 869), 3);

    assert.equal(countSubtractionBorrows(80, 30), 0);
    assert.equal(countSubtractionBorrows(93, 47), 1);
    assert.equal(countSubtractionBorrows(904, 568), 2);
    assert.equal(hasBorrowAcrossZero(904, 568), true);
    assert.equal(hasBorrowAcrossZero(864, 521), false);
  });

  it('respects digit counts and carry complexity for Easy vs Hard vs Extreme addition', () => {
    const rng = mulberry32(42);
    const easyCfg: OpConfig = { enabled: true, digitsA: 2, digitsB: 2, complexity: 'easy' };
    const hardCfg: OpConfig = { enabled: true, digitsA: 2, digitsB: 2, complexity: 'hard' };
    const extremeCfg: OpConfig = { enabled: true, digitsA: 3, digitsB: 3, complexity: 'extreme' };

    for (let i = 0; i < 20; i++) {
      const qEasy = generateQuestionForOp('addition', easyCfg, false, i, rng);
      const [aStr, bStr] = qEasy.expression.split(' + ');
      const a = Number(aStr);
      const b = Number(bStr);
      assert.equal(aStr.length, 2);
      assert.equal(bStr.length, 2);
      assert.equal(a + b, qEasy.answer);
      assert.equal(countAdditionCarries(a, b), 0, `Easy ${qEasy.expression} should have 0 carries`);
    }

    let hardCarrySum = 0;
    for (let i = 0; i < 20; i++) {
      const qHard = generateQuestionForOp('addition', hardCfg, false, i, rng);
      const [aStr, bStr] = qHard.expression.split(' + ');
      const a = Number(aStr);
      const b = Number(bStr);
      assert.equal(aStr.length, 2);
      assert.equal(bStr.length, 2);
      assert.equal(a + b, qHard.answer);
      hardCarrySum += countAdditionCarries(a, b);
    }
    assert.ok(hardCarrySum >= 36, `Expected high carries on Hard 2+2 addition, got ${hardCarrySum}/40`);

    let extremeCarrySum = 0;
    for (let i = 0; i < 15; i++) {
      const qExt = generateQuestionForOp('addition', extremeCfg, false, i, rng);
      const [aStr, bStr] = qExt.expression.split(' + ');
      const a = Number(aStr);
      const b = Number(bStr);
      assert.equal(aStr.length, 3);
      assert.equal(bStr.length, 3);
      assert.equal(a + b, qExt.answer);
      extremeCarrySum += countAdditionCarries(a, b);
    }
    assert.ok(extremeCarrySum >= 42, `Expected chained carries on Extreme 3+3, got ${extremeCarrySum}/45`);
  });

  it('generates valid finite problems for every operation and every complexity', () => {
    const rng = mulberry32(99);
    const complexities: MathComplexity[] = ['easy', 'medium', 'hard', 'extreme'];

    for (const meta of OP_LIST) {
      for (const complexity of complexities) {
        const cfg: OpConfig = {
          enabled: true,
          digitsA: meta.digitsAOptions[meta.digitsAOptions.length > 1 ? 1 : 0],
          digitsB: meta.digitsBOptions[0],
          complexity,
        };
        const q = generateQuestionForOp(meta.id, cfg, false, 0, rng);
        assert.ok(q.expression.length >= 2, `${meta.id}/${complexity} empty expression`);
        assert.ok(Number.isFinite(q.answer), `${meta.id}/${complexity} non-finite answer`);
        assert.equal(isAnswerCorrect(String(q.answer), q.answer), true);
      }
    }
  });

  it('generates 4 unique choices containing the exact answer', () => {
    const rng = mulberry32(7);
    for (const ans of [0, 12, 167, 51.8, -14]) {
      const choices = generateChoices(ans, !Number.isInteger(ans), rng);
      assert.equal(choices.length, 4);
      assert.equal(new Set(choices).size, 4);
      assert.ok(choices.includes(ans));
    }
  });

  it('builds a full deck of requested size across enabled operations', () => {
    const rng = mulberry32(123);
    const deck = generatePracticeDeck({ ...DEFAULT_MATH_PRACTICE, questionCount: 15 }, rng);
    assert.equal(deck.length, 15);
    assert.ok(deck.every((q) => ['addition', 'subtraction', 'multiplication'].includes(q.op)));
  });
});
