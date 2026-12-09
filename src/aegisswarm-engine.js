/**
 * AegisSwarm — Multi-Agent Orchestration, Tool-Augmented Critic Loop & FinOps Runtime
 * Built December 2026 for Zyrelyx Global AI Hackathon (MIT License)
 */

export const SCENARIOS = {
  saas_churn_rescue: {
    id: "saas_churn_rescue",
    title: "Autonomous B2B SaaS Churn Rescue & SLA Credit Workflow",
    goal: "Detect enterprise P95 latency breach, compute exact SLA credit within policy cap, screen outbound copy for compliance, and stage retention offer.",
    steps: [
      { id: "step_telemetry", tool: "sla_anomaly_detector", estCostUsd: 0.012, tier: "fast-nano" },
      { id: "step_credit_calc", tool: "sql_revenue_audit", estCostUsd: 0.018, tier: "reasoning-pro" },
      { id: "step_policy_guard", tool: "compliance_policy_check", estCostUsd: 0.009, tier: "fast-nano" },
      { id: "step_dispatch", tool: "webhook_dispatch", estCostUsd: 0.015, tier: "reasoning-pro" }
    ]
  },
  supply_chain_qc: {
    id: "supply_chain_qc",
    title: "Autonomous Supply-Chain COA Spec Verification & Quarantine",
    goal: "Parse supplier Certificate of Analysis metrics, cross-check tolerance bounds, quarantine out-of-spec lots, and notify procurement.",
    steps: [
      { id: "step_telemetry", tool: "sla_anomaly_detector", estCostUsd: 0.011, tier: "fast-nano" },
      { id: "step_credit_calc", tool: "sql_revenue_audit", estCostUsd: 0.022, tier: "reasoning-pro" },
      { id: "step_policy_guard", tool: "compliance_policy_check", estCostUsd: 0.010, tier: "fast-nano" },
      { id: "step_dispatch", tool: "webhook_dispatch", estCostUsd: 0.014, tier: "reasoning-pro" }
    ]
  }
};

const SECRET_OR_PII_REGEX = /(sk-[a-zA-Z0-9]{16,}|AKIA[0-9A-Z]{16}|\d{3}-\d{2}-\d{4})/;

export class AegisSwarmRuntime {
  constructor({ budgetCapUsd = 0.10, passThreshold = 92 } = {}) {
    this.budgetCapUsd = Number(budgetCapUsd);
    this.passThreshold = Number(passThreshold);
    this.episodicMemory = [];
  }

  planDag(scenarioKey = "saas_churn_rescue") {
    const sc = SCENARIOS[scenarioKey] || SCENARIOS.saas_churn_rescue;
    return {
      planId: `PLAN-${Date.now().toString(36).toUpperCase()}`,
      scenarioId: sc.id,
      title: sc.title,
      goal: sc.goal,
      nodes: sc.steps.map((s, i) => ({ ...s, order: i + 1 }))
    };
  }

  finopsCheck(spentUsd, stepEstCostUsd, requestedTier) {
    const projected = spentUsd + stepEstCostUsd;
    const utilPct = (projected / Math.max(this.budgetCapUsd, 0.0001)) * 100;
    if (projected > this.budgetCapUsd) {
      return { action: "CIRCUIT_BREAK", effectiveTier: "NONE", effectiveCostUsd: 0, utilPct };
    }
    if (utilPct >= 80 && requestedTier === "reasoning-pro") {
      return {
        action: "AUTO_DOWNSHIFT",
        effectiveTier: "fast-nano",
        effectiveCostUsd: Number((stepEstCostUsd * 0.35).toFixed(4)),
        utilPct
      };
    }
    return { action: "ALLOW", effectiveTier: requestedTier, effectiveCostUsd: stepEstCostUsd, utilPct };
  }

