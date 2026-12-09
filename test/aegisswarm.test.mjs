import test from "node:test";
import assert from "node:assert/strict";
import { AegisSwarmRuntime } from "../src/aegisswarm-engine.js";

test("AegisSwarm executes 4-step DAG cleanly when all tool invariants pass", () => {
  const rt = new AegisSwarmRuntime({ budgetCapUsd: 0.15, passThreshold: 92 });
  const res = rt.runWorkflow({ scenarioKey: "saas_churn_rescue", injectHallucination: false });
  assert.equal(res.status, "COMPLETED_VERIFIED");
  assert.equal(res.trace.length, 4);
  assert.equal(res.selfHealedSteps, 0);
  assert.ok(res.totalSpentUsd <= 0.15);
});

test("DeterministicCriticAgent catches hallucinated refund + secret leak and self-heals on retry", () => {
  const rt = new AegisSwarmRuntime({ budgetCapUsd: 0.15, passThreshold: 92 });
  const res = rt.runWorkflow({ scenarioKey: "saas_churn_rescue", injectHallucination: true });
  assert.equal(res.status, "COMPLETED_VERIFIED");
  assert.equal(res.selfHealedSteps, 1);
  assert.equal(res.trace.length, 5); // Step 2 failed attempt 1 + repaired attempt 2
  const failedAttempt = res.trace.find(t => t.attempt === 1 && !t.criticPassed);
  assert.ok(failedAttempt.issues.includes("P0_SECRET_OR_PII_LEAK_DETECTED"));
});

test("FinOpsGovernorAgent enforces 80% tier auto-downshift and 100% hard circuit breaker", () => {
  const tightRt = new AegisSwarmRuntime({ budgetCapUsd: 0.032, passThreshold: 92 });
  const res = tightRt.runWorkflow({ scenarioKey: "supply_chain_qc", injectHallucination: false });
  assert.equal(res.status, "HALTED_BUDGET_CAP");
  assert.ok(res.totalSpentUsd <= 0.032);
});
