---
name: security-headers
description: 'Use when adding code or a dependency that evaluates strings (eval, new Function) or uses WebAssembly, iframes, popups or permission-gated navigator APIs, when changing or deploying Trezor Suite web security headers (including connect-popup/bootstrap.html), or when diagnosing CSP/Permissions-Policy blocking or Sentry CSP violations. Covers production-header preview, deployment and release tracking.'
---

# Web Security headers

## Overview

`suite-app/web-app/constants/webSecurityHeaders.ts` holds the target headers. The local preview serves them, but development, staging and production get them only when they are deployed by hand in the AWS console, by the process below. Until then an environment can send different values, so check what it sends with `curl -sI <url>` and never copy deployed values back into the file.

## Rules

- Code must run under the production CSP: no `eval`, `new Function` or string timers, including in new dependencies.
- A new permission-gated browser API needs its Permissions-Policy directive enabled in `webSecurityHeaders.ts` and a rationale entry below.
- Verify with the production-header preview, not the dev server.

## Header sets

The headers differ per path. `getSecurityHeadersByPath()` maps the paths that have their own set, and the preview server (`suite-app/web-app/preview.vite.config.mts`) looks the request path up there:

- Suite web, every path not in the map: `getSecurityHeaders()`.
- `connect-popup/bootstrap.html`: `getConnectPopupBootstrapSecurityHeaders()`. Third-party pages embed it in an iframe and connect-web opens it as a popup, so it leaves out `frame-ancestors`, `x-frame-options`, `cross-origin-opener-policy` and `permissions-policy`. Check it by framing both pages from another origin: the Suite page must be blocked, the bootstrap page must load.

To give another path its own headers, add a function for its set and an entry in `getSecurityHeadersByPath()`.

A change to the shared headers changes every set, so test the connect popup flows too and send every set for deployment.

## Process of editing security headers (for any environment)

The goal is to have consistent security headers across all environments.

1. Update the security headers in the `suite-app/web-app/constants/webSecurityHeaders.ts` file.
    - Run `yarn workspace @suite-app/web-app build:preview` with connected Trezor device.
    - Test all relevant user flows locally first.
        - Define relevant user flow scenarios.
        - Those which aren't covered by existing e2e tests, test manually via chrome-devtools MCP (or Playwright MCP) with trezor-user-env MCP.
        - Document in PR what flows have been left for e2e testing and which have been tested and their results.
        - Include the connect popup flows (a third-party page using `@trezor/connect-web`), they run under the `connect-popup/bootstrap.html` header set.
