# Architecture Requirements Document (ARD)

## Document Metadata

- **Product/Application:** Laptop Store
- **Document ID:** ARD-LAPTOP-STORE
- **Version:** Draft
- **Status:** Draft
- **Architecture Owner:** TBD (ARC-OQ-001)
- **Contributors:** TBD (ARC-OQ-001)
- **Last Updated:** TBD (ARC-OQ-001)
- **Reference PRD:** `PRD.md`

---

## 1. Architecture Summary

Laptop Store is a responsive React single-page application for a limited stakeholder demo at a mid-market retailer. The frontend team owns the company-managed static HTTPS environment. Company single sign-on (SSO) and an approved stakeholder group control access at the hosting layer; React implements no sign-in or role management.

The build bundles the fictional catalog. A shared React context and reducer manage the cart, and a separate browser-storage adapter preserves product IDs and quantities across visits in the same browser. Checkout validates fictitious details in memory, clears the cart on success, and shows a simulated confirmation. There is no application backend, database, product API, payment integration, or browser telemetry.

## 2. Architecture Drivers

- PRD-FR-001, PRD-FR-002, PRD-FR-003 — Bundle a fictional catalog and support local search, brand and preset USD price filters, and product details without a product API.
- PRD-FR-004 — Keep navigation clear from listing through checkout, including a return path to Cart.
- PRD-FR-005, PRD-FR-006 — Keep quantities and USD totals consistent across views and restore the cart across visits in the same browser.
- PRD-FR-007, PRD-FR-008 — Validate a country-neutral mock checkout, prevent empty-cart submission, and clear the cart only after valid submission or shopper removal.
- PRD-NFR-001, PRD-NFR-002 — Verify responsive operation on desktop and mobile; do not transmit or persist entered checkout details.
- CON-001, CON-002, CON-003, CON-004 — Use React and local data only, keep the core flow within fixed capacity, use USD consistently, and exclude real checkout and a separate accessibility acceptance check.

## 3. Architecture Principles

1. Keep the shopping flow in the browser. Use platform services only to serve and protect the demo.
2. Persist only what is needed to restore cart selections. Keep checkout input separate from cart state and storage.
3. Reuse established repository and platform patterns where appropriate.
4. Keep presentation, orchestration, domain, integration, and persistence concerns separated.

## 4. System Context

### 4.1 Actors

- **Stakeholder reviewer** — Opens the protected demo, plays the everyday shopper role, and completes the flow once on desktop or mobile without presenter help.
- **Frontend team** — Builds, verifies, deploys, and rolls back the static artifact; owns the protected demo environment and its versioned configuration.
- **Company hosting and identity operators** — Operate the hosting and SSO services and manage access to their operational logs under existing company policies. Named owners are TBD (ARC-OQ-003).

### 4.2 External Systems

| ID | System | Purpose | Interface | Owner |
|---|---|---|---|---|
| EXT-001 | Company-managed static HTTPS hosting | Serve protected static assets, resolve app route refreshes, and provide hosting logs and availability alerts | HTTPS static file delivery | Frontend team owns the demo environment; platform service owner TBD (ARC-OQ-003) |
| EXT-002 | Company SSO and stakeholder group directory | Authenticate visitors and let the hosting layer enforce stakeholder group access | Existing host-to-identity integration; protocol and group TBD (ARC-OQ-003) | Company identity service owner TBD (ARC-OQ-003) |

The browser runs React and provides same-origin storage. Neither the application nor the browser-storage adapter integrates with a catalog service, payment provider, analytics endpoint, or order-management system.

## 5. Technology Stack

| Layer | Technology | Version/Constraint | Rationale |
|---|---|---|---|
| Frontend | React | Use the repository-supported React stack; exact versions and routing package TBD (ARC-OQ-002) | Supports responsive views and a shared client-side cart without adding a service. |
| Backend | None; FastAPI not applicable | FastAPI is the standard backend stack where a backend is required. CON-001 explicitly prohibits an application backend for this release. | Bundled catalog data and browser-local behavior cover the demo requirements. Hosting-layer SSO is not an application backend. |
| Data | Bundled structured JSON, browser `localStorage`, and transient React form state | Validate the catalog before release; persist only cart product IDs and quantities; keep checkout details in memory | Provides a local catalog and same-browser cart restore without storing checkout details. |
| Hosting | Company-managed static HTTPS hosting with company SSO | One protected demo environment; host access and route configuration are versioned; platform details TBD (ARC-OQ-003) | Supports protected stakeholder access, clean route refreshes, and static artifact rollback. |

