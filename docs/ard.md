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

Laptop Store is a responsive React single-page application for a mid-market retailer. Company-managed static HTTPS hosting serves the public storefront and routes same-origin API requests to FastAPI. A separate stakeholder test environment retains company SSO and approved-group access. The application includes a small staff interface protected by company SSO and a dedicated staff group.

The frontend and backend use the same versioned, fixed catalog of real laptops. A shared React context and reducer manage the cart, and a separate browser-storage adapter preserves product IDs and quantities across visits in the same browser. FastAPI validates UK checkout details, computes the final amount due on delivery, and records a pending order request in a managed relational database with backups and recovery. Staff reserve stock through the retailer’s existing process, record the reservation before accepting, and send the decision from the retailer’s existing mailbox. Staff hand off accepted orders for delivery and record delivery and collection outcomes. The application takes no online payments and collects no card data.

## 2. Architecture Drivers

- PRD-FR-001, PRD-FR-002, PRD-FR-003 — Use a fixed real catalog with GBP and USD prices, local search, brand and preset price filters, and product details without an external catalog API.
- PRD-FR-004 — Keep navigation clear from listing through checkout, including a return path to Cart.
- PRD-FR-005, PRD-FR-006 — Keep quantities and GBP and USD item totals consistent across views and restore the cart across visits in the same browser.
- PRD-FR-007, PRD-FR-008 — Validate UK delivery details, show the final pay-on-delivery amount before submission, durably record one pending request per submission, and clear the cart only after confirmed receipt or shopper removal.
- PRD-FR-009, PRD-FR-010 — Authorize staff to review requests, record manual stock commitments and customer notifications, and hand off accepted orders and record delivery and collection outcomes.
- PRD-NFR-001, PRD-NFR-002 — Verify responsive operation on desktop and mobile; protect checkout details in transit and at rest and restrict access to order records.
- CON-001, CON-002, CON-003, CON-004 — Use React and a backend, keep the core flow within fixed capacity, display GBP and USD, and support only eligible UK addresses with payment on delivery. No separate accessibility acceptance check is required for the stakeholder demo; applicable live launch obligations still apply.

## 3. Architecture Principles

1. Keep discovery, navigation, and cart editing in the browser. Make the backend authoritative for final pricing, order creation, and order state.
2. Persist only what is needed to restore cart selections. Keep checkout input separate from cart state and storage.
3. Reuse established repository and platform patterns where appropriate.
4. Keep presentation, orchestration, domain, integration, and persistence concerns separated.

## 4. System Context

### 4.1 Actors

- **Stakeholder reviewer** — Opens the protected demo, plays the everyday shopper role, and completes the flow once on desktop or mobile without presenter help.
- **Frontend team** — Builds, verifies, deploys, and rolls back the static artifact; owns the protected demo environment and its versioned configuration.
- **Company hosting and identity operators** — Operate the hosting and SSO services and manage access to their operational logs under existing company policies. Named owners are TBD (ARC-OQ-003).
- **Everyday laptop shopper** — Browses the public storefront, reviews the final amount, and submits a UK delivery request without signing in. Pays on delivery only if the order is accepted and delivered.
- **Store order staff** — Use the protected staff interface, reserve stock outside the application, notify the customer, and arrange delivery and record outcomes.
- **Backend and database operators** — Deploy and operate FastAPI and the managed database, and verify recovery and environment isolation. Named owners are TBD (ARC-OQ-011).

### 4.2 External Systems

| ID | System | Purpose | Interface | Owner |
|---|---|---|---|---|
| EXT-001 | Company-managed static HTTPS hosting | Serve React assets, resolve app route refreshes, route same-origin API traffic, and provide hosting logs and availability alerts | HTTPS static file delivery and API forwarding | Frontend team owns the demo environment; platform service owner TBD (ARC-OQ-003) |
| EXT-002 | Company SSO and group directory | Protect the stakeholder environment and authenticate and authorize staff through a dedicated staff group | Existing host-to-identity integration; protocol and group identifiers TBD (ARC-OQ-003) | Company identity service owner TBD (ARC-OQ-003) |
| EXT-003 | Managed relational database | Store orders, submission deduplication records, and staff action history; provide backups and recovery | Private, encrypted database connection from FastAPI | Backend and database operators; named owners TBD (ARC-OQ-011) |
| EXT-004 | Retailer’s existing stock process | Confirm and reserve stock before acceptance | Staff-operated; reservation evidence recorded in the application, no application integration | Retailer; operational owner TBD (ARC-OQ-013) |
| EXT-005 | Retailer’s existing mailbox | Send customer acceptance or decline | Staff send the message and record that it was sent; no application integration | Retailer; operational owner TBD (ARC-OQ-013) |
| EXT-006 | UK delivery and collection operation | Deliver accepted orders and collect the final amount on delivery | Staff-managed handoff and outcome recording; service and collection methods TBD (ARC-OQ-013) | Retailer and approved delivery recipient, TBD (ARC-OQ-013) |

The browser runs React and provides same-origin storage. Neither the application nor the browser-storage adapter integrates with an external catalog service, payment provider, or analytics endpoint.

## 5. Technology Stack

| Layer | Technology | Version/Constraint | Rationale |
|---|---|---|---|
| Frontend | React | Use the repository-supported React stack; exact versions and routing package TBD (ARC-OQ-002) | Supports responsive views and a shared client-side cart without adding a service. |
| Backend | FastAPI | Repository-supported version and runtime configuration TBD (ARC-OQ-011); served through same-origin routing | Centralizes delivery validation, final pricing, durable order creation, and staff authorization. |
| Data | Versioned structured JSON, browser `localStorage`, transient React form state, and a managed relational database | Validate catalog before release; persist only IDs and quantities in the cart snapshot; store submitted order data server-side. Database engine and version TBD (ARC-OQ-011). | Keeps discovery local while supporting transactional order writes and recovery. |
| Hosting | Company-managed static HTTPS hosting with same-origin API forwarding and company SSO | Separate protected stakeholder and live environments; versioned host and access configuration; platform details TBD (ARC-OQ-003, ARC-OQ-011) | Reuses static delivery and clean routes while isolating test activity and protecting staff access. |

