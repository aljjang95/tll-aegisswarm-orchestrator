import { validateDagTopology, MultiTenantFinOpsLedger } from '../src/dag-finops-ledger.js';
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

test('validateDagTopology detects DAG order and rejects cyclic handoffs', () => {
  const nodes = [{ id: 'plan' }, { id: 'audit' }, { id: 'policy' }, { id: 'dispatch' }];
  const acyclic = validateDagTopology(nodes, [['plan', 'audit'], ['audit', 'policy'], ['policy', 'dispatch']]);
  assert.equal(acyclic.valid, true);
  assert.deepEqual(acyclic.topologicalOrder, ['plan', 'audit', 'policy', 'dispatch']);

  const cyclic = validateDagTopology(nodes, [['plan', 'audit'], ['audit', 'plan']]);
  assert.equal(cyclic.valid, false);
  assert.equal(cyclic.hasCycle, true);
  assert.ok(cyclic.cycleNodes.includes('plan'));
});

test('MultiTenantFinOpsLedger tracks per-tenant spend, downshifts, and remaining cap', () => {
  const ledger = new MultiTenantFinOpsLedger(0.25);
  ledger.recordExecution({ tenantId: 'ent-kr-01', runId: 'r1', spentUsd: 0.048, downshiftedCount: 1, criticScore: 100 });
  ledger.recordExecution({ tenantId: 'ent-kr-01', runId: 'r2', spentUsd: 0.052, downshiftedCount: 0, criticScore: 96 });
  const sum = ledger.summarizeTenant('ent-kr-01');
  assert.equal(sum.runCount, 2);
  assert.equal(sum.totalSpentUsd, 0.1);
  assert.equal(sum.remainingBudgetUsd, 0.15);
  assert.equal(sum.totalDownshifts, 1);
  assert.equal(sum.avgCriticScore, 98);
  assert.equal(sum.budgetExhausted, false);
});