## 6. Logical Architecture

### 6.1 Components

#### COMP-001 — Storefront Shell and Router

- **Responsibility:** Render shared navigation and the listing, detail, cart, checkout, and confirmation routes; provide recovery for unknown routes and product IDs.
- **Inputs:** Browser location and navigation actions; derived cart state; the current attempt's mock completion state.
- **Outputs:** Active view, shopping links, and recovery navigation. A direct confirmation link must not imply a checkout succeeded when none occurred.
- **Dependencies:** React, COMP-002, COMP-003, COMP-005, and EXT-001.
- **Repository Area:** TBD (ARC-OQ-002).

#### COMP-002 — Catalog and Discovery

- **Responsibility:** Load validated catalog data from the build, apply search and intersecting brand and price filters, and resolve product details by ID.
- **Inputs:** Bundled JSON and assets, shopper criteria, and product IDs.
- **Outputs:** Listing and detail view data, price and brand choices, no-results recovery, and product lookups for cart restoration and pricing.
- **Dependencies:** ARD-API-002.
- **Repository Area:** TBD (ARC-OQ-002).

#### COMP-003 — Cart Domain and Provider

- **Responsibility:** Own shared cart state through a React context and reducer. Enforce positive whole-number quantities, merge repeated adds, remove items, and derive USD totals from catalog prices.
- **Inputs:** Add, remove, update, restore, and clear actions; current catalog prices.
- **Outputs:** Line items, quantities, subtotals, total, and empty-cart state for storefront views.
- **Dependencies:** COMP-002 for current products and prices; COMP-004 for persistence. The reducer does not perform storage I/O.
- **Repository Area:** TBD (ARC-OQ-002).

#### COMP-004 — Browser-Storage Adapter

- **Responsibility:** Read, validate, reconcile, save, and clear the browser-local cart; report restore and persistence outcomes to the cart provider.
- **Inputs:** Saved cart data, current catalog IDs, and cart snapshots containing product IDs and quantities only.
- **Outputs:** Restored cart or empty cart, catalog-change notice when unavailable items are removed, and a warning when persistence is unavailable.
- **Dependencies:** Browser `localStorage` and COMP-002 catalog identity.
- **Repository Area:** TBD (ARC-OQ-002).

#### COMP-005 — Mock Checkout and Confirmation

- **Responsibility:** Show the cart summary and simulated checkout form; validate input locally and confirm only a valid submission with a nonempty cart.
- **Inputs:** Current cart and transient name, email, street, city, and country values.
- **Outputs:** Text field errors with entered values retained for correction, or a cart-clear action and mock confirmation stating that no real order was placed and no payment was taken.
- **Dependencies:** COMP-003 and COMP-001. No external integration or direct storage access.
- **Repository Area:** TBD (ARC-OQ-002).

### 6.2 Data Flow

1. EXT-001 checks access through EXT-002 before serving the React entry point or assets. The client router resolves the requested view after the app loads.
2. COMP-002 reads the bundled catalog and applies search, brand, and price criteria together. The listing links to product details by stable product ID.
3. COMP-004 restores the cart before initial state is written back, validates saved data, and reconciles it with COMP-002. COMP-003 uses the restored IDs and quantities to calculate totals from current catalog prices.
4. Cart actions update COMP-003. COMP-004 writes only the cart snapshot. Readable carts retain available products and drop unavailable ones with a notice. Unreadable carts start empty; when storage is unavailable, edits continue in memory with a warning that they will not be saved.
5. COMP-005 reuses the current cart summary and blocks checkout when the cart is empty. Invalid input produces text errors without changing the cart. Valid submission clears the shared and persisted cart where storage is available, discards the form values, and opens confirmation. No checkout value is included in a request, URL, or persisted record.

## 7. Architecture Decisions

### ARD-DEC-001 — Protected Static React App with Path-Based Routes

- **Status:** Accepted
- **Related Requirements:** PRD-FR-004, PRD-NFR-001, PRD-NFR-002

**Decision**

Serve a static React artifact from company-managed HTTPS hosting. Enforce company SSO and approved-group authorization at the host. Use clean client routes and configure host fallback to the entry point for app routes. Keep missing static assets distinct from app routes so a missing asset is not served HTML.