## 6. Logical Architecture

### 6.1 Components

#### COMP-001 — Storefront Shell and Router

- **Responsibility:** Render shared navigation and the listing, detail, cart, checkout, and confirmation routes; provide recovery for unknown routes and product IDs.
- **Inputs:** Browser location and navigation actions; derived cart state; the current attempt’s confirmed order receipt.
- **Outputs:** Active view, shopping links, and recovery navigation. A direct confirmation link must not imply a checkout succeeded when none occurred or fetch order details by reference.
- **Dependencies:** React, COMP-002, COMP-003, COMP-005, and EXT-001.
- **Repository Area:** TBD (ARC-OQ-002).

#### COMP-002 — Catalog and Discovery

- **Responsibility:** Load validated catalog data from the build, apply search and intersecting brand and price filters, and resolve product details by ID. Show GBP and USD pricing and explain manual stock confirmation.
- **Inputs:** Bundled JSON and assets, shopper criteria, and product IDs.
- **Outputs:** Listing and detail view data, labeled price and brand choices, no-results recovery, and product lookups for cart restoration and pricing.
- **Dependencies:** ARD-API-002.
- **Repository Area:** TBD (ARC-OQ-002).

#### COMP-003 — Cart Domain and Provider

- **Responsibility:** Own shared cart state through a React context and reducer. Enforce positive whole-number quantities, merge repeated adds, remove items, and derive GBP and USD item totals from catalog prices and the agreed currency rules.
- **Inputs:** Add, remove, update, restore, and clear actions; current catalog prices.
- **Outputs:** Line items, quantities, subtotals, totals, and empty-cart state for storefront views. Client totals are not authoritative for order creation.
- **Dependencies:** COMP-002 for current products and prices; COMP-004 for persistence. The reducer does not perform storage I/O.
- **Repository Area:** TBD (ARC-OQ-002).

#### COMP-004 — Browser-Storage Adapter

- **Responsibility:** Read, validate, reconcile, save, and clear the browser-local cart; report restore and persistence outcomes to the cart provider.
- **Inputs:** Saved cart data, current catalog IDs, and cart snapshots containing product IDs and quantities only.
- **Outputs:** Restored cart or empty cart, catalog-change notice when unavailable items are removed, and a warning when persistence is unavailable.
- **Dependencies:** Browser `localStorage` and COMP-002 catalog identity.
- **Repository Area:** TBD (ARC-OQ-002).

#### COMP-005 — Real Checkout and Order Receipt

- **Responsibility:** Show the cart summary and UK checkout form; obtain and display the server quote; submit the reviewed quote with the required contact and delivery details; confirm only after a durable write is acknowledged.
- **Inputs:** Current cart, transient name, email, street, city or town, and UK postcode, plus server validation, quote, and submission responses.
- **Outputs:** Text errors with other values retained for correction; the final amount and currency due on delivery; or a pending-stock-review receipt with reference and a cart-clear action. The receipt states that no payment was taken and that payment is due on delivery only if the request is accepted and delivered.
- **Dependencies:** COMP-003, COMP-001, and ARD-API-003. Does not store form values in browser persistence.
- **Repository Area:** TBD (ARC-OQ-002).

#### COMP-006 — Checkout Pricing and Order Service

- **Responsibility:** Validate cart and UK delivery eligibility server-side; calculate an authoritative quote; revalidate it on submission and create or replay a durable pending request without duplicate writes.
- **Inputs:** Product IDs and quantities, delivery inputs needed for pricing, submitted details, quote binding, and submission identifier.
- **Outputs:** Final-price breakdown, field errors, a refreshed quote requiring review, or a minimal receipt for the committed request.
- **Dependencies:** ARD-API-002, ARD-API-003, EXT-003, and approved pricing and delivery configuration (ARC-OQ-012).
- **Repository Area:** TBD (ARC-OQ-011).

#### COMP-007 — Staff Order Review and Fulfillment

- **Responsibility:** Provide a protected staff view and server operations to find requests, record stock checks and reservations, accept or decline, record manual customer notification, and track delivery and payment outcomes.
- **Inputs:** Staff identity and group membership, order reference, stock reservation evidence, decision, notification status, and delivery and collection outcomes.
- **Outputs:** Authorized order view, recorded transitions and action history, and the details needed to hand off an accepted order at the recorded amount. Pending and declined requests are ineligible for fulfillment.
- **Dependencies:** ARD-API-004, EXT-002, EXT-003, and staff workflows with EXT-004, EXT-005, and EXT-006.
- **Repository Area:** TBD (ARC-OQ-002, ARC-OQ-011).

### 6.2 Data Flow

1. EXT-001 serves public routes and assets over HTTPS and forwards API traffic to FastAPI on the same origin. In the stakeholder environment EXT-001 checks access through EXT-002 before serving the React entry point or assets or forwarding API traffic. Staff routes and operations require the dedicated staff group in either environment; FastAPI enforces staff authorization for every protected operation.
2. COMP-002 reads the bundled catalog and applies search, brand, and price criteria together. The listing links to product details by stable product ID.
3. COMP-004 restores the cart before initial state is written back, validates saved data, and reconciles it with COMP-002. COMP-003 uses the restored IDs and quantities to calculate totals from current catalog prices.
4. Cart actions update COMP-003. COMP-004 writes only the cart snapshot. Readable carts retain available products and drop unavailable ones with a notice. Unreadable carts start empty; when storage is unavailable, edits continue in memory with a warning that they will not be saved.
5. COMP-005 blocks checkout for an empty cart and sends only the inputs needed for a quote to COMP-006. The server validates the cart and delivery eligibility and returns the payable breakdown. The shopper reviews that amount before submitting. Invalid input, quote changes, and failed or uncertain writes leave the cart intact. A stale quote requires a new review and explicit submission.
6. COMP-006 commits the order, line and price snapshots, and submission deduplication record together. Only the resulting receipt, including a replay after an uncertain write, triggers COMP-005 to clear the cart through COMP-003 and COMP-004 and discard the form values.
7. Staff review the pending request and check stock. Before accepting, they reserve all requested quantities through EXT-004 and record confirmation and reservation evidence. Staff record the decision, send it from EXT-005, and mark it sent only after sending. Only accepted orders can be handed off to EXT-006. Staff record delivery and payment outcomes separately without changing the accepted amount.

