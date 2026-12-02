# Product Requirements Document (PRD)

## Document Metadata

- **Product/Application:** Laptop Store
- **Document ID:** PRD-LAPTOP-STORE
- **Version:** Draft
- **Status:** Draft
- **Owner:** TBD
- **Contributors:** TBD
- **Last Updated:** TBD

---

## 1. Executive Summary

Laptop Store is a responsive React storefront for a mid-market retailer. Shoppers can browse a fixed catalog of real laptops, narrow options by brand and budget, inspect a product, manage a cart, and submit a real order request for UK delivery. The storefront shows prices in pounds and US dollars. Checkout shows the final amount due before submission. Staff manually confirm stock before accepting each order, and customers pay on delivery, not online. A backend records order requests and supports staff review and fulfillment.

## 2. Problem Statement

The retail team needs a storefront customers can use to request real laptop orders without staff guiding them through checkout. Shoppers need to know the full amount they will pay and whether their request has been accepted. Staff need to verify stock before promising delivery. The experience is designed for everyday shoppers who want to narrow laptop choices by brand and budget. No shopper research or analytics are available, so this is a design focus, not a verified customer pain point. Stakeholder verification does not establish how customers will behave in a live store.

## 3. Product Vision

An everyday shopper can start with a brand or budget in mind, find a suitable laptop, and submit a real UK delivery order request on desktop or mobile without needing instructions from a presenter. The shopper knows the final amount due before submitting and can distinguish a request awaiting stock review from an accepted order payable on delivery.

## 4. Goals and Success Measures

### 4.1 Goals

- Demonstrate the complete shopping flow without presenter assistance.
- Help shoppers narrow a real laptop catalog by brand and preset price bands, then inspect product details before adding an item.
- Verify the full flow on desktop and mobile while preserving all core capabilities within fixed team capacity.
- Enable staff to review each order request against actual stock, communicate the decision, and fulfill accepted UK orders with payment on delivery.

### 4.2 Success Measures

| ID | Measure | Baseline | Target | Measurement Method |
|---|---|---:|---:|---|
| KPI-001 | Unassisted stakeholder completion | Not measured | 100% of participating stakeholders | Give each participant the same shopping task to complete once on either desktop or mobile in a test environment. Record device, whether they reached order-request confirmation, and any presenter help. Count a pass only if they complete the task without help. |
| KPI-002 | Responsive end-to-end verification | Not measured | Full flow passes on both desktop and mobile | The team runs the full journey separately on desktop and mobile, including cart changes, recovery from invalid checkout input, and creation of a pending order request at the displayed final total. |
| KPI-003 | Order review and fulfillment verification | Not measured | In-stock and unavailable outcomes both pass; an accepted order can be fulfilled and its delivery payment outcome recorded | Run controlled requests through staff review. Verify the shopper receives the correct decision in each case and that an accepted request carries the same final amount into delivery and payment collection. |

## 5. Scope

### 5.1 In Scope

- **Must:** Product Listing, Product Detail, Cart, real Checkout, and order-request confirmation, with clear navigation between shopping steps.
- **Must:** Fixed catalog of real laptops with multiple brands and price points; search, brand filtering, preset price bands, and product details that help shoppers compare options. Show prices in GBP and USD.
- **Must:** Add and remove items, update quantities, maintain an accurate cart, and preserve it across visits in the same browser until emptied or successfully checked out.
- **Must:** Validate contact and UK delivery details; show useful empty states; support desktop and mobile layouts.
- **Must:** Show the final payable amount, including shipping fees and applicable taxes, before submission. Record real order requests and support manual stock review, customer notification, UK delivery, and payment on delivery.
- **Should:** Retain additional catalog depth where capacity permits. Cut depth before cutting any core flow, while keeping enough variety to exercise brand and price filters.
- **Could:** Add visual polish after the core flow is ready. Defer it first if capacity is tight.

### 5.2 Out of Scope

- External catalog APIs, automated stock confirmation, online payments, or card fields in the storefront.
- Shipping outside the UK or customer pickup at launch.
- External address verification.
- A separate accessibility acceptance check for the stakeholder demo. This does not waive any accessibility obligations for live launch.
- Workflows tailored to spec-first shoppers or business procurement teams; this release prioritizes everyday retail shoppers.

## 6. Personas and Users

### PERSONA-001 — Everyday Laptop Shopper