**Rationale**

The demo needs protected direct links and refreshes, but the shopping flow needs no server-side logic.

**Consequences**

- Route fallback and access rules must work together on deep links and static assets. The frontend must not implement sign-in or act as an authorization boundary.

**Alternatives Considered**

- Hash routes avoid host rewrites but do not provide the selected clean paths. Network-only or link-only access does not enforce the chosen stakeholder group.

### ARD-DEC-002 — Bundle and Validate the Catalog

- **Status:** Accepted
- **Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-FR-003, PRD-FR-005

**Decision**

Bundle structured JSON and any product assets in the frontend release. Validate catalog shape and unique, stable product IDs before release. Use the same catalog for listing, details, eligibility on cart restore, and current USD prices.

**Rationale**

A single local source prevents listing, detail, and cart pricing from diverging and avoids a startup dependency on a catalog service.

**Consequences**

- Catalog changes require a new build. Reusing an ID for a different product would misidentify saved selections and is not allowed.

**Alternatives Considered**

- A typed source module or separately fetched static JSON were considered. Bundled JSON provides a standalone fixture without a separate runtime catalog request.

### ARD-DEC-003 — Shared Cart with Isolated Browser Persistence

- **Status:** Accepted
- **Related Requirements:** PRD-FR-004, PRD-FR-005, PRD-FR-006, PRD-FR-008

**Decision**

Use a React context and reducer for shared state and a separate `localStorage` adapter. Save product IDs and quantities, not computed totals. Start empty and discard unreadable saved data where storage permits. For readable data, keep valid items and remove only items no longer in the catalog, with a shopper-visible notice. When the adapter cannot use storage, continue in memory and warn that changes will not be saved.

**Rationale**

One cart keeps all views consistent. Isolating storage lets editing and mock checkout continue when persistence fails.

**Consequences**

- Persistence is specific to the browser profile and origin, not the SSO account. If a storage write or clear fails, the warning must not imply the cart was durably updated.
- Rollback does not roll back browser storage. Catalog reconciliation applies after both deployment and rollback.

**Alternatives Considered**

- Prop drilling or a separate global store add wiring or a dependency for this scope. Blocking on storage failure or resetting an otherwise readable cart would prevent recovery or discard valid selections.

### ARD-DEC-004 — Local-Only Checkout

- **Status:** Accepted
- **Related Requirements:** PRD-FR-007, PRD-FR-008, PRD-NFR-002

**Decision**

Keep checkout input in form-local React state. Require nonblank trimmed name, email, street, city, and country; validate email format without contacting an external service. Check that the cart is nonempty before accepting submission. On success, clear the cart and form data, and show a non-sensitive, simulated confirmation. Use the item total as the working summary (assumption; ARC-OQ-006).

**Rationale**

The demo needs meaningful validation and recovery without creating an order or collecting personal data.

**Consequences**

- Refreshing or leaving the form does not restore its values. Confirmation is not a durable order record. An invalid submission leaves the cart and entered form values available for correction.

**Alternatives Considered**

- Persisting a draft or sending form data to a mock endpoint would violate the checkout privacy boundary.

### ARD-DEC-005 — Versioned Demo Deployment and Platform-Only Monitoring

- **Status:** Accepted
- **Related Requirements:** PRD-NFR-001, PRD-NFR-002

**Decision**

Use local development and one protected demo environment. Version routing and access configuration and keep the previous static artifact for rollback. Use existing hosting and SSO logs under existing company access and retention policies, plus hosting availability alerts. Add no browser telemetry.

**Rationale**

This setup keeps the environment small and recoverable while providing enough visibility to investigate availability and access failures.

**Consequences**

- Client interaction failures must be reproduced in verification or investigated from stakeholder reports, not from browser telemetry. No separate demo log archive is maintained.

**Alternatives Considered**

- A separate staging environment adds operating overhead. Console-only configuration makes rollback less reproducible. Client error reporting would add a new data collection path.

## 8. API and Integration Architecture

### ARD-API-001 — Protected Static Delivery

- **Type:** File
- **Operation/Topic:** HTTPS `GET` for app paths and static assets under the demo origin; exact route names TBD (ARC-OQ-002).
- **Provider:** EXT-001
- **Consumers:** Stakeholder browsers and COMP-001.
- **Authentication:** Company SSO with approved-group authorization enforced by EXT-001 through EXT-002.
- **Versioning:** Versioned static artifact paired with matching host configuration.

