import assert from "node:assert/strict";
import test from "node:test";
import { computeMixedAdherenceStats, type MixedAttemptRecord } from "../poker/drillEvaluator.ts";

function attempt(chosenAction: string, targetDistribution: Record<string, number>): MixedAttemptRecord {
  return { spotId: "btn", hand: "AJs", chosenAction, targetDistribution, timestamp: 1, evLoss: null };
}

test("Aderência aceita exatamente os limites de arredondamento sem normalizar os alvos", () => {
  for (const call of [0.498, 0.502]) {
    const result = computeMixedAdherenceStats([attempt("Call", { Call: call, Fold: 0.5 })]);
    assert.equal(result.reliableAttempts, 1);
    assert.equal(result.hasIncompleteData, false);
    assert.equal(result.targetDistribution.Call, call);
  }
});

test("Aderência exclui valores além da tolerância em ambos os sentidos", () => {
  const result = computeMixedAdherenceStats([
    attempt("Fold", { Call: 0.497999, Fold: 0.5 }),
    attempt("Fold", { Call: 0.502001, Fold: 0.5 }),
    attempt("Call", { Call: 0.8, Fold: 0.2 }),
  ]);
  assert.equal(result.incompleteExcludedAttempts, 2);
  assert.equal(result.adherencePct, 80);
  assert.deepEqual(result.observedDistribution, { Call: 1 });
});

test("Aderência mantém alvos distintos mesmo quando arredondados para o mesmo valor na tela", () => {
  const a = attempt("Call", { Call: 0.50001, Fold: 0.49999 });
  const b = attempt("Fold", { Call: 0.49999, Fold: 0.50001 });
  for (const attempts of [[a, b], [b, a]]) {
    const result = computeMixedAdherenceStats(attempts);
    assert.equal(result.adherencePct, 50);
    assert.equal(result.groupsCount, 2);
  }
});

test("Aderência reúne o mesmo alvo com ações reordenadas e zeros omitidos", () => {
  const result = computeMixedAdherenceStats([
    attempt("Call", { Call: 0.5, Fold: 0.5, Raise: 0 }),
    attempt("Fold", { Fold: 0.5, Call: 0.5 }),
  ]);
  assert.equal(result.groupsCount, 1);
  assert.equal(result.adherencePct, 100);
});