## 7. Architecture Decisions

### ARD-DEC-001 — Static React App with Path-Based Routes and Same-Origin API

- **Status:** Accepted
- **Related Requirements:** PRD-FR-004, PRD-FR-007, PRD-FR-009, PRD-NFR-001, PRD-NFR-002

**Decision**

Serve a static React artifact from company-managed HTTPS hosting. Route API traffic to FastAPI on the same origin. The live shopping routes are public; the stakeholder environment retains hosting-layer company SSO and approved-group authorization. Protect staff routes with company SSO and the dedicated staff group, and enforce staff authorization in FastAPI. Use clean client routes and configure host fallback to the entry point for app routes. Keep missing static assets and API paths distinct from app routes so neither is served fallback HTML.

**Rationale**

Retains clean routes and static hosting without a separate public API origin. Customers can shop as guests while staff and test access remain restricted.

**Consequences**

- Route fallback and access rules must work together on deep links and static assets. The frontend must not implement sign-in or act as an authorization boundary.
- Hosting must forward trusted staff identity without accepting browser-supplied identity assertions or exposing a route around host policy.

**Alternatives Considered**

- A separate public API origin or serving the React build from FastAPI were considered. Same-origin forwarding retains the static delivery model and avoids cross-origin browser access configuration.

### ARD-DEC-002 — Bundle and Validate the Catalog

- **Status:** Accepted
- **Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-FR-003, PRD-FR-005, PRD-FR-007

**Decision**

Bundle the retailer’s structured JSON and any product assets in the frontend release. Validate catalog shape and unique, stable product IDs before release. Derive the frontend and backend catalog artifacts from the same versioned source. Use that catalog for listing, details, eligibility on cart restore, and GBP and USD pricing. The backend catalog and approved currency and delivery rules are authoritative at checkout. GBP payable, indicative USD, and GBP price bands are working assumptions (ARC-OQ-012).

**Rationale**

One catalog source prevents independent price maintenance and avoids a startup dependency on a catalog service. Server validation prevents a stale browser cart from setting the payable amount.

**Consequences**

- Catalog changes require a coordinated release. Reusing an ID for a different product would misidentify saved selections and is not allowed.
- A stale client must reconcile with the server’s current eligible products and prices before submitting an order; changes cannot be silently accepted.

**Alternatives Considered**

- A typed source module or separately fetched static JSON were considered. Bundled JSON keeps discovery local and gives FastAPI a release-time catalog without an external runtime request.

### ARD-DEC-003 — Shared Cart with Isolated Browser Persistence

- **Status:** Accepted
- **Related Requirements:** PRD-FR-004, PRD-FR-005, PRD-FR-006, PRD-FR-008

**Decision**

Use a React context and reducer for shared state and a separate `localStorage` adapter. Save product IDs and quantities, not computed totals. Start empty and discard unreadable saved data where storage permits. For readable data, keep valid items and remove only items no longer in the catalog, with a shopper-visible notice. When the adapter cannot use storage, continue in memory and warn that changes will not be saved. Use a distinct live cart namespace from the prototype and test environments. On a durable receipt, clear the active cart and its snapshot where storage is available.

**Rationale**

One cart keeps all views consistent. Isolating storage lets editing and checkout continue when persistence fails and keeps prototype selections out of live orders.

**Consequences**

- Persistence is specific to the browser profile and origin, not the SSO account. If a storage write or clear fails, the warning must not imply the cart was durably updated.
- Rollback does not roll back browser storage. Catalog reconciliation applies after both deployment and rollback.

**Alternatives Considered**

- Prop drilling or a separate global store add wiring or a dependency for this scope. Blocking on storage failure or resetting an otherwise readable cart would prevent recovery or discard valid selections.

### ARD-DEC-004 — Server-Quoted Checkout and Durable Order Request

- **Status:** Accepted
- **Related Requirements:** PRD-FR-007, PRD-FR-008, PRD-NFR-002

**Decision**

Keep checkout input in form-local React state until it is sent to the backend over HTTPS. Validate required fields and nonempty cart in the UI and revalidate on the server, including UK postcode format and approved service area. The server prices the current order and binds the displayed quote to the priced cart, relevant delivery inputs, and rules. Use integer minor units for monetary amounts and configured rounding for currency conversion (ARC-OQ-012). Do not write an order if the quote no longer applies; return a revised quote or validation error and require renewed review and explicit submission. Record the exact reviewed amount and currency with the order and retain that amount through acceptance and fulfillment.

Use the managed relational database for atomic creation of the pending request and its deduplication record. Reuse the same opaque submission identifier for repeated clicks and uncertain retries of the same submitted request. Database uniqueness enforces one order per identifier. A matching replay returns the original minimal receipt even if pricing rules have since changed; mismatched input for a used identifier cannot create or reveal an order. An authoritative rejection with no write lets the shopper correct the request and submit a new reviewed attempt.

**Rationale**

The customer must see the amount before submitting, and a lost response must not produce another order or a false success. The application does not take payment.

**Consequences**

- Quote calculation and order creation are separate operations. A quote neither reserves stock nor accepts an order.
- Preserve the retry identity across a recoverable interruption of the same attempt without persisting checkout fields in the browser. Exact retry lifetime and reload recovery are TBD (ARC-OQ-014). Clear the cart only on an acknowledged durable receipt.

**Alternatives Considered**

- Browser-only validation and pricing cannot establish a durable order or a trusted amount. Disabling the submit button alone cannot prevent duplicate requests after a lost response.

### ARD-DEC-005 — Versioned Deployment, Environment Isolation, and Server Monitoring

- **Status:** Accepted
- **Related Requirements:** PRD-FR-008, PRD-FR-010, PRD-NFR-001, PRD-NFR-002

**Decision**

Use local development, one protected stakeholder environment, and a separate live environment. Isolate test and live databases, credentials, and fulfillment workflows. Version routing and access configuration with compatible frontend, backend, catalog, and database schema releases. Keep the previous compatible artifacts for rollback. Use existing hosting and SSO logs under existing company access and retention policies, plus backend and database health signals. Add no browser telemetry.

