# Protected demo hosting policy

This versioned policy defines the static delivery contract for FEAT-002 / REQ-003
(ARD-API-001, ARD-DEC-005, ARD-SEC-001). It is not executable host configuration.

## Deployment prerequisite

**Hosted gate: Pending (ARC-OQ-003).** Before hosted deployment, the Frontend Lead and
company hosting and identity owners must confirm the company-managed HTTPS host and origin,
named service owners, approved stakeholder group, SSO protocol, configuration format and
tooling, secrets and encryption controls, log classification, and availability alert recipients
and escalation. Then check in the platform-native routing/access configuration and pair its
exact version with the immutable reference to the verified static build. Do not publish on an
unprotected origin while these decisions are pending. Hosted approval requires passing evidence
from the [host verification runbook](../docs/host-verification.md); local preview is not SSO evidence.

## Request policy, in order

1. **Require company-managed HTTPS** for the app and company sign-in. Plain HTTP must not deliver
   any artifact content. The static interface serves reads only (`GET`); it has no cart or
   checkout submission endpoint. Neither the URL nor the request (including its body) carries
   cart contents or checkout data.
2. **Authorize before serving any artifact bytes.** Require a valid company SSO session and
   confirmed membership in the approved group for every read, including `/`, `/index.html`, deep
   links, static files, and fallback requests. Without a session use the platform sign-in flow;
   with a session but without approved membership use the platform denial response. If the host
   cannot verify session or membership, fail closed. Do not rely on the React router, UI, or
   referer for access control. Apply the same protection to cache hits and prevent direct public
   access to the underlying artifact origin or alternate asset URLs.
3. **Resolve assets before SPA fallback.** Map the build's generated asset namespace (`/assets/`
   for the current build), emitted file paths, and any other configured static paths to the exact
   file in the paired build. Reserve static namespaces and file paths so an absent asset, including
   one from an older build, receives the host's not-found response, never the SPA entry. Serve
   existing assets with their file content type.
4. **Serve `index.html` for app navigation.** Serve it for `/`, `/products/:productId`, `/cart`,
   `/checkout`, `/confirmation`, and unknown nonasset paths. Keep the requested path so the app
   can resolve the route or show recovery. Serving the entry at `/confirmation` does not imply a
   completed checkout; route state and guards belong to the client. The paths are working
   decisions under ARC-OQ-002 and must stay aligned with the paired build.

## Operations and rollback

- Keep host-to-identity credentials under company platform controls. Do not embed credentials
  in source, deployment configuration, or the browser bundle. Hosted artifact and log encryption
  follow company controls confirmed with the platform owners.
- Use existing host and SSO access/failure logs under existing company access and retention
  policies, and use existing host availability alerts. Do not add a log archive, browser
  telemetry, or logging of cart contents, checkout values, or shopper events.
- Retain the prior immutable static artifact and its matching versioned routing/access
  configuration as a pair. Restore both on the same protected origin without exposing a public
  or mismatched intermediate release. If protection cannot be maintained, keep delivery closed
  until the pair is restored. Do not clear, replace, or roll back browser storage. Verify that
  the same-profile cart reconciles against the restored build's catalog (ARD-OPS-003).