**Request/Input Contract**

A browser requests an app path or static asset through the company host. Form values and cart contents are not request parameters.

**Response/Output Contract**

For authorized requests, return the corresponding asset or the React entry point for an app route. The client resolves product and route state. Do not serve protected content to an unauthenticated or unauthorized visitor.

**Error Handling**

Use the platform sign-in or denial flow for access failures. Return the host's missing-asset response for absent assets; show in-app recovery for unknown client routes or products. Static reads are idempotent; there are no order writes or application retry queues.

### ARD-API-002 — Bundled Catalog Contract

- **Type:** File
- **Operation/Topic:** Build-time JSON import into the React artifact; file path TBD (ARC-OQ-002).
- **Provider:** Frontend-owned fictional catalog fixture.
- **Consumers:** COMP-002 and the pre-release catalog validator.
- **Authentication:** No separate runtime authentication; the build containing the fixture is protected by ARD-API-001.
- **Versioning:** Ships with the static artifact. Product IDs remain stable across releases for the same product.

**Request/Input Contract**

Structured product records include a unique stable ID, name, brand, USD price, description, and comparable specs. Bundled assets are used if included. Exact schema details and specification fields are TBD (ARC-OQ-005).

**Response/Output Contract**

Validated local catalog data supports listing, product lookup, and cart price resolution without a runtime catalog request.

**Error Handling**

Reject malformed catalog data or duplicate IDs before release. Missing IDs at runtime use detail recovery or cart reconciliation rather than fetching replacements. Build-time reads have no side effects and require no retry policy.

## 9. Data Architecture

| ID | Entity | Purpose | System of Record | Classification | Retention | Key Relationships |
|---|---|---|---|---|---|---|
| DATA-001 | Fictional product catalog | Drive discovery, detail views, and cart pricing | Bundled JSON source fixture | Internal demo content (assumption; ARC-OQ-009) | Versioned with the release; retain the prior static build for rollback | Product ID connects catalog entries to cart lines |
| DATA-002 | Saved cart | Restore selections within the same browser profile and origin | Browser-local snapshot for restoration; COMP-003 for current state | Internal demo data (assumption; ARC-OQ-009) | Until emptied, successful checkout clears it, or browser storage is cleared; memory only when persistence is unavailable | Contains product IDs and quantities only; no account IDs or form values |
| DATA-003 | Mock checkout input | Validate the simulated form | No durable record; transient form state only | Treat as Confidential because a participant could enter real details (assumption; ARC-OQ-009) | Current form interaction only; discard on successful submission or leaving the form | Uses the cart summary for display, but is never attached to a cart record or confirmation payload |
| DATA-004 | Hosting and identity operational records | Investigate access and availability failures | Existing company hosting and SSO systems | Existing company classification; designation TBD (ARC-OQ-003) | Existing company policies; no separate demo archive | Platform-level access and failure events only; no shopping events or checkout values |

### Data Migration

- **Required:** No.
- **Approach:** No production data transfer or database migration. Restore and reconcile readable local carts against the active catalog after a deployment or rollback. Discard unreadable data rather than requiring a migration for this demo.

## 10. Security Architecture

### ARD-SEC-001 — Hosting-Layer Access and HTTPS

- **Related Requirements:** PRD-FR-004, PRD-NFR-001

The implementation must:

- Serve protected routes and assets over company-managed HTTPS, authenticate visitors through company SSO at the host, and authorize only the approved stakeholder group.

The implementation must not:

- Embed credentials, identity-provider secrets, or privileged tokens in the React artifact or depend on client-side checks for host authorization.

### ARD-SEC-002 — No Checkout Data Collection

- **Related Requirements:** PRD-FR-007, PRD-FR-008, PRD-NFR-002

The implementation must:

- Label checkout as simulated, ask for fictitious details, and keep entered values only in transient form state. Treat saved cart data as untrusted and validate it before use.

The implementation must not:

- Send checkout values in requests, put them in URLs or logs, store them in browser persistence, collect browser telemetry, request payment details, or create a real order.

### ARD-SEC-003 — Release Dependency Controls

- **Related Requirements:** PRD-NFR-002

The implementation must:

- Scan release dependencies, block release on high or critical findings, and generate an SBOM for each demo release.