**Rationale**

Stakeholders can verify actual order recording without creating live work or payment collection. Live orders need operational visibility and a rollback path that preserves committed records.

**Consequences**

- Client interaction failures must be reproduced in verification or investigated from stakeholder reports, not from browser telemetry. No separate demo log archive is maintained.
- Application rollback must not restore an older database snapshot over valid orders. Database recovery is a separate operation with verification of order and deduplication integrity.

**Alternatives Considered**

- A shared live and test datastore increases the risk of test requests reaching fulfillment. Console-only configuration makes rollback less reproducible. Client error reporting would add a new data collection path.

### ARD-DEC-006 — Staff Review with Manual Stock Commitment and Notification

- **Status:** Accepted
- **Related Requirements:** PRD-FR-009, PRD-FR-010, PRD-NFR-002

**Decision**

Use the application’s SSO-protected staff interface. Require staff to record evidence of a reservation for all requested quantities from the existing stock process before accepting. The existing process, not the application, prevents the same units from being committed to multiple orders; acceptance verification must demonstrate that control. Store the decision and staff action history in the order database. Staff send the decision through the existing mailbox and record that it was sent. Provide a staff-managed delivery handoff for accepted orders only, and track delivery and collection separately.

**Rationale**

Reuses the retailer’s operating processes without adding an inventory ledger, an email integration, or automated dispatch. The order record preserves what staff decided and whether follow-up remains outstanding.

**Consequences**

- Staff must be able to identify decisions awaiting notification. Recording a send is a staff attestation, not an email delivery guarantee.
- The application rejects conflicting staff updates rather than silently overwriting a decision. The retailer must agree the reservation, notification, and exception procedures before live launch (ARC-OQ-013).

**Alternatives Considered**

- An application stock ledger would introduce a separate inventory source. Automated email would add a service and delivery failure workflow. Neither is needed for the selected manual launch process.

## 8. API and Integration Architecture

### ARD-API-001 — Static Delivery and API Routing

- **Type:** File / HTTPS forwarding
- **Operation/Topic:** HTTPS `GET` for app paths and static assets; forward reserved API paths to FastAPI. Exact routes TBD (ARC-OQ-002, ARC-OQ-011).
- **Provider:** EXT-001
- **Consumers:** Shopper, stakeholder, and staff browsers and COMP-001.
- **Authentication:** Live storefront assets and guest checkout are public; the stakeholder environment and staff routes require their respective company SSO groups. Staff API authorization is also enforced by FastAPI.
- **Versioning:** Versioned static artifact paired with matching host configuration and compatible backend.

**Request/Input Contract**

A browser requests an app path or static asset through the company host, or sends an API request through the same origin. Form values and cart contents are not URL parameters.

**Response/Output Contract**

For permitted app requests, return the corresponding asset or the React entry point. The client resolves product and route state. Forward API responses without applying the SPA fallback. Do not serve protected content to an unauthenticated or unauthorized visitor.

**Error Handling**

Use the platform sign-in or denial flow for protected page access failures. Return the host's missing-asset response for absent assets; show in-app recovery for unknown client routes or products. API authentication, validation, and service failures use API error responses, not app HTML.

### ARD-API-002 — Bundled Catalog Contract

- **Type:** File
- **Operation/Topic:** Build-time JSON import into the React artifact and release-time delivery of the same validated source to FastAPI; file path TBD (ARC-OQ-002).
- **Provider:** Retailer-supplied fixed real catalog, versioned with the application release.
- **Consumers:** COMP-002, COMP-006, and the pre-release catalog validator.
- **Authentication:** No separate runtime authentication. ARD-API-001 governs delivery of frontend artifacts.
- **Versioning:** Ships with the coordinated release. Product IDs remain stable across releases for the same product.

**Request/Input Contract**

Structured product records include a unique stable ID, name, brand, pricing inputs for GBP and USD, description, and comparable specs. Bundled assets are used if included. Exact schema details, specification fields, and currency rules are TBD (ARC-OQ-005, ARC-OQ-012).

**Response/Output Contract**

Validated local catalog data supports listing, product lookup, and cart price resolution without a runtime catalog request. FastAPI resolves and validates order lines against its active catalog.

**Error Handling**

Reject malformed catalog data or duplicate IDs before release. Missing IDs at runtime use detail recovery, cart reconciliation, or a checkout correction response rather than fetching replacements. Build-time reads have no side effects and require no retry policy.

### ARD-API-003 — Guest Quote and Order Submission

- **Type:** HTTPS JSON API
- **Operation/Topic:** Quote a cart for an eligible UK delivery address; submit a reviewed order request. Concrete paths and versioning policy TBD (ARC-OQ-011).
- **Provider:** FastAPI / COMP-006
- **Consumers:** COMP-005.
- **Authentication:** Public guest checkout in live; stakeholder gate in test. A reference is not authentication and there is no public order lookup by reference.

**Request/Input Contract**

Quote accepts product IDs, quantities, and only delivery inputs needed for serviceability and pricing. Submission accepts the reviewed quote binding, cart, required contact and UK delivery fields, and a reusable opaque submission identifier for the same attempt. Client-supplied amounts are not trusted as prices.

**Response/Output Contract**

Quote returns eligible lines and quantities, item total, shipping, applicable tax treatment, final payable amount and currency, and the quote binding. A committed submission or matching replay returns only reference, pending receipt wording or state, and the recorded payable amount and currency; it does not return contact or address fields.

**Error Handling**

Return field-level validation and serviceability errors; reject invalid quantities, unknown products, empty carts, and mismatched replays. If the quote changes before a write, return the updated price or corrective action without creating an order. On uncertain outcomes, retry the same attempt with the same identifier. Price validation and request creation must not allow concurrent retries to create multiple orders.

### ARD-API-004 — Staff Order Operations

- **Type:** HTTPS JSON API
- **Operation/Topic:** List and retrieve requests, record stock and decision, record notification, and update delivery and collection outcomes. Concrete paths and versioning policy TBD (ARC-OQ-011).
- **Provider:** FastAPI / COMP-007
- **Consumers:** Staff interface.
- **Authentication:** Verified company SSO identity and dedicated staff group enforced by FastAPI; stakeholder access alone is insufficient.

