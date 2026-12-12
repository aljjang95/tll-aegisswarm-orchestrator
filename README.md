# AegisSwarm — Deterministic Multi-Agent Orchestration, Critic Self-Heal Loop & FinOps Runtime

[![Live Interactive Console](https://img.shields.io/badge/Live_Demo-GitHub_Pages-0b7a4b)](https://aljjang95.github.io/tll-aegisswarm-orchestrator/)
[![License: MIT](https://img.shields.io/badge/License-MIT-141414)](./LICENSE)

**AegisSwarm** is a zero-dependency JavaScript/ES Module multi-agent orchestration runtime combining **Kahn topological DAG verification**, **92-point tool-augmented Critic self-healing**, **P0 secret/PII leak blocking**, and **FinOps model-tier auto-downshifting** (`reasoning-pro` $\rightarrow$ `fast-nano` at $\ge 80\%$ budget utilization, plus hard circuit breaking above budget cap).

- **Live Interactive Orchestration Workbench**: https://aljjang95.github.io/tll-aegisswarm-orchestrator/
- **License**: MIT (`LICENSE`)

## Core Architectural Pillars

1. **Topological DAG Verification (`src/dag-finops-ledger.js :: validateDagTopology`)**:
   - Guarantees acyclic multi-agent execution graphs via Kahn's in-degree resolution before any paid tool or LLM node is invoked, detecting cyclic handoffs and unknown node references deterministically.
2. **Tool-Augmented Independent Critic & Self-Heal Retry Loop (`src/aegisswarm-engine.js :: AegisSwarmRuntime`)**:
   - Every tool/agent output is audited by an independent deterministic Critic (`criticVerify`) checking for:
     - Grounded primary source identifiers (`MISSING_GROUNDED_SOURCE_ID`, `-30` pts)
     - Secret, API key, or SSN/PII leakage (`P0_SECRET_OR_PII_LEAK_DETECTED`, `-45` pts)
     - Domain policy invariants such as SLA credit caps `0%..25%` (`INVARIANT_VIOLATION_CREDIT_PCT_OUT_OF_BOUNDS`, `-35` pts)
   - When an injected or transient hallucination drops the Critic score below `92/100`, AegisSwarm automatically rejects the ungrounded payload and triggers a bounded self-healing retry with grounded constraints.
3. **FinOps Auto-Downshift & Hard Budget Circuit Breaker (`finopsCheck` & `MultiTenantFinOpsLedger`)**:
   - Monitors cumulative run spend against `budgetCapUsd`.
   - At `>= 80%` budget utilization, automatically downshifts `reasoning-pro` nodes to `fast-nano` (`65%` cost reduction) rather than failing mid-workflow, and hard-trips `CIRCUIT_BREAK` if projected spend would exceed `100%` of the cap.

## Built-In Enterprise Scenarios

| Scenario ID | Domain Workflow | Pipeline Nodes | Policy Invariants |
| :--- | :--- | :--- | :--- |
| `saas_churn_rescue` | B2B SaaS SLA Breach & Churn Rescue | `sla_anomaly_detector` $\rightarrow$ `sql_revenue_audit` $\rightarrow$ `compliance_policy_check` $\rightarrow$ `webhook_dispatch` | SLA credit strictly bounded to `<= 25%` MRR, zero leaked bearer keys, grounded SQL receipt |
| `supply_chain_qc` | Supply-Chain COA Spec Audit & Quarantine | `sla_anomaly_detector` $\rightarrow$ `sql_revenue_audit` $\rightarrow$ `compliance_policy_check` $\rightarrow$ `webhook_dispatch` | Out-of-spec lot quarantine + verified procurement webhook receipt |

## Repository Structure

| Path | Description |
| :--- | :--- |
| `src/aegisswarm-engine.js` | Core `AegisSwarmRuntime`, Critic verifier, hallucination self-heal retry loop, and FinOps tier governor |
| `src/dag-finops-ledger.js` | Kahn topological DAG cycle detector (`validateDagTopology`) and `MultiTenantFinOpsLedger` |
| `test/aegisswarm.test.mjs` | Automated Node.js `node --test` suite covering happy path, hallucination self-healing, circuit breaking, DAG cycles, and multi-tenant FinOps rollups |
| `index.html` | Browser-native interactive DAG trace & fault-injection console |

## Quickstart & Automated Verification

```bash
git clone https://github.com/aljjang95/tll-aegisswarm-orchestrator.git
cd tll-aegisswarm-orchestrator
npm test
```