- **Description:** A retail shopper narrowing laptop options by brand and budget.
- **Primary Need:** Find relevant laptops, understand what each offers, and review the final amount due before requesting delivery. Know whether the order has been accepted and when payment is due.
- **Key Pain Point:** Narrowing choices without having to inspect every product individually (assumption; not validated by shopper research).

### PERSONA-002 — Stakeholder Reviewer

- **Description:** A stakeholder who plays the shopper role during prelaunch verification.
- **Primary Need:** Complete the same end-to-end shopper journey independently on either desktop or mobile in a test environment.
- **Key Pain Point:** The team needs a safe way to review real checkout behavior without triggering live fulfillment or payment collection.

### PERSONA-003 — Store Order Staff

- **Description:** Staff responsible for reviewing order requests, checking stock, and coordinating UK delivery and payment collection.
- **Primary Need:** See the submitted items, contact and delivery details, and final amount; accept only after verifying stock; communicate the decision and track fulfillment and payment outcomes.

## 7. Assumptions and Dependencies

### Assumptions

- ASM-001 — Product-name matching is the minimum search behavior (assumption); broader search matching remains open in OQ-001.
- ASM-003 — Launch ships within the UK only, with GBP as the amount payable on delivery and USD shown as an indicative equivalent, not a second payment option (assumption; OQ-007). Until currency behavior is confirmed, price bands use GBP (assumption; OQ-007).

### Dependencies

- DEP-001 — The retailer supplies a fixed catalog of real products, prices, and any product assets. The catalog must include enough brand and price variation to exercise combinations and no-result states.
- DEP-002 — The same-browser persistence scenario depends on browser storage remaining available across visits.
- DEP-003 — The team needs a test build, desktop and mobile test environments, and participating stakeholders to measure success.
- DEP-004 — The retailer needs authorized staff, a way to verify and commit stock manually, a durable order record, a customer contact channel, and a UK delivery operation that can collect payment on delivery.
- DEP-005 — The retailer must approve serviceable UK areas, shipping and applicable tax rules, and currency rules before live checkout is enabled (OQ-007, OQ-008).

## 8. Functional Requirements

### PRD-FR-001 — Browse the Catalog

- **Priority:** Must
- **Feature:** FEAT-001
- **Persona:** PERSONA-001

**Requirement**

The system shall display a fixed catalog of real laptops with multiple brands and price points. Availability shall be subject to manual stock confirmation.

**Business Rationale**

Shoppers need enough variety to make brand and budget meaningful choices without mistaking a listing for a guarantee of stock.

**Acceptance Criteria**

1. On initial load, the Product Listing shows real laptops from multiple brands at different prices, with a product name, brand, and GBP and USD prices visible for each item. The currency payable on delivery is distinguishable from any indicative display currency.
2. With no search or filters applied, all products in the fixed catalog are available to browse. Catalog content loads without a request to an external catalog API.
3. The storefront tells shoppers that staff confirm stock before accepting an order and does not represent an unverified item as guaranteed available.

---

### PRD-FR-002 — Search and Filter Laptops

- **Priority:** Must
- **Feature:** FEAT-001
- **Persona:** PERSONA-001

**Requirement**

The system shall let shoppers search the catalog and apply brand and preset price-band filters, separately or together. Each price band shall show its currency.

**Business Rationale**

The primary shopper needs to narrow choices by brand and budget without opening every listing.

**Acceptance Criteria**

1. Searching for a catalog product by name returns that product; entering a query that matches no products shows a no-results message.
2. A selected brand excludes other brands. A selected price band excludes products outside the displayed bounds in the band's labeled currency. With search, brand, and price filters active together, every result satisfies all active criteria.
3. The no-results state offers a way to remove search and filter criteria. Clearing all criteria restores the complete catalog.

---

### PRD-FR-003 — View Product Details

- **Priority:** Must
- **Feature:** FEAT-001
- **Persona:** PERSONA-001

**Requirement**

The system shall provide a product detail view with the selected laptop's identity, GBP and USD prices, descriptive information, comparable specifications, and an Add to Cart action.

**Business Rationale**

Shoppers need enough information to decide whether a laptop suits them before adding it.

**Acceptance Criteria**

1. Opening a laptop from the listing shows the matching name, brand, GBP and USD prices, and that laptop's description and specifications. The identity and prices match the listing.
2. Moving between different product details displays the information for the selected product rather than stale details. Shoppers can return to the listing from the detail view.

---

### PRD-FR-004 — Navigate the Shopping Flow