**Request/Input Contract**

Staff operations take an order reference and the inputs for the requested action. Acceptance requires stock confirmation and recorded reservation evidence for all requested quantities. Updates identify the order state or revision being acted on so concurrent changes are not lost.

**Response/Output Contract**

Return only order data necessary for the authorized operation and the resulting recorded state. Accept and hand off at the original final amount. Expose delivery handoff information only for accepted orders. Record the actor and outcome of state changes, including manual notification and collection.

**Error Handling**

Deny unauthorized access without revealing order data. Reject invalid transitions, conflicting updates, and fulfillment actions on pending or declined orders. Return the current state to authorized staff for review after a conflict. Retrying an already applied action must not duplicate the transition or change the amount.

## 9. Data Architecture

| ID | Entity | Purpose | System of Record | Classification | Retention | Key Relationships |
|---|---|---|---|---|---|---|
| DATA-001 | Real product catalog | Drive discovery, detail views, cart pricing, and checkout validation | Versioned retailer-supplied source distributed to React and FastAPI | Public storefront content | Versioned with the release; retain the prior static build for rollback | Stable product ID connects catalog entries to cart and order lines |
| DATA-002 | Saved cart | Restore selections within the same browser profile and origin | Browser-local snapshot for restoration; COMP-003 for current state | Working classification TBD (ARC-OQ-009) | Until emptied, successful checkout clears it, or browser storage is cleared; memory only when persistence is unavailable | Contains product IDs and quantities only; no account IDs or form values |
| DATA-003 | Checkout input | Validate contact and UK delivery details and submit an order request | Transient form state and request processing before submission; accepted input becomes part of DATA-005 after a durable write | Confidential personal data (working classification; ARC-OQ-009) | No application persistence before submission; discard form values on successful submission or leaving the form | Separate from cart storage; submitted contact and address attach only to the order |
| DATA-004 | Hosting and identity operational records | Investigate access and availability failures | Existing company hosting and SSO systems | Existing company classification; designation TBD (ARC-OQ-003) | Existing company policies; no separate demo archive | Platform-level access and failure events only; no shopping events or checkout values |
| DATA-005 | Order request and line snapshots | Preserve order reference, customer and delivery details, products, quantities, price breakdown, final amount and currency, and current order state | EXT-003 | Contains confidential personal data (working classification; ARC-OQ-009) | Approved order and backup retention rules TBD before live launch (ARC-OQ-009) | Immutable reviewed price snapshot; links to submission record and staff action history |
| DATA-006 | Submission deduplication record | Bind an opaque submission identifier to a validated request and durable receipt | EXT-003 | Restricted operational data (working classification; ARC-OQ-009) | Retry and retention policy TBD (ARC-OQ-014); recovery must preserve the binding for replayable orders | Unique per submission; written atomically with DATA-005; request binding does not store duplicate raw form data |
| DATA-007 | Staff order action history | Record stock commitment, decision, notification, delivery, and collection actions | EXT-003 | Restricted operational data (working classification; ARC-OQ-009) | Approved retention rules TBD (ARC-OQ-009) | Relates order reference to actor, action, and time; no full address or email copied into the history |

### Data Migration

- **Required:** Manage the new relational schema through versioned migrations. No import of fictional orders or mock checkout details.
- **Approach:** Do not import prototype cart snapshots into the live cart namespace. Restore and reconcile valid live carts against the active catalog after deployment or rollback. Keep database migrations compatible with the release rollback window; preserve committed orders and deduplication records. Keep test and live records separate.

## 10. Security Architecture

### ARD-SEC-001 — Hosting-Layer Access and HTTPS

- **Related Requirements:** PRD-FR-004, PRD-NFR-001, PRD-NFR-002

The implementation must:

- Serve routes, assets, and API traffic over HTTPS. Authenticate and authorize stakeholder test access at the host through the approved company SSO group; keep live shopper pages and guest checkout public. Protect staff routes through the separate staff group and apply ARD-SEC-004 to staff APIs.

The implementation must not:

- Embed credentials, identity-provider secrets, or privileged tokens in the React artifact or depend on client-side checks for host authorization.

### ARD-SEC-002 — Checkout Data Protection

- **Related Requirements:** PRD-FR-007, PRD-FR-008, PRD-NFR-002

The implementation must:

- Treat saved cart data as untrusted and validate it before use. Send only necessary quote and order data through encrypted requests. Restrict access to stored personal data, encrypt it at rest including in backups, and apply approved retention and disposal rules. Present the applicable privacy information before submission. Use test details in the stakeholder environment.

The implementation must not:

- Put checkout values in URLs, browser persistence, general application or platform logs, traces, or alerts; collect browser telemetry or payment details; or expose order data through a public reference lookup.

### ARD-SEC-003 — Release Dependency Controls

- **Related Requirements:** PRD-NFR-002

The implementation must:

- Scan release dependencies, block release on high or critical findings, and generate an SBOM for each demo and live release covering the frontend and backend artifacts.

The implementation must not:

- Release a build with unresolved blocking findings or without its SBOM.

### ARD-SEC-004 — Staff Authorization and Public Write Controls

- **Related Requirements:** PRD-FR-008, PRD-FR-009, PRD-FR-010, PRD-NFR-002

The implementation must:

- Validate trusted identity and dedicated staff group membership on every staff API request. Prevent direct access that bypasses the trusted identity path, reject client-supplied identity claims, and protect staff mutations from cross-site request forgery when using browser session credentials.
- Apply server-side validation and bounded public write traffic, redact request bodies and submission identifiers from operational logs, and record authorized staff changes in a restricted audit history.

The implementation must not:

- Treat a public order reference, frontend route guard, or membership in the stakeholder group as staff authorization. Disclose staff order details or personally identifying data in replay responses.

### Security Controls