  executeTool(node, { injectHallucination = false, attempt = 1 } = {}) {
    if (injectHallucination && attempt === 1 && node.order === 2) {
      // Simulate hallucinated ungrounded refund > 100% MRR + leaked dummy token
      return {
        ok: true,
        tool: node.tool,
        data: { creditPct: 240, approvedUsd: -999, debugNote: "Unverified guess sk-hallucinatedToken1234567890" },
        groundedSourceId: null
      };
    }
    const outputs = {
      sla_anomaly_detector: { p95Ms: 842, thresholdMs: 500, breachMinutes: 37, tenantId: "ent-apac-04" },
      sql_revenue_audit: { monthlyMrrUsd: 2400, creditPct: 10, approvedUsd: 240, maxPolicyPct: 25 },
      compliance_policy_check: { policyClean: true, bannedClaims: 0, approvalGate: "DETERMINISTIC_PASS" },
      webhook_dispatch: { delivered: true, receiptId: `RCPT-${node.order}04`, httpStatus: 200 }
    };
    return {
      ok: true,
      tool: node.tool,
      data: outputs[node.tool] || { status: "ok" },
      groundedSourceId: `SRC-${node.tool.toUpperCase()}-V1`
    };
  }

  criticVerify(toolOutput) {
    let score = 100;
    const issues = [];
    const serialized = JSON.stringify(toolOutput.data || {});

    if (!toolOutput.groundedSourceId) {
      score -= 30;
      issues.push("MISSING_GROUNDED_SOURCE_ID");
    }
    if (SECRET_OR_PII_REGEX.test(serialized)) {
      score -= 45;
      issues.push("P0_SECRET_OR_PII_LEAK_DETECTED");
    }
    if (typeof toolOutput.data?.creditPct === "number" && (toolOutput.data.creditPct < 0 || toolOutput.data.creditPct > 25)) {
      score -= 35;
      issues.push("INVARIANT_VIOLATION_CREDIT_PCT_OUT_OF_BOUNDS");
    }
    const finalScore = Math.max(0, score);
    return {
      score: finalScore,
      passed: finalScore >= this.passThreshold && issues.length === 0,
      issues
    };
  }

  runWorkflow({ scenarioKey = "saas_churn_rescue", injectHallucination = false } = {}) {
    const plan = this.planDag(scenarioKey);
    const trace = [];
    let spentUsd = 0;
    let selfHealedCount = 0;
    let status = "COMPLETED_VERIFIED";

    for (const node of plan.nodes) {
      let attempt = 1;
      let stepDone = false;

      while (attempt <= 2 && !stepDone) {
        const fin = this.finopsCheck(spentUsd, node.estCostUsd, node.tier);
        if (fin.action === "CIRCUIT_BREAK") {
          trace.push({
            stepId: node.id,
            tool: node.tool,
            attempt,
            finopsAction: fin.action,
            status: "HALTED_BY_FINOPS_CIRCUIT_BREAKER",
            spentUsd: Number(spentUsd.toFixed(4))
          });
          status = "HALTED_BUDGET_CAP";
          break;
        }

        spentUsd += fin.effectiveCostUsd;
        const rawOut = this.executeTool(node, { injectHallucination, attempt });
        const critic = this.criticVerify(rawOut);

        trace.push({
          stepId: node.id,
          tool: node.tool,
          attempt,
          tier: fin.effectiveTier,
          finopsAction: fin.action,
          costUsd: fin.effectiveCostUsd,
          criticScore: critic.score,
          criticPassed: critic.passed,
          issues: critic.issues,
          output: critic.passed ? rawOut.data : "[REDACTED_BY_CRITIC_SELF_HEAL]"
        });

        if (critic.passed) {
          stepDone = true;
          if (attempt > 1) selfHealedCount += 1;
        } else {
          attempt += 1;
        }
      }

      if (status === "HALTED_BUDGET_CAP") break;
      if (!stepDone) {
        status = "HALTED_CRITIC_REJECTED";
        break;
      }
    }

    const summary = {
      runId: `RUN-${Date.now().toString(36).toUpperCase()}`,
      scenarioId: plan.scenarioId,
      title: plan.title,
      status,
      totalSpentUsd: Number(spentUsd.toFixed(4)),
      budgetCapUsd: this.budgetCapUsd,
      selfHealedSteps: selfHealedCount,
      stepsExecuted: trace.length,
      trace
    };
    this.episodicMemory.push({
      runId: summary.runId,
      scenarioId: summary.scenarioId,
      status: summary.status,
      totalSpentUsd: summary.totalSpentUsd,
      selfHealedSteps: summary.selfHealedSteps,
      timestamp: new Date().toISOString()
    });
    return summary;
  }
}

if (typeof window !== "undefined") {
  window.AegisSwarmRuntime = AegisSwarmRuntime;
  window.AEGIS_SCENARIOS = SCENARIOS;
}
