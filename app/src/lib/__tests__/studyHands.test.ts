import { it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { assessHandReplayability, buildReplayFrameSafe } from "../poker/handReplay.ts";

it("reproduz as cinco mãos da WSOP sem antecipar as cartas ou deixar de pagar o pote", () => {
  const hands = JSON.parse(readFileSync("src/data/studyHands/hands.json", "utf8"));
  assert.equal(hands.length, 5);
  const ids = new Set();
  for (const record of hands) {
    assert.match(record.sourceUrl, /^https:\/\/github\.com\/uoftcprg\/phh-dataset\/blob\/[a-f0-9]+\/data\/wsop\/2023\/43\/5\//);
    const checked = assessHandReplayability(record.hand);
    assert.ok(checked.ok);
    const { hand } = checked;
    ids.add(hand.recordId);
    assert.equal(hand.players.length, 5);
    assert.equal(hand.amountPolicy.decimalPlaces, 0);
    assert.ok(hand.players.every(p => p.name.status === "MISSING"));
    assert.deepEqual(hand.players.map(p => p.position.status === "MISSING" ? null : p.position.value), ["SB", "BB", "OTHER", "OTHER", "BTN"]);
    for (let i = 0; i <= hand.events.length; i++) {
      const result = buildReplayFrameSafe(hand, i, { kind: "public" });
      assert.ok(result.ok);
      const { frame } = result;
      frame.visibleCards.forEach((cards, player) => {
        if (!frame.publicCards[player]) assert.ok(cards.every(card => card === null));
      });
      if (frame.atEnd) {
        assert.ok(frame.completed);
        assert.ok(frame.awardsAtoms.some(value => BigInt(value) > 0n));
        assert.equal(frame.snapshot.potAtoms, "0");
      }
    }
  }
  assert.equal(ids.size, hands.length);
});