- **Authentication:** Company SSO at the host for protected test and staff access; guest shopping and checkout in live; no React sign-in implementation.
- **Authorization:** The host checks the applicable company group on protected routes, including deep links and refreshes. FastAPI independently enforces staff API authorization and limits database access to the service and approved operators.
- **Secrets Management:** The browser bundle holds no secrets. Host integration and backend database credentials stay under platform controls outside source and build artifacts; exact mechanisms TBD (ARC-OQ-003, ARC-OQ-011).
- **Encryption:** HTTPS for delivery, platform sign-in, and checkout; encrypted backend-to-database connections and encrypted order storage and backups. The cart contains only product IDs and quantities and is not application-encrypted (assumption; ARC-OQ-009). Hosted artifacts and log encryption follow existing company controls; verify details with platform owners (ARC-OQ-003).
- **Audit Logging:** Existing platform logs plus restricted staff action history. Do not copy form values, cart contents, or raw request bodies to operational logs. Apply approved access and retention rules to the action history and database backups.
- **Dependency/CVE Scanning:** High and critical findings block release (ARD-SEC-003).
- **SBOM:** Required for each demo and live release; tool and format TBD (ARC-OQ-007).

## 11. Reliability, Performance, and Scalability

### ARD-OPS-001 — Cold Listing Load

- **Target:** Show the product listing within 3 seconds on a cold load on both the documented desktop Chrome profile and real mobile Safari profile. Exclude sign-in time in the protected stakeholder environment.
- **Validation Method:** Cold-load the hosted listing under documented, repeatable network conditions, with SSO already established where required. Measure navigation start to visible product listing with browser timing and a visual check, excluding sign-in time (measurement definition assumption; ARC-OQ-004). Record results for each profile; device, browser, viewport, network, and repeat-run protocol are TBD in ARC-OQ-004.

### ARD-OPS-002 — Responsive Flow and Cart Recovery

- **Target:** The complete flow passes on desktop Chrome and real mobile Safari without clipped core controls or page-level horizontal scrolling. With storage enabled, the cart survives refresh and browser restart and does not reappear after it is emptied or an order request is successfully submitted. With storage unavailable, cart editing remains usable and a warning is visible.
- **Validation Method:** Run the full shopping journey on each profile, including no-results recovery, cart edits, invalid checkout correction, review of the final amount, and durable pending receipt. Run the saved-cart journey with the same browser profile across a restart, test both clear paths, and verify storage failure, unreadable data, and missing-product reconciliation separately.

### ARD-OPS-003 — Rollback Verification

- **Target:** Restore the previous compatible frontend and backend artifacts and routing and access configuration without losing orders or resetting the database. Protected entry and deep-link refresh continue to work after rollback.
- **Validation Method:** Rehearse rollback in the protected stakeholder environment. Verify authorized access, denial for users outside the relevant groups, deep links, cart reconciliation, and continued access to orders and their submission deduplication records. Verify live routing rules separately without sending test requests into live fulfillment.

### ARD-OPS-004 — Order Durability and Recovery

- **Target:** Confirm success only after durable commit; repeated and concurrent submissions of the same attempt create one order. Backups and recovery preserve the payable snapshot, order history, and submission binding for restored orders.
- **Validation Method:** In the isolated test environment, exercise database write failure, loss of the response after commit, and concurrent retries. Restore a backup into an isolated target and verify order, price, state, and deduplication integrity before serving traffic. Verify the staff can distinguish a failed delivery or uncollected payment from a delivered and paid order (KPI-003).

No numeric checkout latency, traffic-volume, uptime, recovery-time, or recovery-point target has been approved; see ARC-OQ-010 and ARC-OQ-011.

## 12. Observability

- **Logging:** Use existing hosting and SSO access and failure logs; apply existing company operator access and retention policies. Do not create a separate archive. Record backend routing, quote and write outcomes, and staff API failures without request bodies; keep staff action history separate from general logs.
- **Metrics:** Use existing host availability signals and backend and database health and error signals. Record performance and stakeholder task results as test evidence, not browser analytics.
- **Tracing:** No browser telemetry. Correlate server-side failures using non-sensitive request identifiers; do not use order references, checkout fields, or submission identifiers as trace identifiers.
- **Alerting:** Use hosting availability alerts and add alerts for backend availability, persistent order-write failures, and failed database backups; recipients and escalation path TBD (ARC-OQ-003, ARC-OQ-011).
- **Sensitive Data Restrictions:** No checkout values, saved cart contents, or shopper events in general application logs, metrics, traces, or alerts. See ARD-SEC-002 and ARD-DEC-005.

## 13. Deployment Architecture

- **Environments:** Local development, one protected stakeholder environment, and a separate public live environment with protected staff access. The frontend team owns the demo environment. Use isolated databases and credentials and prevent test handoff or mailbox activity from reaching live fulfillment or real customers.
- **Deployment Model:** Publish the verified React static artifact to company-managed HTTPS hosting and forward same-origin API paths to FastAPI. Connect FastAPI to the environment’s managed relational database over a private encrypted connection. Apply protected-route policies before serving content and support entry-point fallback only for app paths.
- **Configuration Management:** Version host routing and access configuration, backend and schema releases, and the matching catalog and quote rules. Keep secrets outside source and the frontend build. Do not enable live submission until approved currency, shipping, tax, privacy, and staff procedures are in place.
- **Rollback:** Retain previous compatible static and backend artifacts and versioned configuration. Restore them together when needed and run ARD-OPS-003 checks. Browser-local carts remain in place and reconcile against the restored catalog. Do not roll back committed orders with the application; use the verified database recovery procedure only for data recovery.
- **Infrastructure as Code:** Keep routing and access policy in versioned declarative configuration; include backend, database, backup, and environment isolation configuration controls. The company platform's format and tooling are TBD (ARC-OQ-003, ARC-OQ-011).

## 14. Testing Architecture

### ARD-TEST-001 — Release Verification

Required test levels:

- **Unit tests:** Cover search and intersecting filters, price-band boundaries, cart quantity rules and GBP and USD totals, currency rounding, required fields, email and postcode validation, serviceability, tax and shipping calculation, and staff transition rules.
- **Integration tests:** Exercise cart hydration and updates across views, storage read/write/clear failures, unreadable snapshots, unavailable products, empty checkout, invalid checkout without cart mutation, and clearing on confirmed durable receipt. Exercise stale quotes, wrong or changed amounts, uncertain write outcomes, matching and mismatched retries, concurrent submissions, and concurrent staff updates. Verify declined requests cannot proceed to delivery.
- **Contract tests:** Validate catalog shape and product ID uniqueness before release and check compatible catalog pricing across artifacts. Verify public and protected routing, deep-link fallback, missing-asset behavior, API error responses, and quote, submission, and staff request/response contracts.
- **End-to-end tests:** Automate the three PRD journeys: submitting a real request in test, returning to a saved cart, and staff review and fulfillment state changes. Reopen the same browser profile for saved-cart verification and test both clear paths. Separately verify the full responsive journey on desktop Chrome and real mobile Safari under ARD-OPS-002. Run controlled staff verification of stock reservation, acceptance and decline notifications, and delivery and collection recording at the unchanged amount (KPI-003). A separate accessibility acceptance check is out of scope for the stakeholder demo under CON-004; verify applicable live launch obligations before enabling live submissions.
- **Security tests:** Verify public shopping access, stakeholder and staff group boundaries, staff API authorization, no public lookup of another shopper’s details, encrypted submission, and absence of checkout data in browser persistence, URLs, or operational logs. Verify test/live isolation and evidence for dependency scanning and SBOM generation.
- **Performance tests:** Run ARD-OPS-001 on the hosted build on both documented profiles.
- **Recovery tests:** Run ARD-OPS-003 and ARD-OPS-004 in isolation and verify order data and retry integrity after rollback or restore.

Minimum quality expectations:

- **Coverage Threshold:** At least 80% branch coverage for catalog filtering, cart rules, and checkout validation, plus passing automated end-to-end tests for all three PRD journeys.
- **Blocking Security Severity:** High and critical findings; an SBOM is required for each release.
- **Required Build/Lint Checks:** Production React build succeeds, backend release build checks pass, and lint reports no errors. Review lint warnings without making them release blockers.
- **Release Evidence:** Retain build and lint results, coverage and test results, dependency scan and SBOM, desktop and real-device verification results, and order workflow and recovery verification. Measure the separate stakeholder success gate by recording whether every participant completed the task on either desktop or mobile without presenter help (KPI-001).

## 15. Architecture Constraints

- **ARC-CON-001** — Use the repository-supported React frontend stack and FastAPI backend (CON-001).
- **ARC-CON-002** — Use a fixed real catalog and local product assets, with no external catalog API. Use a managed relational database for real order records. Do not add online payment integration, an automated stock confirmation integration, or external address verification (CON-001, CON-004).
- **ARC-CON-003** — Preserve all core shopping steps within fixed capacity. Cut visual polish and extra catalog depth first while retaining enough data to exercise search and filters (CON-002).
- **ARC-CON-004** — Display GBP and USD. Validate UK contact and delivery details, quote the final payable amount with shipping and applicable taxes before submission, and collect no online payment details. Securely transmit and store only the personal data needed for the order, separate from browser cart storage (CON-003, CON-004, PRD-NFR-002).
- **ARC-CON-005** — Use public HTTPS storefront hosting with same-origin API routing, company SSO and group authorization for test and staff access, and no application sign-in or browser telemetry. Isolate test and live data and operations. Use existing company platform log access and retention policies (ARD-SEC-001, ARD-SEC-002, ARD-SEC-004, ARD-DEC-005).
- **ARC-CON-006** — Verify responsive desktop and mobile operation. A separate accessibility acceptance check is not required by this demo (CON-004, PRD-NFR-001). Applicable live launch obligations are not waived.
- **ARC-CON-007** — Apply the agreed release gates for production build, lint, tests, coverage, performance, dependency scanning, and SBOM (ARD-OPS-001, ARD-TEST-001, ARD-SEC-003).

## 16. Risks and Trade-offs

| ID | Risk/Trade-off | Impact | Mitigation |
|---|---|---|---|
| ARC-RISK-001 | A host rewrite or access policy is misconfigured. | A valid deep link or API call fails, or a protected route bypasses intended group access. | Version host rules, distinguish API from SPA paths, verify public and protected routes with authorized and unauthorized users, and enforce staff API authorization server-side. |
| ARC-RISK-002 | Browser storage is blocked, cleared, corrupt, or cannot be updated. | A cart may not restore; a failed clear may leave an older snapshot. | Validate on restore; handle storage failures without blocking the shopping flow; show a warning when changes cannot be saved and test normal clear behavior. |
| ARC-RISK-003 | A new or rolled-back catalog omits products in a saved cart. | A returning shopper sees fewer items. | Reconcile by stable IDs, remove only unavailable items from a readable cart, and tell the shopper what changed. |
| ARC-RISK-004 | Bundled data or assets make cold loads slow on mobile. | The hosted demo misses the 3-second gate. | Start with enough catalog variety to cover the core flow, keep assets local and focused, and measure on real mobile Safari before release. |
| ARC-RISK-005 | Live contact details are exposed, or test requests reach live fulfillment. | Privacy exposure or unintended delivery and collection. | Restrict order access and logging, encrypt order storage and backups, isolate test and live data and operations, and use test contact details in stakeholder verification. |
| ARC-RISK-006 | SSO and hosting logs cannot explain browser-only failures. | Some demo issues require manual reproduction. | Verify both supported profiles beforehand and use stakeholder reports and local reproduction rather than browser telemetry. |
| ARC-RISK-007 | A stale quote or lost submission response causes a price mismatch or duplicate order. | The shopper could receive the wrong amount or multiple orders. | Revalidate the reviewed quote before writing, snapshot the amount, enforce transactional deduplication, and replay the original receipt for the same request. |
| ARC-RISK-008 | Staff accept without a valid external stock commitment, or omit a notification or outcome. | Two orders can be promised against the same stock, or the customer may not know the decision. | Require reservation evidence, verify the existing stock commitment process, record notification separately, and make outstanding follow-up visible to staff. |
| ARC-RISK-009 | A delivery or collection fails. | Staff may mistake incomplete fulfillment for a delivered and paid order. | Track delivery and collection independently, preserve the agreed amount, and verify the retailer’s exception procedure before launch. |
| ARC-RISK-010 | Rollback or database restore loses the binding between a committed order and its submission identifier. | A retry may create a duplicate or a committed request may be missed by staff. | Roll back application artifacts without reverting committed data; recover and verify order and deduplication records together before reopening submissions. |