The implementation must not:

- Release a static build with unresolved blocking findings or without its SBOM.

### Security Controls

- **Authentication:** Company SSO at the host; no React sign-in implementation.
- **Authorization:** The hosting layer verifies approved stakeholder group membership for protected app routes and assets, including deep links and refreshes.
- **Secrets Management:** The browser bundle holds no secrets. Any credentials for the host-to-SSO integration stay under existing company platform controls; exact mechanism TBD (ARC-OQ-003).
- **Encryption:** HTTPS for delivery and platform sign-in. Checkout data is not written at rest by the app. The cart contains only product IDs and quantities and is not application-encrypted (assumption; ARC-OQ-009). Hosted artifacts and log encryption follow existing company controls; verify details with platform owners (ARC-OQ-003).
- **Audit Logging:** Existing platform logs only, with company operator access and retention policies. No separate log archive and no checkout input, cart details, or shopping-event logging in the app.
- **Dependency/CVE Scanning:** High and critical findings block release (ARD-SEC-003).
- **SBOM:** Required for each demo release; tool and format TBD (ARC-OQ-007).

## 11. Reliability, Performance, and Scalability

### ARD-OPS-001 — Cold Listing Load

- **Target:** Show the product listing within 3 seconds on a cold load after sign-in on both the documented desktop Chrome profile and real mobile Safari profile.
- **Validation Method:** With SSO already established, cold-load the hosted listing under documented, repeatable network conditions. Measure navigation start to visible product listing with browser timing and a visual check, excluding sign-in time (measurement definition assumption; ARC-OQ-004). Record results for each profile; device, browser, viewport, network, and repeat-run protocol are TBD in ARC-OQ-004.

### ARD-OPS-002 — Responsive Flow and Cart Recovery

- **Target:** The complete flow passes on desktop Chrome and real mobile Safari without clipped core controls or page-level horizontal scrolling. With storage enabled, the cart survives refresh and browser restart and does not reappear after it is emptied or successfully checked out. With storage unavailable, cart editing remains usable and a warning is visible.
- **Validation Method:** Run the full shopping journey on each profile, including no-results recovery, cart edits, and correction of invalid checkout input. Run the saved-cart journey with the same browser profile across a restart, test both clear paths, and verify storage failure, unreadable data, and missing-product reconciliation separately.

### ARD-OPS-003 — Demo Rollback Verification

- **Target:** The previous static build can be restored with compatible routing and access configuration, and protected entry and deep-link refresh continue to work after rollback.
- **Validation Method:** Restore the previous artifact and matching configuration in the protected demo environment. Verify authorized access, denial for users outside the group, deep links, and cart restore against the restored catalog.

The demo adds no application server, database, or queue to scale. No traffic-volume, uptime, or recovery-time target was approved; see ARC-OQ-010.

## 12. Observability

- **Logging:** Use existing hosting and SSO access and failure logs; apply existing company operator access and retention policies. Do not create a separate archive.
- **Metrics:** Use existing host availability signals. Record performance and stakeholder task results as test evidence, not browser analytics.
- **Tracing:** No application tracing or browser telemetry. Investigate platform issues using existing host and identity records.
- **Alerting:** Use hosting availability alerts; recipients and escalation path TBD (ARC-OQ-003).
- **Sensitive Data Restrictions:** No checkout values, saved cart contents, or shopper events in application logs, metrics, traces, or alerts. See ARD-SEC-002 and ARD-DEC-005.

## 13. Deployment Architecture

- **Environments:** Local development and one protected stakeholder demo environment. The frontend team owns the demo environment.
- **Deployment Model:** Publish the verified React static artifact to company-managed HTTPS hosting. Apply access controls before serving routes or assets, and support entry-point fallback on app paths.
- **Configuration Management:** Version host routing and access configuration with a reference to the matching static artifact. Keep secrets outside source and the frontend build.
- **Rollback:** Retain the previous static artifact and its compatible versioned configuration. Restore them together when needed and run ARD-OPS-003 checks. Browser-local carts remain in place and reconcile against the restored catalog.
- **Infrastructure as Code:** Keep routing and access policy in versioned declarative configuration; the company platform's format and tooling are TBD (ARC-OQ-003).

## 14. Testing Architecture

### ARD-TEST-001 — Release Verification

Required test levels:

