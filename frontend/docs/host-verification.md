# Protected host verification runbook

**Status: Pending.** Run this on the company-managed protected HTTPS demo only after the
ARC-OQ-003 prerequisite in the [hosting policy](../deploy/hosting-policy.md) is resolved and
the platform-native configuration is paired with the candidate artifact. Local Vite, client
tests, and mocked identities do not qualify. Keep integrated cart and checkout evidence pending
until FEAT-003 and FEAT-004 land.

## Set up the hosted check

Record the origin, candidate commit, immutable build reference, host configuration version,
previous pair, date, and reviewer in the approved company release record. Choose a product ID
present in the candidate and prior builds for a deep link, and select a generated JS or CSS path
from the deployed entry. Obtain separate browser profiles for the three access states below.
For denied requests, do not complete any sign-in redirect; inspect the initial response and
verify that no entry or asset payload was served.

## Access and routing matrix

| Access state | Entry (`/` and `/index.html`) | Deep link (open directly and refresh `/products/<known-id>`) | Existing asset (direct request to generated path) |
| --- | --- | --- | --- |
| Signed out | Platform sign-in required; no app entry. | Sign-in required on direct load and refresh; no app entry. | Sign-in required; no asset bytes. |
| Signed in, outside approved group | Platform denial; no app entry. | Denied on direct load and refresh; no app entry. | Denied; no asset bytes. |
| Signed in, approved group | Returns the deployed SPA entry over HTTPS. | Returns the entry at the requested path; the expected product renders on direct load and refresh. | Returns the deployed file with its expected content type, not the SPA entry. |

Also run these cases:

- **Authorized missing asset:** Request `/assets/host-verification-missing.js` after confirming
  it is absent from the deployed artifact. Expect the host's not-found response, not the SPA
  entry (the host error page itself may be HTML).
- **Authorized route recovery:** Directly open and refresh an unknown nonasset path such as
  `/host-verification-unknown-route`. Expect the entry at the unchanged path, the client recovery
  view, and a working link back to the listing. Smoke direct entry and refresh of `/cart`,
  `/checkout`, and `/confirmation`; direct confirmation must not show a success state without
  valid client state.
- **Delivery boundary:** After authorized requests warm the host cache where applicable, repeat
  the signed-out and out-of-group rows from their isolated profiles. With the host owner, verify
  that plain HTTP and any separately reachable origin or asset endpoint cannot return protected
  content without HTTPS and authorization.
- **Privacy and operations:** With fictitious inputs, inspect URLs and network requests during
  cart edits and mock checkout, and inspect browser persistence and existing host/SSO records
  with their owners. Verify no cart or checkout data travels in requests or URLs or appears in
  logs, and only product IDs and quantities persist for the cart. Confirm existing access/failure
  logging, retention and operator access, and host availability alert routing without adding a
  log archive or browser telemetry.

For each case retain Pass, Fail, or Pending; access-state label; path; response status and
content type; and a sanitized observation of the redirect/denial, returned payload kind, or
rendered view. For a successful asset, compare the response with the file in the paired build.
Reference relevant existing host/SSO events through company controls; do not export raw log
copies. Do not retain cookies, tokens, credentials, entered values, or raw network traces.

## Paired rollback rehearsal (ARD-OPS-003)

1. Before rollback, confirm the prior artifact reference and matching configuration version are
   available. In the authorized browser profile, save a cart on the candidate with a known
   quantity for a product present in both releases. Where the fixture differs, include a product
   absent from the prior catalog and a retained product whose price changed. Record the expected
   outcomes from the prior catalog; identify any reconciliation case the available pair cannot
   exercise as Pending rather than passed.
2. Restore the prior artifact **and** its matching routing/access configuration together on the
   same protected HTTPS origin. Record the active artifact and config references from the host
   and confirm the delivered entry and asset correspond to the restored artifact rather than a
   cached candidate. Do not restore a snapshot of browser storage, clear it, or reseed the cart.
3. Rerun the access matrix against the restored build (use its asset path), including signed-out
   protection, out-of-group denial, approved entry and deep-link refresh. Recheck missing asset
   handling and client route recovery. Keep delivery closed if access protection fails.
4. Reopen the same authorized browser profile on the same origin and verify, before changing the
   cart, that retained items restore with their saved quantities, missing items are removed, and
   totals use prices from the restored catalog. Capture sanitized expected-versus-observed
   outcomes, along with the restored pair, date, reviewer, and matrix results. Leave the rollback
   gate pending until rehearsed successfully on the protected host.
