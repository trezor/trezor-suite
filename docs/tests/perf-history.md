# Performance history

A performance report tells you what one run measured; it cannot tell you whether that is worse than
last week. The history lives as plain objects in the S3 bucket CI already writes to — **no server,
no database, nothing to operate** — and it is shared by every platform we measure: the web and
desktop e2e runs and the mobile Detox runs.

## Layout

```
s3://dev.suite.sldev.cz/e2e/perf/v1/
├── runs/<platform>/<branch>/<commit-id>/<run>-<attempt>/shard-<n>/<artifact>.json
├── index/<platform>/<branch>/index.ndjson        ← one line per measurement per run
├── index/<platform>/pr/<number>/index.ndjson     ← the same, for every run of one pull request
├── baseline/<platform>/<branch>/latest.json      ← what later runs compare against
└── dashboard/index.html                          ← the page that reads all of the above
```

`<platform>` is `web`, `desktop`, `android` or `ios`. It sits high in the key so retention can differ
per platform, and so a merged view is a concatenation of index files.

Every object is world-readable over `https://dev.suite.sldev.cz/e2e/perf/v1/<key>`, so **reading the history
needs no credentials** — fetch the index, and download an artifact only when you want the detail
behind a point. Writing uses the `gh_actions_trezor_suite_dev_deploy` role CI already assumes.

## What is shared and what is not

Unified is the envelope: identity, index row, key scheme, baseline document and upload bundle, all
in `@trezor/perf-e2e`. Platform-specific is the artifact, stored as produced and labelled with a
`kind`, because a Lighthouse report and a Detox report are not the same document and flattening them
would throw away what makes each one worth opening.

| `blob.kind`          | Written by        | Opened with                                               |
| -------------------- | ----------------- | --------------------------------------------------------- |
| `browser-report`     | web & desktop e2e | the numbers in the row; the document holds the comparison |
| `native-report`      | Android/iOS Detox | same                                                      |
| `lhr`, `flow-result` | Lighthouse runs   | Lighthouse's own `generateReport(lhr, 'html')`, offline   |

Metric keys are namespaced by the instrument, never the platform: `browser:` for our in-page
instrumentation (which also runs inside Electron), `rn:` for the React Native numbers, `lh:` for
Lighthouse audits. Nothing can accidentally compare a mobile time-to-interactive with a web total
blocking time, while one trend query and one delta implementation serve all of them.

## How a run publishes

Shards never write to the store. Each one leaves an artifact — `perf-history-<target>-<group>` for
the browser platforms, `android-perf-report-<shard>` for mobile — and a single `Publish performance
history` job per workflow downloads them, maps them through the adapter for that platform and uploads
the bundle.

Three properties keep this correct without a database:

- **One writer per run**, so no two shards touch an object. Every run appends to one rolling index —
  its branch's, or its pull request's — and the job's concurrency group, keyed by the ref, serializes
  the runs that share one.
- **A re-run replaces its own lines**, where they stood. Each shard of a run replaces all of that
  shard's earlier lines, from any attempt, because a re-run's publish job republishes the shards
  attempt 1 already measured. Re-running corrects a point instead of doubling it or moving it after
  later runs.
- **Artifacts upload before the lines that reference them**, in two passes, so a reader never meets
  an index line pointing at an object that is not there yet.

Publishing never gates a run: a missing artifact, an unset environment or an unknown platform all
end in a printed status and exit 0. An index that cannot be read back is left as it is, with a
warning on the job, rather than rewritten with only this run's lines.

The job downloads the artifacts before anything else, and a run that measured nothing — most web and
desktop pull requests, which select no `@perf` test — stops there, without installing dependencies.
When it does install, it skips the Playwright browsers: publishing only reads JSON.

The job summary names what was published and links it on the dashboard, or says that nothing was —
only tests that call `perf.measure` record history, so most pull request runs publish nothing. When a
pull request's run did publish, the job also adds a line per platform to the pull request's
`Performance report (alpha)` comment, starting the comment if no e2e job has yet, pointing at that
pull request on the dashboard. The caller grants the job `pull-requests: write` for this.

## Reading it back

A page is served from the store itself, so it needs nothing installed and no credentials:

**<https://dev.suite.sldev.cz/e2e/perf/v1/dashboard/index.html>** — pick a platform, a branch or a
pull request (`?pr=<number>`) and a metric; each scenario gets its own trend and links through to the
artifact behind its latest point. It reads the same rolling index described above, with relative
URLs, and is deployed from `develop` by `build-perf-dashboard.yml` whenever a change to it merges. A
branch with no run yet simply reports that its index does not exist. Points from profiled runs are
drawn hollow.

For anything else, the rows are plain text:

```sh
curl -s https://dev.suite.sldev.cz/e2e/perf/v1/index/web/develop/index.ndjson | tail -20
```

Each line carries the identity, the sample count, the metric map and the key of its artifact:

```jsonc
{
    "ts": "…",
    "platform": "web",
    "branch": "develop",
    "commitId": "…",
    "run": "…",
    "shard": "3",
    "scenario": "wallet-discovery",
    "variant": "T3W1",
    "samples": 3,
    "metrics": { "browser:totalBlockingTimeMs": 611, "browser:longTaskCount": 22 },
    "blob": { "kind": "browser-report", "key": "runs/web/develop/…/shard-3/history.json" },
}
```

Fetch `runs/…` under the same prefix for the document behind a point.

## Lighthouse

Lighthouse records a timespan around each `@perf` measurement and the run stores the flow result —
one audited step per timespan — as an artifact of kind `flow-result`. Fetch one and render it, with
nothing installed but Lighthouse itself:

```sh
curl -sO https://dev.suite.sldev.cz/e2e/perf/v1/runs/web/develop/<commit-id>/<run>-1/shard-web-3/flow-<test>-T3W1-0.json
node -e "import('lighthouse').then(({generateReport})=>require('fs').writeFileSync('report.html',generateReport(JSON.parse(require('fs').readFileSync(process.argv[1],'utf8')),'html')))" flow-*.json
```

Its numbers also travel in the index row that points at it, under `lh:` keys. Those are namespaced
apart from `browser:` on purpose: Lighthouse and our in-page instrumentation measure overlapping
things by different means and disagree, so a report must never present them as one metric.

**What is stripped before storing**, and why — the audits themselves stay, so the rendered report
still lists them:

| removed                                     | why                                                                                                            |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `lhr.fullPageScreenshot`                    | top-level in Lighthouse 13, not an audit; the biggest payload, and the only part that can show a wallet screen |
| `final-screenshot`, `screenshot-thumbnails` | base64 images and the filmstrip                                                                                |
| `user-timings` details                      | unbounded — a profiling build emits tens of thousands of entries, most of the document                         |

**Only the desktop nightly profiles.** `template-suite-run-e2e.yml` takes a `lighthouse` input, off
by default, so pull request and release runs stay untraced and their over-limit alarm keeps working.
The web nightly does not profile: its build is coverage-instrumented, and Lighthouse would measure
the instrumentation. To switch the desktop nightly off without a code change, set the repository
variable `E2E_NIGHTLY_LIGHTHOUSE` to `false`. Only the tests that call `perf.measure` open a
timespan, and a run that cannot attach to the app's debugging endpoint warns and records nothing —
Lighthouse never fails a test.

Locally, `LIGHTHOUSE=1` (or `yarn test:e2e:web:lighthouse`) profiles the `perf.measure` blocks the
way the nightly does. `LIGHTHOUSE=test` instead records one timespan per test, hooks and fixture
teardown included, for every test in the run — a way to profile any test, or check the mechanism,
without adding `perf.measure` to it. CI never sets it.

Tracing costs the app time, so a profiled measurement's own `browser:` numbers sit above what the
same commit costs untraced. Three things follow, decided per measurement rather than per run, because
a test that could not attach was not traced:

- the index row carries `profiled: true`, so a trend can keep traced and untraced points apart and
  a step between them reads as the tracer rather than as a regression;
- the report marks the measurement `(profiled)` in the console and the pull request comment, and its
  over-limit annotation is a `::notice` rather than a red `::error`;
- no budgets paste entry and no suggested limit come from a profiled measurement. Writing a traced
  number into `budgets.ts` would raise the limit by the overhead and leave every later untraced run
  comfortably under it.