- **Unit tests:** Cover search and intersecting filters, price-band boundaries, cart quantity rules and totals, required fields, and invalid-email handling.
- **Integration tests:** Exercise cart hydration and updates across views, storage read/write/clear failures, unreadable snapshots, unavailable products, empty checkout, invalid checkout without cart mutation, and clearing on successful checkout.
- **Contract tests:** Validate catalog shape and product ID uniqueness before release; verify the host's protected app routes, deep-link fallback, and missing-asset behavior.
- **End-to-end tests:** Automate both PRD journeys: finding a laptop through mock confirmation and returning to a saved cart. The second journey must reopen the same browser profile to verify durable restore, and test that cleared items do not return. Separately verify the full responsive journey on desktop Chrome and real mobile Safari as specified by ARD-OPS-002. A separate accessibility acceptance check is out of scope under CON-004.
- **Security tests:** Verify unauthenticated and unauthorized access handling for routes and assets, absence of checkout data from network requests, URLs and browser storage, and release evidence for scanning and SBOM generation.
- **Performance tests:** Run ARD-OPS-001 on the hosted build after sign-in on both documented profiles.

Minimum quality expectations:

- **Coverage Threshold:** At least 80% branch coverage for catalog filtering, cart rules, and checkout validation, plus passing automated end-to-end tests for both PRD journeys.
- **Blocking Security Severity:** High and critical findings; an SBOM is required for each release.
- **Required Build/Lint Checks:** Production React build succeeds and lint reports no errors. Review lint warnings without making them release blockers.
- **Release Evidence:** Retain build and lint results, coverage and test results, dependency scan and SBOM, and desktop and real-device verification results. Measure the separate stakeholder success gate by recording whether every participant completed the task on either desktop or mobile without presenter help (KPI-001).

## 15. Architecture Constraints

- **ARC-CON-001** — Use the repository-supported React frontend stack. FastAPI is the standard backend option, but is not deployed because CON-001 requires a frontend-only demo.
- **ARC-CON-002** — Use local catalog and product assets only. No application backend, external catalog API, database, real order system, or payment integration (CON-001, CON-004).
- **ARC-CON-003** — Preserve all core shopping steps within fixed capacity. Cut visual polish and extra catalog depth first while retaining enough data to exercise search and filters (CON-002).
- **ARC-CON-004** — Use USD consistently regardless of country. Validate country-neutral fictitious details without payment fields or country-specific postal validation. Do not transmit or persist checkout details (CON-003, CON-004, PRD-NFR-002).
- **ARC-CON-005** — Deliver a limited, company-SSO-protected demo with group authorization, HTTPS, no application sign-in, and no browser telemetry. Use existing company log access and retention policies (ARD-SEC-001, ARD-SEC-002, ARD-DEC-005).
- **ARC-CON-006** — Verify responsive desktop and mobile operation. A separate accessibility acceptance check is not required by this demo (CON-004, PRD-NFR-001).
- **ARC-CON-007** — Apply the agreed release gates for production build, lint, tests, coverage, performance, dependency scanning, and SBOM (ARD-OPS-001, ARD-TEST-001, ARD-SEC-003).

## 16. Risks and Trade-offs

| ID | Risk/Trade-off | Impact | Mitigation |
|---|---|---|---|
| ARC-RISK-001 | A host rewrite or access policy is misconfigured. | A valid deep link fails, or a route or asset bypasses intended group access. | Version host rules, check deep links and assets with authenticated and unauthorized users, and retain the previous compatible configuration. |
| ARC-RISK-002 | Browser storage is blocked, cleared, corrupt, or cannot be updated. | A cart may not restore; a failed clear may leave an older snapshot. | Validate on restore; handle storage failures without blocking the shopping flow; show a warning when changes cannot be saved and test normal clear behavior. |
| ARC-RISK-003 | A new or rolled-back catalog omits products in a saved cart. | A returning shopper sees fewer items. | Reconcile by stable IDs, remove only unavailable items from a readable cart, and tell the shopper what changed. |
| ARC-RISK-004 | Bundled data or assets make cold loads slow on mobile. | The hosted demo misses the 3-second gate. | Start with enough catalog variety to cover the core flow, keep assets local and focused, and measure on real mobile Safari before release. |
| ARC-RISK-005 | A stakeholder enters real information or treats confirmation as a real order. | Potential privacy exposure or mistaken expectations. | Label the form and confirmation as simulated, request fictitious details, omit payments, and verify that form input is not transmitted or stored. |
| ARC-RISK-006 | SSO and hosting logs cannot explain browser-only failures. | Some demo issues require manual reproduction. | Verify both supported profiles beforehand and use stakeholder reports and local reproduction rather than browser telemetry. |

