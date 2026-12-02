# FEAT-002 hosted prerequisites

FAC-003 is pending unless `e2e/.tmp/navigation-hosted/settings.json` exists. Do not provide
local preview URLs, synthetic SSO responses, or personal accounts. Resolve ARC-OQ-003 and
coordinate the approved company-managed demo and test profiles first. Do not retain raw traces,
screenshots, videos, credentials, or storage-state files as evidence.

In the ignored `e2e/.tmp/navigation-hosted/` directory, supply:

- `settings.json`: `origin` (the approved HTTPS origin, no trailing slash); `signedOut` and
  `outOfGroup` (each with its expected integer `status` and a `locationPattern` or `bodyPattern`
  regex string identifying the platform's actual sign-in or denial response).
- `approved.json` and `out-of-group.json`: Playwright storage states for separate test profiles.
  The approved state must start with an empty cart. A fresh context supplies the signed-out
  profile. Follow the platform owner's rules for handling and deleting these files.
- `active/`: exact files from the currently deployed build, including `index.html` and its
  generated module. The seeded missing script must not exist in this build.

For the optional rollback scenario, also supply `candidate/` and `previous/` containing the
exact verified build files, and `settings.json`'s `rollback.candidate` and `rollback.previous`
objects, each with the paired immutable `artifact` and `configuration` reference strings.
Begin with the candidate live and coordinate with the hosting operator. Once the test has saved
the candidate cart, it writes `rollback-request.json` in the ignored directory. The operator
restores both references on the same protected origin, verifies the active pair using company
controls, then writes `rollback-complete.json` with the same `nonce`, `origin`, `artifact`, and
`configuration`. This file is an operator handoff, not a substitute for verifying the deployed
entry/script bytes and access outcomes. Keep the browser state intact during the rehearsal.