- **Priority:** Must
- **Feature:** FEAT-002
- **Persona:** PERSONA-001

**Requirement**

The system shall provide clear navigation between Product Listing, Product Detail, Cart, and Checkout, including a way to move back from Checkout to Cart.

**Business Rationale**

Stakeholders must be able to find the next step and recover from detours without presenter help.

**Acceptance Criteria**

1. A shopper can navigate from the listing to a product detail, reach Cart, proceed from a nonempty Cart to Checkout, and return from Checkout to Cart without using browser navigation.
2. Navigating away from a nonempty cart and returning to it leaves the selected items and quantities intact unless the shopper changed them or completed checkout.

---

### PRD-FR-005 — Manage the Cart

- **Priority:** Must
- **Feature:** FEAT-003
- **Persona:** PERSONA-001

**Requirement**

The system shall let shoppers add and remove laptops, update item quantities, and see item totals recalculated in GBP and USD.

**Business Rationale**

Shoppers must be able to review and adjust the purchase before checkout.

**Acceptance Criteria**

1. Adding a laptop makes the selected product and its GBP and USD unit prices visible in Cart with a positive quantity. Adding the same laptop again increases the total quantity of that laptop rather than replacing the first addition.
2. For an accepted quantity change, the resulting quantity is a positive whole number, each line subtotal in the payable currency equals unit price multiplied by quantity, and the cart item total equals the sum of all line subtotals. The equivalent item total in the indicative currency updates under the agreed conversion and rounding rules. The cart never displays a negative, fractional, or invalid quantity.
3. Removing an item excludes it from the cart and total. Removing the last item shows an empty-cart message and a way back to the listing.

---

### PRD-FR-006 — Persist the Cart Across Visits

- **Priority:** Must
- **Feature:** FEAT-003
- **Persona:** PERSONA-001

**Requirement**

The system shall restore cart items and quantities on subsequent visits in the same browser, until the shopper empties the cart or successfully submits an order request.

**Business Rationale**

Shoppers can pause or refresh without losing their selections.

**Acceptance Criteria**

1. With browser storage enabled, refreshing the page and restarting the same browser both restore the items and quantities from the last cart edit.
2. After the last item is removed or an order request is successfully submitted, a refresh or later visit in the same browser does not restore the cleared items.

---

### PRD-FR-007 — Validate Checkout and Show the Final Amount

- **Priority:** Must
- **Feature:** FEAT-004
- **Persona:** PERSONA-001

**Requirement**

The system shall collect the contact and delivery details needed to process a real UK order request. Before submission, it shall show the final amount and currency due on delivery, including any shipping fees and applicable taxes. Checkout shall explain that acceptance is subject to manual stock confirmation and shall omit online payment fields.

**Business Rationale**

Shoppers need to know exactly what they will pay on delivery before requesting an order and must not mistake submission for acceptance or payment.

**Acceptance Criteria**

1. With a nonempty cart, Checkout shows the same items, quantities, and item total as Cart. It collects name, email, street, city or town, and a UK postcode, identifies the UK as the delivery country, and does not offer another delivery country. It does not ask for card or other online payment details.
2. A blank or whitespace-only required field, malformed email, invalid postcode format, or unsupported delivery area prevents submission. The page explains the issue in text, preserves other entered values for correction, and leaves the cart unchanged.
3. Opening Checkout with an empty cart does not allow submission. The page explains that items are needed and provides a way to resume shopping.
4. For a supported address, the shopper sees the item total, shipping charge or indication that shipping is free, how applicable taxes are treated without double counting, and the final amount and currency due on delivery. The shopper cannot submit while that amount is unknown. If the amount changes before the request is recorded, Checkout shows the new amount and requires the shopper to submit again.

---

### PRD-FR-008 — Submit an Order Request and Confirm Receipt

- **Priority:** Must
- **Feature:** FEAT-004
- **Persona:** PERSONA-001

**Requirement**

The system shall durably record a valid order request with its final total and delivery details, confirm receipt, and clear the cart. Receipt shall not imply acceptance, dispatch, or payment.

**Business Rationale**

Shoppers need proof their request reached the store, and staff need a reliable record to review without duplicate orders.

**Acceptance Criteria**