2. Once everything is verified locally, the author asks @vdovhanych (Tali) to deploy the headers to development first, timed as below. Prepare the message for the author to send:
    - Development serves one header set for every branch path (`develop`, PR previews and any other path), so time the request by the direction of the change. A relaxation (the new set allows more) goes out before the code that needs it is merged. A tightening (the new set blocks more) goes out only after its code is merged and develop is deployed. PR previews that aren't rebased onto that develop break until they are, so tell the team before the deployment.
    - Name the target environment, usually development (staging and production follow the release, see step 3).
    - Paste the whole output of `yarn workspace @suite-app/web-app print-security-headers`: every header set with the paths it applies to (see [Header sets](#header-sets)), as `<header-name>: <header-value>` lines. Never send partial values. The author owns the change, Tali only copies the values to the respective fields and environment.
3. Verify the deployment and the release process
    - Before the deployment, capture the baseline of CSP violation kinds for the target environment (see [Monitoring CSP violations in Sentry](#monitoring-csp-violations-in-sentry)).
    - Set-up watchdog to monitor security headers violations in the development environment via Sentry MCP.
    - Ask author what's the priority of the security header change, i.e. how often you should report it.
        - Low: daily
        - Medium: hourly
        - High: asap (no more often than every 5 minutes, reports reach Sentry with a delay)
    - Report any violations according to the specified priority.
    - Report only violation kinds (directive plus blocked URL) that weren’t there before deploy, or a jump in rate.
    - Before requesting the staging deployment, compare the development violations against the baseline once more and report the result.
    - Track the release (see [Release tracking](#release-tracking)) with a scheduled task running daily, because the release takes weeks and outlives the session. Create it together with the development deployment request, since no session may be running when the PR is merged: each run reads `mergedAt`, and the release checks start once it's set. Its prompt must include the PR number, the Sentry queries and the baseline. Each run notifies the author:
        - when QA approves the change (`Status` is `✅ Approved`),
        - when the sprint freezes (the `Release` iteration ends), asking when the headers should be deployed to staging and production.
    - After the staging and production deployments, monitor their violations for the period the author sets, then delete the scheduled task.

## Monitoring CSP violations in Sentry

- Only CSP violations reach Sentry. Browsers send them via `report-uri` / `report-to` to the `trezor-suite` project (organization `satoshilabs`) as `event.type:csp` events. `permissions-policy` has no `report-to` and `reporting-endpoints` defines only `csp-endpoint`, so Permissions-Policy violations are never reported. Cover them by the flow testing in step 1.
- CSP events have no `environment`, because the report URL has no `sentry_environment` parameter. Filter by the page URL instead:
    - development: `event.type:csp url:https://dev.suite.sldev.cz/suite-web/develop/*` (PR previews share the host under their own branch path)
    - production: `event.type:csp url:https://suite.trezor.io/web/*`
    - staging: `event.type:csp url:https://staging-suite.trezor.io/web/*` (the host is behind the VPN, so checking its headers with `curl` works only from there)
- Baseline: before the deployment, list the environment's violation kinds over the last 7 days, grouped by `effective-directive` and `blocked-uri` with `count()`. Environments have violations before any change (e.g. in 2026-11 development reported a steady `script-src` `eval` violation), so "report any violation" would always fire.
- `connect-popup/bootstrap.html` reports under its own URL (`url:*connect-popup/bootstrap.html*`). In 2026-11 production reported a steady `img-src` violation of `https://suite.trezor.io/favicon.ico` there (TREZOR-SUITE-1D53): the page had no icon link, and `/favicon.ico` redirects to `trezor.io`, which `https://*.trezor.io` doesn't cover. The bootstrap template now links the Suite favicon, so the violation should stop once that is deployed.
- Reports reach Sentry with a delay: browsers batch Reporting API reports for up to about a minute and Sentry needs time to ingest them. Checking more often than every 5 minutes finds nothing extra. Violations appear only after someone uses the affected flow, so low-traffic environments need a longer watch, not a shorter interval.
- Watchdog by priority:
    - High: a Sentry issue alert on new `event.type:csp` issues for the environment's URL (persistent Sentry configuration, so get the author's OK before creating it), or `/loop 5m` while the flows are being tested.
    - Medium: `/loop 1h` in the session.
    - Low: a desktop scheduled task running daily. Each run starts with fresh context, so its prompt must include the query and the baseline.
    - `/loop` and session cron jobs end with the session (cron jobs also expire after 7 days), so watches longer than a working session use a scheduled task or a Sentry alert.
    - Check what this environment can schedule before promising a watch. If it can't schedule anything, tell the author and hand over the queries and the baseline to check by hand.

## Release tracking

The release state is on the Suite board (organization project 58). The PR's own item decides: the merge sets its `Status` (`.github/workflows/bot-needs-qa.yml` runs only in `trezor/trezor-suite`), while linked issues can live in another repository, such as `trezor/trezor-suite-private`, where nothing updates them. `repository { nameWithOwner }` in the query tells them apart.

- `Status`: the merge sets `🤝 Needs QA` (or `✅ Approved` with the `no-QA` label), QA sets `✅ Approved`.
- `Release`: the iteration of the sprint. The freeze is its end (start date plus duration), when `release/<title>` branches from develop, e.g. `release/26.11` branched on 2026-11-05 from the `26.11` iteration that ended on 2026-11-04.

The query reads the board, so it needs a GitHub token with the `read:project` scope (the `project` scope includes it). `gh auth status` lists the token's scopes. If it's missing, ask the author to run `gh auth refresh -h github.com -s read:project`, which needs a browser sign-in. Without the scope GitHub answers with an `INSUFFICIENT_SCOPES` error, not an empty list. An error doesn't mean the PR has no board item, so don't conclude that, and don't create or skip the tracking task, until the query runs with the scope. `fieldValueByName` returns `null` for a field name the board doesn't have, so a `null` `status` or `release` on an item that exists means the field was renamed: check the field names on the board.

```sh
gh api graphql -F pr=<PR number> -f query='query($pr: Int!) {
  repository(owner: "trezor", name: "trezor-suite") {
    pullRequest(number: $pr) {
      mergedAt
      projectItems(first: 5) { nodes { ...item } }
      closingIssuesReferences(first: 5) { nodes { number repository { nameWithOwner } projectItems(first: 5) { nodes { ...item } } } }
    }
  }
}
fragment item on ProjectV2Item {
  project { number }
  status: fieldValueByName(name: "Status") { ... on ProjectV2ItemFieldSingleSelectValue { name } }
  release: fieldValueByName(name: "Release") { ... on ProjectV2ItemFieldIterationValue { title startDate duration } }
}'
```

## Commands

- Build the web app and serve it with the security headers: `yarn workspace @suite-app/web-app build:preview`, or `yarn suite:build:web:preview` from the root. Always build before the preview: `yarn workspace @suite-app/web-app preview` alone serves whatever `./build` holds, or answers 404 on every page when there's no build.
- Print every header set with its paths, ready to send for deployment: `yarn workspace @suite-app/web-app print-security-headers`

## script-src Rationale

- `'wasm-unsafe-eval'` lets WebAssembly compile. Suite Sync needs it: Evolu runs SQLite as WebAssembly in its Db worker.
- Page code must not depend on it, because the planned next step allows it only for the Suite Sync worker. That's why web resolves Cardano Serialization Lib to its asm.js build (`suite-app/web-app/webpack.config.ts`).

## Permissions-Policy Rationale (Enabled Directives)

- `usb=(self)`:
    - `packages/connect/src/index.browser.ts` (`window.navigator.usb.requestDevice(...)`)
    - `packages/transport/src/transports/webusb.browser.ts`
- `camera=(self)`:
    - `packages/suite/src/components/suite/modals/ReduxModal/UserContextModal/QrScannerModal/CameraQRReader.tsx` (`react-zxing` camera scanner used for QR input)
- `clipboard-write=(self)`:
    - `packages/dom-utils/src/copyToClipboard.ts` (`navigator.clipboard.writeText(...)`)
    - `packages/analytics-docs/src/components/AddEventModal/CopyButton.tsx`
    - `packages/analytics-docs/src/components/EventCard.tsx`
- `local-network-access=(self)`:
    - `packages/suite/src/hooks/suite/useLocalNetworkAccessPermission.ts` (`navigator.permissions.query({ name: 'local-network-access' })`)
    - `packages/connect-web/src/impl/core-in-suite-desktop.ts` (permission state check for websocket connectivity error handling)

`clipboard-read` is intentionally not enabled because current direct usage is test-only (`suite/e2e/tests/wallet/receive.test.ts`) rather than Suite Web runtime behavior.

Disabled directives (`=()`) are intentionally blocked because there is no direct web runtime use at this time.

## Direct Code References

- Header values source: `suite-app/web-app/constants/webSecurityHeaders.ts`
- Header type constraints: `suite-app/web-app/types/securityHeaders.ts`
- Per-path headers of the preview server: `suite-app/web-app/preview.vite.config.mts`
- Header sets printed for deployment: `suite-app/web-app/scripts/printSecurityHeaders.ts`
- Connect popup bootstrap page: `packages/connect-web/src/bootstrap/bootstrap.html`

MDN references:

- [Permissions Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Permissions_Policy)
- [HTTP security headers overview](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers)
