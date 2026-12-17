# Agent Harness v2–v5 — operational contract

Read [PROJECT.md](PROJECT.md) and root [AGENTS.md](../../AGENTS.md) first. The original product, roadmap, verification and operations contracts remain authoritative.

| Level | Implemented capability in this PR | External activation boundary |
| --- | --- | --- |
| v2 | Versioned project configuration and task state, dependency/acceptance/evidence validation | Keep state synced to accepted canonical story/issue |
| v3 | Read-only PR structural scope gate, protected-path classification, evidence checks and self-tests | Required trusted CI, independent review/branch rules, repo-specific architecture and security checks |
| v4 | Deterministic eligible-task plan and allowlisted local validation runner | Actual model/orchestrator, isolated execution, externally approved merge/deploy |
| v5 | Read-only scheduled monitoring, staleness/crypto inventory alerts, recovery plan | Authorized live probes, alert routing, restore drills, human-controlled trust/production actions |

This is a working control-plane foundation, not a claim that an AI agent is running or that the app is PQC-compliant. No model, production credentials, automatic merge, deploy, restart, restore, key rotation or dependency upgrade is configured. The workflow cannot authorize releases. PR-authored evidence and PR-authored code are not independent attestations. Protect the required workflow and policy through an owner-controlled ruleset/trusted verifier and independent reviewer before granting unattended writes. The CI token is read-only and checkout credentials are not persisted. Do not run untrusted PR code with production credentials.

## Run from the repository root (Python 3.10+)

    python .harness/harness.py self-test
    python .harness/harness.py validate
    python .harness/harness.py plan
    python .harness/harness.py gate --base <full-base-commit-SHA>
    python .harness/harness.py run --task <approved-selected-task-ID>
    python .harness/harness.py monitor
    python .harness/harness.py recovery

Run local checks only in a disposable, clean, unprivileged checkout with dependencies installed. The runner does not use a shell, strips inherited secret environment variables, limits runtime and reports only exit status/output digest, not raw output. Commands execute repository code; a separate sandbox and egress policy are still necessary. Manual checks remain NOT_RUN until proven separately. Retain trusted CI artifacts/logs outside the state file; record their references, exact tested SHA and acceptance evidence. The digest is not a signature or proof of independent execution.

## Task protocol

Update .harness/state.json alongside the canonical accepted work item. Use task ID, goal, status, approval reference (independent owner issue/decision, not self-approval), scope (repo-relative path prefixes), depends_on, checks, acceptance, evidence, blockers, and one next_action. Select only one task per change; separate implementation/verification/merge/deploy. A DONE/VERIFIED task needs PASS for every check at one tested SHA and acceptance_evidence references. Preserve historical evidence; do not rewrite policy or invent approval to pass the gate. State is an index: do not duplicate the product roadmap. Existing acceptance and release rules remain stricter where applicable.

The gate checks changed non-document application paths against selected scope and requires a state change. It classifies harness, workflow, auth, data and deploy paths for independent review. This does not automatically prove dependency direction, security, test quality, approval authenticity or release safety. Use existing architecture/security tests and trusted review. On protected path changes, block unattended merge outside this workflow.

## Monitoring and recovery

The schedule is read-only after merge to the default branch. Health probes are only configured public HTTPS endpoints; no credentials, redirects, arbitrary URLs or response-body logging. HTTP success is not complete product health. Missing probes are reported as unconfigured, not green. Investigate failed checks using existing runbooks; no automated production mutation. Review stale state and crypto inventory periodically; classify TLS, storage/backup, identity/signatures and external dependencies, record algorithm/key lifecycle and exact evidence before marking VERIFIED. Use established crypto providers and independent review; do not self-implement PQC. Keep secrets/PII out of state, agent prompts, evidence and logs.

## Owner activation checklist (not executed by this change)

1. Merge via existing gates; ensure the harness check is required and controlled independently of the agent's write authority.
2. Configure an isolated agent runtime with short-lived per-repo credentials, limited tools/budget, network policy and auditable task authorization.
3. Wire authenticated, trusted CI evidence and independent review to the release gate. Test negative cases and policy-tampering rejection.
4. Validate monitoring against a disposable instance, route failures to an accountable operator/agent queue, exercise backup and restore in isolation, and record RPO/RTO.
5. Enable narrowly pre-authorized operational actions only after rollback tests and a separate trust boundary; require explicit approval for irreversible or trust-root changes.

No autonomous production authority is granted by changing JSON, passing self-tests or accepting a PR.