## 17. Open Architecture Questions

| ID | Question | Owner | Status | Decision/Due Date |
|---|---|---|---|---|
| ARC-OQ-001 | Assign the architecture owner, contributors, and named approvers; set the version identifier, last-updated date, and approval dates. | Solution Architect | Open | TBD |
| ARC-OQ-002 | Confirm repository areas, supported React and tool versions, router and concrete paths, and catalog fixture location. | Frontend Lead | Open | Before implementation |
| ARC-OQ-003 | Confirm exact company host, named hosting and identity service owners, SSO integration protocol and stakeholder group, config tooling, secret and encryption controls, log classification, and alert routing. The existing company log access and retention policy decision is settled. | Frontend Lead with company hosting and identity owners | Open | Before hosted deployment |
| ARC-OQ-004 | Document the selected desktop Chrome and real mobile Safari profiles: devices, versions, viewports, repeatable network conditions, cold-cache setup, listing-visible timing method, and repeat-run decision rule. Navigation start to visible listing is the working measurement (assumption). | Frontend Lead | Open | Before responsive and performance verification |
| ARC-OQ-005 | Confirm search fields and match rules, USD band boundaries, and product detail spec fields (PRD OQ-001 and OQ-002). Product-name matching is the minimum (assumption from PRD ASM-001). | Product Owner | Open | Before catalog implementation |
| ARC-OQ-006 | Confirm item-only checkout summary or mock tax and shipping lines, and any upper quantity limit (PRD OQ-003 and OQ-005). Item-only summary is the working behavior (assumption from PRD ASM-002); no business quantity cap has been selected. | Product Owner and Frontend Lead | Open | Before cart and checkout implementation |
| ARC-OQ-007 | Confirm repository-supported validation, test, coverage, dependency scanning, and SBOM tooling and output formats. Quality gates themselves are settled. | Engineering Lead and Security Reviewer | Open | Before release verification |
| ARC-OQ-008 | Confirm team allocation, demo date, and stakeholder roster (PRD OQ-006). | Product Owner and Business Sponsor | Open | Before demo scheduling |
| ARC-OQ-009 | Confirm working classifications for catalog, cart, and transient form input and whether company policy permits an unencrypted browser snapshot containing only product IDs and quantities (assumption). | Security Reviewer | Open | Before hosted demo approval |
| ARC-OQ-010 | Confirm whether the company host has a demo-specific uptime, capacity, or recovery-time obligation beyond the agreed alerting and verified rollback. No numeric target has been specified. | Frontend Lead with hosting service owner | Open | Before hosted demo approval |

## 18. Feature Mapping

| Feature | Relevant Components | Decision IDs | Interface IDs | Security IDs |
|---|---|---|---|---|
| FEAT-001 — Catalog Discovery | COMP-001, COMP-002 | ARD-DEC-001, ARD-DEC-002 | ARD-API-001, ARD-API-002 | ARD-SEC-001 |
| FEAT-002 — Store Navigation | COMP-001 | ARD-DEC-001, ARD-DEC-005 | ARD-API-001 | ARD-SEC-001 |
| FEAT-003 — Shopping Cart | COMP-002, COMP-003, COMP-004 | ARD-DEC-002, ARD-DEC-003 | ARD-API-001, ARD-API-002 | ARD-SEC-001, ARD-SEC-002 |
| FEAT-004 — Mock Checkout | COMP-001, COMP-003, COMP-004, COMP-005 | ARD-DEC-003, ARD-DEC-004 | ARD-API-001 (page delivery only; no checkout submission interface) | ARD-SEC-001, ARD-SEC-002 |

ARD-SEC-003 and ARD-TEST-001 apply to the full release.

## 19. Approval

| Role | Name | Decision | Date |
|---|---|---|---|
| Solution Architect | TBD (ARC-OQ-001) | Pending | TBD (ARC-OQ-001) |
| Security Reviewer | TBD (ARC-OQ-001) | Pending | TBD (ARC-OQ-001) |
| Engineering Lead | TBD (ARC-OQ-001) | Pending | TBD (ARC-OQ-001) |