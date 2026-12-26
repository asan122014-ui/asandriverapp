import test from "node:test";
import assert from "node:assert/strict";
import { signupHistoryStep, signupHistoryState, canAdvanceSignup } from "./signupFlow.js";

test("signup creates exactly one consecutive history entry per step", () => {
  let step = 0;
  const flow = "draft";
  const history = [null];
  for (let i = 1; i <= 7; i++) {
    assert.equal(canAdvanceSignup(step, i), true);
    history.push(signupHistoryState(flow, i));
    step = signupHistoryStep(history.at(-1), flow);
    assert.equal(step, i);
    assert.equal(canAdvanceSignup(step, i), false);
  }
  for (let i = 7; i >= 1; i--) {
    assert.equal(signupHistoryStep(history.pop(), flow), i);
    assert.equal(signupHistoryStep(history.at(-1), flow), i - 1);
  }
});
test("reload or stale history cannot reopen registration at a later step", () => {
  assert.equal(signupHistoryStep(signupHistoryState("old", 6), "new"), 0);
  assert.equal(signupHistoryStep({ captainSignup: { flow: "new", step: 8 } }, "new"), 0);
  assert.equal(signupHistoryStep(null, "new"), 0);
  assert.equal(canAdvanceSignup(1, 3), false);
  assert.equal(canAdvanceSignup(7, 8), false);
});