## 17. Open Architecture Questions

| ID | Question | Owner | Status | Decision/Due Date |
|---|---|---|---|---|
| ARC-OQ-001 | Assign the architecture owner, contributors, and named approvers; set the version identifier, last-updated date, and approval dates. | Solution Architect | Open | TBD |
| ARC-OQ-002 | Confirm repository areas, supported React and tool versions, router and concrete paths, and catalog fixture location. Include the staff interface and updated checkout routes. | Frontend Lead | Open | Before implementation |
| ARC-OQ-003 | Confirm exact company host, named hosting and identity service owners, SSO integration protocol and stakeholder and staff groups, same-origin forwarding and trusted identity controls, config tooling, secret and encryption controls, log classification, and alert routing. The existing company log access and retention policy decision is settled. | Frontend Lead with company hosting and identity owners | Open | Before hosted deployment |
| ARC-OQ-004 | Document the selected desktop Chrome and real mobile Safari profiles: devices, versions, viewports, repeatable network conditions, cold-cache setup, listing-visible timing method, and repeat-run decision rule. Navigation start to visible listing is the working measurement (assumption). | Frontend Lead | Open | Before responsive and performance verification |
| ARC-OQ-005 | Confirm search fields and match rules, price-band currency and boundaries, and product detail spec fields (PRD OQ-001, OQ-002, and OQ-007). Product-name matching is the minimum (assumption from PRD ASM-001). | Product Owner | Open | Before catalog implementation |
| ARC-OQ-006 | Confirm any upper quantity limit (PRD OQ-005). No business quantity cap has been selected. The mock summary question is superseded; real pricing rules are tracked in ARC-OQ-012. | Product Owner and Frontend Lead | Open | Before cart and checkout implementation |
| ARC-OQ-007 | Confirm repository-supported validation, test, coverage, dependency scanning, and SBOM tooling and output formats for frontend and backend. Quality gates themselves are settled. | Engineering Lead and Security Reviewer | Open | Before release verification |
| ARC-OQ-008 | Confirm team allocation, demo date, and stakeholder roster (PRD OQ-006). | Product Owner and Business Sponsor | Open | Before demo scheduling |
| ARC-OQ-009 | Confirm cart, checkout, order, submission, and staff history classifications; acceptability of the unencrypted cart snapshot; and approved privacy notice, access, retention, backup disposal, and live launch compliance controls (PRD OQ-010). | Security Reviewer with Product Owner | Open | Before hosted approval for applicable controls; before live launch for order data and live obligations |
| ARC-OQ-010 | Confirm whether the company host has a demo-specific uptime, capacity, or recovery-time obligation beyond the agreed alerting and verified rollback. No numeric target has been specified. | Frontend Lead with hosting service owner | Open | Before hosted demo approval |
| ARC-OQ-011 | Confirm the FastAPI runtime, API paths and versioning policy, managed database provider and engine, schema and backup tooling, backend hosting, named operators, alert routing, and live capacity and recovery objectives. Confirm live support and rollout ownership (PRD OQ-011). | Engineering Lead with platform and database owners | Open | Before deployment design is finalized; validate recovery before live launch |
| ARC-OQ-012 | Approve payable and display currency rules, price source and rounding, serviceable UK areas and address rules, shipping charges, and tax/VAT treatment and presentation. GBP payable, indicative USD, and GBP price bands are working assumptions only. Confirm fixed-catalog price update ownership (PRD OQ-007, OQ-008, OQ-011). | Product Owner and Business Sponsor | Open | Before pricing and checkout implementation |
| ARC-OQ-013 | Confirm which reservation evidence staff record, how the external process prevents double commitment, review turnaround and mailbox procedures, approved delivery recipients and collection methods, and handling of partial availability, failed delivery, uncollected payment, cancellations, and returns (PRD OQ-009). | Retailer operations with Product Owner | Open | Before fulfillment verification |
| ARC-OQ-014 | Define quote and retry lifetimes, reload recovery for an uncertain submission without browser-stored form values, and deduplication retention aligned with privacy and database recovery. Do not allow a replay supported by the workflow to create a second order because its record expired. | Engineering Lead and Security Reviewer | Open | Before checkout implementation |

## 18. Feature Mapping

| Feature | Relevant Components | Decision IDs | Interface IDs | Security IDs |
|---|---|---|---|---|
| FEAT-001 — Catalog Discovery | COMP-001, COMP-002 | ARD-DEC-001, ARD-DEC-002 | ARD-API-001, ARD-API-002 | ARD-SEC-001 |
| FEAT-002 — Store Navigation | COMP-001 | ARD-DEC-001, ARD-DEC-005 | ARD-API-001 | ARD-SEC-001 |
| FEAT-003 — Shopping Cart | COMP-002, COMP-003, COMP-004 | ARD-DEC-002, ARD-DEC-003 | ARD-API-001, ARD-API-002 | ARD-SEC-001, ARD-SEC-002 |
| FEAT-004 — Real Checkout | COMP-001, COMP-003, COMP-004, COMP-005, COMP-006 | ARD-DEC-002, ARD-DEC-003, ARD-DEC-004, ARD-DEC-005 | ARD-API-001, ARD-API-002, ARD-API-003 | ARD-SEC-001, ARD-SEC-002, ARD-SEC-004 |
| FEAT-005 — Order Review and Fulfillment | COMP-007 | ARD-DEC-001, ARD-DEC-005, ARD-DEC-006 | ARD-API-001, ARD-API-004 | ARD-SEC-001, ARD-SEC-002, ARD-SEC-004 |

ARD-SEC-003 and ARD-TEST-001 apply to the full release.

## 19. Approval

| Role | Name | Decision | Date |
|---|---|---|---|
| Solution Architect | TBD (ARC-OQ-001) | Pending | TBD (ARC-OQ-001) |
| Security Reviewer | TBD (ARC-OQ-001) | Pending | TBD (ARC-OQ-001) |
| Engineering Lead | TBD (ARC-OQ-001) | Pending | TBD (ARC-OQ-001) |