So the desktop nightly runs the `@perf` tests again without it, in the
`run-e2e-suite-desktop-perf-tests` job (`playwright-desktop-nightly-perf.config.ts`, shard
`desktop-perf`). Its untraced rows are what develop's baseline compares pull requests against, and
for a metric both rows carry, the dashboard draws a run's untraced point in place of its traced one.
The job runs with `E2E_NIGHTLY_LIGHTHOUSE` set to `false` as well; the main desktop nightly then
leaves the `@perf` tests to it.
`budgets.ts` was recorded without a tracer; refresh it from an unprofiled run.

That job runs each `@perf` test three times (`repeatEach`), each in a fresh app, because a single
sample swings too much to compare against. A row is the median of its samples, and `samples` says
how many: the repeats, pooled across the batches an orchestrated run reports in. Only attempts that
passed count: the web and desktop reporter leaves a failed attempt out, and the job retries it once.
The history document keeps every sample's own numbers beside the median, in `runSamples`.

The browser history document and its mapping live in `packages/perf-e2e/src/browserHistory.ts`, the
flow-result stripping in `lighthouseFlow.ts`, and the web/desktop adapter in
`suite/e2e/performance/publishPerformance.ts`.

## Web

The `@perf` tests set `measurePerf`, which installs the instrumentation on desktop and web alike.
A coverage-instrumented build, such as the web nightly's, is not measured: its counters inflate every
number, so `perf.measure` logs why and runs the interaction unmeasured. Web is reported without
limits, because `budgets.ts` holds desktop numbers: a web measurement is never over a limit and never
lands in the budgets paste, until web has numbers of its own.

## Baselines

Only a run on `develop` seals `baseline/<platform>/<branch>/latest.json`
(`PERF_SEAL_BASELINE`), which `mergeStoredBaseline` lets win over the numbers committed in a
`budgets.ts`. Until the first baseline is sealed, `fetchBaselineDocument` reports `absent` and the
committed values stand — as they do whenever the object cannot be read.

A baseline holds only untraced measurements, the way pull requests measure. Each one is sealed from
the branch's rolling index, not from the sealing run alone: the median of its untraced runs of the
last 7 days, and of at least the newest 7 runs however old, a run measured by several shards
counting once. Each run is its own point, so nightlies of one commit over a quiet week are several
points. A night that missed a scenario keeps it from earlier rows, and one noisy night does not
become the reference. `sources` records, per measurement, the newest commit the median covers and
how many runs and samples it took. With few rows the median simply covers fewer runs: one night
seals that night's numbers.

No row is too old to count: while the untraced job is down, the last runs it published still say
what the branch costs. A scenario leaves the baseline only when none of the platform's newest 7
untraced runs measured it, as when it was removed or renamed, with a `::warning` on the publish job
until another 7 runs went by.

A publish with no untraced row to seal from on a platform, or one that could not read that platform's
index back, leaves its previous baseline in place.

## Wallet credentials

The e2e runs hold wallet credentials in their environment (`PASSPHRASE`, `PASSPHRASE_LIVE`,
`TRADING_ACADEMIC_SEED_WALLET_PASSPHRASE`, …), and everything performance code writes leaves the
runner: S3 is public, and the per-scenario report and the Lighthouse report are attached to the test
in Currents. So every writer passes its output through `findLeakedCredential`
(`packages/perf-e2e/src/credentialGuard.ts`) first: the history and flow files, the per-scenario
attachment, the Lighthouse report, the desktop job summary, the pull request comment and the
Android report. An output holding the value of any variable named like a passphrase or a mnemonic,
raw or JSON-, URL- or HTML-encoded, is dropped with a `::warning` that names the variable, never the
value. Base64 payloads such as screenshots are not searched. The publish job and the Android
summary step hold no credentials, so they cannot check; the writers are the only gate.

## Where things live

| Path                                   | What                                                            |
| -------------------------------------- | --------------------------------------------------------------- |
| `packages/perf-e2e/src/store.ts`       | key scheme, index rows, baseline document, upload bundle — pure |
| `packages/perf-e2e/src/storeReader.ts` | reading the history back, credential-free, never throwing       |
| `packages/perf-e2e/src/publishRuns.ts` | the publish half every platform shares                          |
