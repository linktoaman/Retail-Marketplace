# Release verification

A scaffold build, lint run, or route test does **not** verify a shopping feature or qualify a
release. Mark missing, skipped, or unrun evidence **Pending**, not **Pass**. Record evidence
against the candidate commit, build identifier, deployment/configuration version, date, and
reviewer. Keep automated, hosted, real-device, and stakeholder results separate.

## 1. Local automated gates

Run from `frontend/` with the checked-in lockfile. Use **Node.js 20.20.2** and **npm 10.8.2**
as the provisional reproduction baseline pending ARC-OQ-007 approval. This Node version meets
the locked Vite packages' engine requirements, and this npm version provides `npm sbom`.
Record `node --version` and `npm --version` with the results.

```sh
npm ci --no-audit
npm run build
npm run lint
npm run test:coverage
npx playwright install chromium
npm run test:e2e
```

Run each gate independently and retain its command, exit status, and results. Playwright builds
and starts its own production preview at `http://127.0.0.1:4173`; stop any manual preview before
running it. The preview is for local automation only, not evidence of hosted SSO or real Safari.

| Gate | Pass condition and evidence |
| --- | --- |
| Production build | Vite builds `dist/` successfully. Retain build output and identify the exact artifact to deploy. |
| Lint | ESLint reports zero errors; record the review and disposition of warnings. Warnings alone do not block release. Retain output. |
| Fixture contract | Tests validate the bundled catalog's required structure (stable nonempty ID, name, brand, USD price, description, and comparable specs), reject malformed records and duplicate IDs, and check ID stability against the previous release for unchanged products. Retain the contract-test results. Exact fixture location and schema details follow ARC-OQ-002/005. |
| Unit and integration | Jest results cover search and intersecting filters, price boundaries, quantity rules/totals, required fields and invalid email. Include cart hydration and cross-view updates, read/write/clear failures, unreadable data, missing products, empty checkout, invalid checkout without cart mutation, and clearing on success. Put suites in `tests/`; DOM integration suites can opt into `@jest-environment jsdom`. |
| Branch coverage | Check **at least 80% separately** for catalog filtering, cart rules, and checkout validation in `coverage/coverage-summary.json`; aggregate coverage is not a substitute. Jest includes untested source and applies the 80% threshold per file under the provisional `src/domain/` path when present. If domain paths change, update the threshold mapping. Missing modules or missing coverage evidence block release even if Jest exits successfully. |
| PRD journeys | Both specs under `e2e/` must pass on the production preview, with neither skipped nor absent. Retain the Playwright report and failure artifacts. |

- **JOURNEY-001 — Find a laptop and complete mock checkout:** Search and intersect brand and
  price filters, open details, add to cart, edit quantity and remove an unwanted item, recover from
  invalid fictitious details, reach mock confirmation, and verify an empty cart.
- **JOURNEY-002 — Return to a saved cart:** Add a laptop and change its quantity, close the browser,
  reopen with the same persistent profile, and verify the restored ID and quantity. Remove the last
  item, verify the empty state's return path, and reopen again to prove the item does not return.
  A reload or copying storage into a fresh profile does not prove restart persistence.

### Dependency scan and SBOM

Working npm commands pending Engineering Lead and Security Reviewer approval (ARC-OQ-007):

```sh
mkdir -p validation-reports
npm audit --audit-level=high --json > validation-reports/dependency-audit.json
npm sbom --sbom-format=cyclonedx > validation-reports/sbom.cdx.json
```

Use the release lockfile and installed tree (including build tooling), without changing either
between verification and packaging. Retain the scan, SBOM, and review with each release. Any
unresolved high or critical finding, failed or missing scan, or missing SBOM blocks release.
Do not upload reports from a protected workspace to public services.

## 2. Hosted deployment gates

**Pending (ARC-OQ-003).** Before hosted deployment, resolve the prerequisite in the
[hosting policy](../deploy/hosting-policy.md) and pair the versioned platform-native
routing/access configuration with the exact release artifact. Use the
[host verification runbook](host-verification.md) on the protected HTTPS demo. Keep the gate
pending until the hosted checks, including the rollback rehearsal, have passing evidence;
local preview is not evidence of hosted access control.

