/**
 * AegisSwarm Deterministic DAG Topology Verifier & Multi-Tenant FinOps Attribution Ledger
 * Ensures zero cyclic agent handoffs (Kahn's algorithm) and strict per-tenant budget governance.
 */

export function validateDagTopology(nodes = [], edges = []) {
  const nodeIds = new Set(nodes.map((n) => String(n.id)));
  const inDegree = new Map();
  const adj = new Map();

  for (const id of nodeIds) {
    inDegree.set(id, 0);
    adj.set(id, []);
  }

  const invalidEdges = [];
  for (const [from, to] of edges) {
    const u = String(from);
    const v = String(to);
    if (!nodeIds.has(u) || !nodeIds.has(v)) {
      invalidEdges.push({ from: u, to: v, reason: 'UNKNOWN_NODE_REFERENCE' });
      continue;
    }
    adj.get(u).push(v);
    inDegree.set(v, (inDegree.get(v) || 0) + 1);
  }

  const queue = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const topoOrder = [];
  while (queue.length > 0) {
    queue.sort();
    const curr = queue.shift();
    topoOrder.push(curr);
    for (const next of adj.get(curr) || []) {
      const nextDeg = (inDegree.get(next) || 0) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) queue.push(next);
    }
  }

  const hasCycle = topoOrder.length !== nodeIds.size;
  const cycleNodes = hasCycle ? [...nodeIds].filter((id) => !topoOrder.includes(id)) : [];

  return {
    valid: !hasCycle && invalidEdges.length === 0,
    hasCycle,
    nodeCount: nodeIds.size,
    edgeCount: edges.length,
    topologicalOrder: topoOrder,
    cycleNodes,
    invalidEdges
  };
}

export class MultiTenantFinOpsLedger {
  constructor(defaultTenantCapUsd = 1.0) {
    this.defaultTenantCapUsd = Number(defaultTenantCapUsd);
    this.records = [];
  }

  recordExecution({ tenantId = 'default', runId, scenarioId, spentUsd = 0, downshiftedCount = 0, criticScore = 100 }) {
    const cleanCost = Math.max(0, Number(spentUsd) || 0);
    const entry = {
      tenantId: String(tenantId),
      runId: String(runId || 'RUN-' + (this.records.length + 1)),
      scenarioId: String(scenarioId || 'saas_churn_rescue'),
      spentUsd: Number(cleanCost.toFixed(4)),
      downshiftedCount: Number(downshiftedCount) || 0,
      criticScore: Number(criticScore) || 0,
      recordedAtIso: new Date().toISOString()
    };
    this.records.push(entry);
    return entry;
  }

  summarizeTenant(tenantId = 'default', customCapUsd = this.defaultTenantCapUsd) {
    const rows = this.records.filter((r) => r.tenantId === tenantId);
    const totalSpentUsd = Number(rows.reduce((acc, r) => acc + r.spentUsd, 0).toFixed(4));
    const totalDownshifts = rows.reduce((acc, r) => acc + r.downshiftedCount, 0);
    const avgCriticScore = rows.length > 0
      ? Number((rows.reduce((acc, r) => acc + r.criticScore, 0) / rows.length).toFixed(2))
      : 100;
    const cap = Math.max(0.0001, Number(customCapUsd));
    return {
      tenantId,
      runCount: rows.length,
      totalSpentUsd,
      budgetCapUsd: cap,
      remainingBudgetUsd: Number(Math.max(0, cap - totalSpentUsd).toFixed(4)),
      utilizationPct: Number(((totalSpentUsd / cap) * 100).toFixed(2)),
      totalDownshifts,
      avgCriticScore,
      budgetExhausted: totalSpentUsd >= cap
    };
  }
}
