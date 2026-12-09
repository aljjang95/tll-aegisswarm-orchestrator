# AegisSwarm: Deterministic Multi-Agent Orchestrator & Self-Healing FinOps Runtime

> **Zyrelyx Global AI Hackathon Submission** — Built from scratch in December 2026 (`MIT` Open Source).

- **Live Working Deployment (`HTTP 200`)**: `https://aljjang95.github.io/tll-aegisswarm-orchestrator/`
- **Core Engine**: `src/aegisswarm-engine.js`
- **Automated Unit Tests**: `node --test test/aegisswarm.test.mjs` (`3/3 PASS`)

## Architecture

**AegisSwarm** coordinates four specialized agents over a shared episodic ledger:
1. **PlannerAgent**: Synthesizes typed multi-step tool DAGs for autonomous B2B SaaS and supply-chain operations.
2. **ToolExecutorAgent**: Executes structured domain tools with grounded source identifiers.
3. **DeterministicCriticAgent**: Enforces a 92/100 verification threshold—catching PII/secret leaks, ungrounded outputs, and out-of-bounds numerical hallucinations—and triggers autonomous self-healing retries before downstream dispatch.
4. **FinOpsGovernorAgent**: Tracks real-time USD/token utilization, automatically downshifting model tiers at 80% utilization and enforcing a fail-closed circuit breaker at 100%.