1. Submitting valid details with a nonempty cart creates a pending-stock-review record with an order reference, submitted items and quantities, contact and delivery details, and the final amount and currency shown before submission.
2. The receipt shows the order reference, final amount and currency due if accepted, and states that stock review is pending, no payment was taken, and payment is due on delivery only if the order is accepted and delivered. It offers a way back to the listing. Cart is empty after successful submission.
3. If the request cannot be recorded, Checkout does not show success or clear the cart. It shows a recoverable error. If the outcome is uncertain, retrying the same submission or clicking submit repeatedly does not create a duplicate request; a retry after a successful write returns the existing reference.

---

### PRD-FR-009 — Review Stock and Decide the Order Request

- **Priority:** Must
- **Feature:** FEAT-005
- **Persona:** PERSONA-003

**Requirement**

The system shall let authorized staff review pending requests, record their stock check, and accept or decline each request. The shopper shall be informed of the outcome through the agreed contact workflow.

**Business Rationale**

A fixed catalog does not establish live availability. Staff must verify stock before the retailer commits to delivery.

**Acceptance Criteria**

1. Staff can retrieve a pending request by its reference and review its items, quantities, contact and delivery details, and final payable amount. An acceptance cannot be recorded without staff confirming availability for all requested quantities.
2. When staff confirm stock and accept the request, the recorded status changes to accepted. The customer receives the acceptance, the same order reference and final payable amount, and an explanation that payment is due on delivery.
3. When staff decline a request because stock is insufficient, the recorded status changes to declined. The customer is told the request was not accepted and no payment is due. The request does not proceed to fulfillment.

---

### PRD-FR-010 — Fulfill Accepted Orders and Record Delivery Payment

- **Priority:** Must
- **Feature:** FEAT-005
- **Persona:** PERSONA-003

**Requirement**

The system shall support the retailer's handoff of accepted orders for UK delivery and let authorized staff record delivery and payment outcomes against the order.

**Business Rationale**

A real order must be deliverable and the retailer must be able to tell whether the amount due was collected.

**Acceptance Criteria**

1. Staff can retrieve the delivery details, items, quantities, and final amount and currency to collect for an accepted order. Pending or declined requests are not eligible for fulfillment.
2. Staff can record successful delivery and collection at the agreed amount. When delivery fails or payment is not collected, the order remains distinguishable from a delivered and paid order; the handling policy is open in OQ-009.

## 9. Non-Functional Requirements

### PRD-NFR-001 — Responsive Shopping Flow

- **Category:** Accessibility
- **Priority:** Must

**Requirement**

The system shall keep core shopping content and controls usable on desktop and mobile layouts.

**Acceptance Criteria**

1. At the agreed desktop and mobile test viewport sizes (OQ-004), a tester can complete browsing, filtering, product detail review, cart edits, and real checkout in a test environment without clipped core controls or page-level horizontal scrolling. This verifies responsive layout, not a separate accessibility audit.

### PRD-NFR-002 — Protect Checkout and Order Details

- **Category:** Privacy
- **Priority:** Must

**Requirement**

The system shall transmit checkout details securely and retain only the personal data needed to process orders under the retailer's approved privacy and retention rules. Access to order details shall be restricted to authorized staff and approved operational recipients as needed to process the order.

**Acceptance Criteria**

1. Checkout submissions use an encrypted connection. Browser storage used for cart persistence contains no entered name, email, or shipping address.
2. An unauthorized user cannot retrieve order details through staff interfaces or by entering another shopper's order reference. Checkout does not collect card details.
3. Before live launch, the retailer verifies that customers can see the applicable privacy information before submitting and that stored order data is handled under the approved access and retention rules (OQ-010).

## 10. User Journeys

### JOURNEY-001 — Find a Laptop and Submit an Order Request

1. Open Product Listing, search for a laptop, and narrow the results using a brand and a preset price band.
2. Inspect a matching product's details and add it to Cart.
3. Review Cart, adjust a quantity, and remove an unwanted item while retaining at least one laptop for checkout.
4. Open Checkout, submit incomplete or invalid details in the test environment, and correct the fields identified by the form.
5. Review the final amount due on delivery and submit valid delivery details. See the receipt and order reference, verify that stock review is pending, and verify that Cart is empty.

**Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-FR-003, PRD-FR-004, PRD-FR-005, PRD-FR-007, PRD-FR-008, PRD-NFR-001, PRD-NFR-002

### JOURNEY-002 — Return to a Saved Cart

1. Add a laptop, change its quantity, and close the browser before checkout.
2. Reopen the site in the same browser and open Cart.
3. Verify that the selection and quantity were restored. Remove the last item and verify that the empty state offers a return to the listing and that a later visit does not restore the item.