- **Access and routing:** Retain the runbook matrix results for signed-out, out-of-group, and
  approved users, plus the separate missing-asset and client route recovery checks.
- **Privacy:** Use fictitious values. Verify checkout data does not appear in requests, URLs,
  logs or browser persistence; the cart snapshot contains only product IDs and quantities.
  Verify no shopper telemetry, external data/assets, remote fonts, bundled secrets, payment
  prompts or real orders. Keep passwords, tokens, entered values and raw sensitive traces out
  of retained evidence.
- **Rollback:** Retain the restored artifact and configuration versions, rerun the access and
  routing checks, and record same-profile cart reconciliation against the restored catalog
  without rolling back browser storage (ARD-OPS-003).

## 3. Real-device gates

The Frontend Lead confirms the desktop Chrome and **real mobile Safari** device and OS/browser
versions, viewport, network profile, cold-cache setup, listing-visible timing method, and repeat-run
count/decision rule under OQ-004 / ARC-OQ-004. Do not substitute Playwright WebKit or device
emulation for Safari on a real device. Keep both profiles pending until approved and tested.

- **Cold listing load (ARD-OPS-001):** With SSO already established, cold-navigate to `/` on the
  hosted demo under the agreed repeatable network conditions. Reset the app cache per the agreed
  protocol without clearing the SSO session. Use browser timing from navigation start to the
  visible product listing (not just `load` or first paint), corroborated by visual inspection.
  Exclude sign-in time; no application telemetry is needed. Retain each run's device, browser,
  viewport, network/cache conditions, elapsed time, and visual evidence. Apply the agreed
  repeat-run rule against **≤3 seconds on each profile**.
- **Responsive flow and recovery (KPI-002 / ARD-OPS-002):** Run the full flow independently on
  both profiles. Check no clipped core controls or page-level horizontal overflow, no-results
  recovery, cart edits, and recovery after invalid form input. Verify cart restore after refresh
  and after closing and reopening the same browser profile. Test both clear paths separately
  (remove the last item and complete checkout); reload/reopen after each and verify nothing
  returns. Exercise unavailable storage (read/write/clear failures, warning, usable in-memory
  cart), unreadable saved data, and reconciliation of missing products. Retain results per device
  and case, including failures and retests.

## 4. Stakeholder gate (KPI-001)

Use one common task and the same fictitious details: find a specified laptop using the listing,
then complete the simulated checkout. Each participant attempts it once on desktop or mobile,
without step-by-step help. Record participant reference, device, whether mock confirmation was
reached, and any assistance given. Only reaching confirmation **without assistance** counts.
The target is **100% of participating stakeholders unassisted**; no session is not a pass.
Roster, staffing and date remain pending OQ-006 / ARC-OQ-008. This is a demo acceptance exercise,
not shopper research or analytics. Keep the record separate from engineering device results.

## 5. Approvals and retention

| Open decision | Owner and evidence to record |
| --- | --- |
| ARC-OQ-001 | Solution Architect: name the architecture owner, contributors, and approvers; record the architecture version, update date, and approval dates. |
| ARC-OQ-003 | Frontend Lead with hosting and identity owners: confirm the host, service owners, SSO integration and allowed group, config tooling, secrets/encryption, log classification, and alert routing. |
| ARC-OQ-007 | Engineering Lead and Security Reviewer: approve tool versions and output formats for lint, tests, coverage, dependency scan, and SBOM. |
| ARC-OQ-009 | Security Reviewer: confirm data classifications and whether policy permits the unencrypted product-ID/quantity browser snapshot. |
| ARC-OQ-010 | Frontend Lead with hosting owner: confirm any demo-specific obligations beyond alerting and verified rollback. No numeric uptime, capacity, or recovery target is approved. |

Keep approvals pending until the named owners confirm them. Retain sanitized evidence and the
per-release SBOM in the approved company release record, not the repository. Retain the prior
static build and compatible configuration for rollback. Existing platform logs stay under
company access and retention policy; do not create a duplicate log archive.