**Related Requirements:** PRD-FR-004, PRD-FR-005, PRD-FR-006

### JOURNEY-003 — Review Stock and Fulfill an Accepted Order

1. Staff open the pending request and manually check stock for the requested items and quantities.
2. If stock is unavailable, staff decline the request and notify the customer that no payment is due. The request does not proceed to delivery.
3. If stock is available, staff accept the order and notify the customer of the decision and the unchanged final amount due on delivery.
4. Staff hand the accepted order off for UK delivery and record the delivery and payment outcomes.

**Related Requirements:** PRD-FR-008, PRD-FR-009, PRD-FR-010, PRD-NFR-002

## 11. Feature Breakdown

### FEAT-001 — Catalog Discovery

- **Summary:** Fixed catalog of real laptops, product search, brand and price-band filters, no-results recovery, and product details with GBP and USD pricing.
- **Priority:** Must
- **Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-FR-003, PRD-NFR-001
- **Expected Spec File:** `specs/FEAT-001-catalog-discovery.spec.md`

### FEAT-002 — Store Navigation

- **Summary:** Clear navigation through listing, details, cart, and checkout on desktop and mobile.
- **Priority:** Must
- **Related Requirements:** PRD-FR-004, PRD-NFR-001
- **Expected Spec File:** `specs/FEAT-002-store-navigation.spec.md`

### FEAT-003 — Shopping Cart

- **Summary:** Cart editing, GBP and USD item totals, empty-cart recovery, and same-browser persistence.
- **Priority:** Must
- **Related Requirements:** PRD-FR-005, PRD-FR-006, PRD-NFR-001
- **Expected Spec File:** `specs/FEAT-003-shopping-cart.spec.md`

### FEAT-004 — Real Checkout

- **Summary:** UK delivery validation, final pay-on-delivery total, secure order-request submission, receipt pending stock review, and cart clearing without online payment.
- **Priority:** Must
- **Related Requirements:** PRD-FR-007, PRD-FR-008, PRD-NFR-001, PRD-NFR-002
- **Expected Spec File:** `specs/FEAT-004-real-checkout.spec.md`

### FEAT-005 — Order Review and Fulfillment

- **Summary:** Authorized staff review, manual stock confirmation, acceptance or decline, customer notification, and delivery and payment outcome recording.
- **Priority:** Must
- **Related Requirements:** PRD-FR-009, PRD-FR-010, PRD-NFR-002
- **Expected Spec File:** `specs/FEAT-005-order-review-and-fulfillment.spec.md`

## 12. Constraints

- CON-001 — Build a responsive React frontend using a fixed real catalog and a backend that securely records and supports processing real order requests.
- CON-002 — Team capacity is fixed. Reduce visual polish and catalog depth before cutting any core flow. The capacity allocation and demo date are unresolved (OQ-006).
- CON-003 — Display GBP and USD prices. GBP is payable on delivery and USD is indicative (assumption; OQ-007). Label price-band currency and distinguish the final payable amount from any indicative equivalent.
- CON-004 — Ship only to supported UK addresses. Take payment on delivery; do not include online payment fields. Use test details for stakeholder verification and keep test requests out of live fulfillment. No separate accessibility check is required for the demo.

## 13. Risks

| ID | Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|---|
| RISK-001 | Fixed team capacity squeezes out part of the end-to-end flow. | High | Medium | Deliver and verify the core flow before expanding the catalog or polishing the visuals. |
| RISK-002 | Browser settings block or clear local storage, preventing cart restoration. | Medium | Medium | Verify persistence in the demo browser and resolve behavior when storage is unavailable before the demo. |
| RISK-003 | Live checkout exposes customer contact or delivery details, or test requests reach live fulfillment. | High | Not assessed | Restrict access to order details, verify secure handling and retention, and isolate test orders from live operations. |
| RISK-004 | Stakeholder completion is interpreted as evidence of customer usability or conversion. | Medium | Medium | Report the demo as unassisted task completion for the participating stakeholders only; note the absence of shopper research and analytics. |
| RISK-005 | A shopper mistakes a pending request for an accepted order, or staff accept orders against the same stock. | High | Not assessed | Distinguish receipt from acceptance and require a manual stock commitment process before acceptance. |
| RISK-006 | Display currency, shipping fees, or tax treatment causes a mismatch between the checkout amount and the amount collected. | High | Not assessed | Label currencies, verify the final payable amount before submission, and carry that amount through acceptance and delivery. |
| RISK-007 | A delivery is refused, fails, or ends without payment. | Not assessed | Not assessed | Agree the delivery and collection process before launch, and record delivery and payment outcomes separately from order acceptance. |

## 14. Open Questions

| ID | Question | Owner | Status | Decision/Due Date |
|---|---|---|---|---|
| OQ-001 | Beyond product names, which fields and partial-match rules should search support? | Product Owner | Open | Before catalog implementation |
| OQ-002 | What are the preset price-band labels and boundaries in the agreed filter currency, how are boundary prices handled, and which specification fields appear in product details? | Product Owner | Open | Before catalog implementation |
| OQ-003 | Should the mock summary show only the item total, or also display mock tax or shipping lines? | Product Owner | Superseded | Real checkout shows the final amount, including any shipping fees and applicable taxes, before submission. |
| OQ-004 | Which desktop and mobile browser and viewport combinations form the demo acceptance matrix? | Frontend Lead | Open | Before responsive verification |
| OQ-005 | What should the cart show when browser storage is unavailable, and are there any upper quantity limits? | Product Owner and Frontend Lead | Open | Before cart implementation |
| OQ-006 | What team allocation, demo date, and stakeholder roster should the team plan around? | Product Owner and Business Sponsor | Open | Before demo scheduling |
| OQ-007 | Is GBP the only currency collected on delivery and USD an indicative display, or are both payable? How are GBP and USD prices set, updated, and rounded, and which currency drives price bands? | Product Owner and Business Sponsor | Open | Before pricing and checkout implementation |
| OQ-008 | Which UK areas and address formats are supported, what shipping charges apply, and what tax or VAT treatment and presentation must the retailer use to quote the final amount? | Product Owner and Business Sponsor | Open | Before checkout implementation |
| OQ-009 | Who reviews orders and commits stock, which customer contact channel and review turnaround should the store use, and which delivery service and payment-on-delivery methods will it support? How should staff handle partial availability, failed delivery, uncollected payment, cancellations, and returns? | Product Owner and Business Sponsor | Open | Before fulfillment verification |
| OQ-010 | What privacy notice, data access and retention rules, customer terms, and applicable UK consumer and accessibility obligations must be approved for live launch? | Product Owner and Business Sponsor | Open | Before live launch |
| OQ-011 | Who owns updates to the fixed catalog and prices, who owns live support, and when is the first live launch? | Product Owner and Business Sponsor | Open | Before live rollout scheduling |

## 15. Release and Rollout Considerations

- **Target Release:** First live UK storefront release following stakeholder verification; scheduling is open (OQ-011).
- **Rollout Approach:** Verify the full flow separately on desktop and mobile in a test environment before stakeholders attempt it independently. Before enabling live order submissions, verify staff stock review, customer notification, UK delivery, payment collection, and handling of failed outcomes. Resolve launch-critical pricing, shipping, and operational policies and obtain approval for applicable privacy, consumer, and accessibility requirements.
- **Migration Considerations:** No migration of fictional orders or mock checkout details. Keep test and live order records separate, and verify that stale prototype cart entries cannot become live order lines for a different product or unreviewed price.
- **Training/Support Considerations:** Give test participants a task and test checkout details, not step-by-step instructions. Record any presenter assistance and do not count assisted attempts as passes. Before launch, prepare staff to review stock, notify customers, arrange delivery, and handle unsuccessful deliveries or collections.

## 16. Definition of Product Success

The product is successful when:

- Every participating stakeholder completes the full shopper task once on either desktop or mobile without presenter help in the test environment.
- The team verifies the full flow separately on desktop and mobile, including checkout error recovery, and verifies cart restoration and clearing across visits.
- Staff demonstrate that a real order request can be reviewed against stock, declined without fulfillment or accepted at the originally shown amount, and that an accepted order can proceed to delivery with its collection outcome recorded.
- All Must-priority requirements are accepted.
- Required quality, security, and compliance outcomes are evidenced, including protection of checkout details, no collection of online payment details, and verification that the final amount shown before submission is the amount due on delivery for accepted orders. No separate accessibility check is required for the stakeholder demo; applicable live launch obligations still apply.

## 17. Approval

| Role | Name | Decision | Date |
|---|---|---|---|
| Product Owner | TBD | Pending | TBD |
| Business Sponsor | TBD | Pending | TBD |