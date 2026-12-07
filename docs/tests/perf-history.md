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
- **A re-run replaces its own lines.** Index lines are keyed by platform, run, shard and measurement,
  not attempt, because a re-run's publish job republishes the shards attempt 1 already measured.
  Re-running corrects a point instead of doubling it.
- **Artifacts upload before the lines that reference them**, in two passes, so a reader never meets
  an index line pointing at an object that is not there yet.

Publishing never gates a run: a missing artifact, an unset environment or an unknown platform all
end in a printed status and exit 0. An index that cannot be read back is left as it is, with a
warning on the job, rather than rewritten with only this run's lines.

The job summary names what was published and links it on the dashboard, or says that nothing was —
only tests that call `perf.measure` record history, so most pull request runs publish nothing. When a
pull request's run did publish, the job also adds a line per platform to the pull request's
`Performance report (alpha)` comment, starting the comment if no e2e job has yet, pointing at that
pull request on the dashboard. The caller grants the job `pull-requests: write` for this.

## Reading it back

A page is served from the store itself, so it needs nothing installed and no credentials:

**<https://dev.suite.sldev.cz/e2e/perf/v1/dashboard/index.html>** — pick a platform, a branch and a
metric; each scenario gets its own trend over time, a table of every metric's latest value against
the median of the last five runs, and a **Data points** table with one row per point: time, commit,
CI run, shard, sample count, the change from the previous point and the artifact behind it. Clicking
a point on the chart opens its row. It reads the same rolling index described above, with relative
URLs, and is redeployed whenever a run publishes. A branch with no run yet simply reports that its
index does not exist. Points from profiled runs are drawn hollow. Where a run has both a traced and an
untraced row, as the desktop nightly does, each metric counts once per run: the untraced number, or
the traced one where only that row carries it (`lh:`).

Fill in **Pull request** (or open `?platform=<platform>&pr=<number>`, the link the PR comment
carries) to track one pull request: its runs are drawn as squares over the base branch's trend
(`develop` unless **Compare with branch** says otherwise), and a table compares its latest push
with the median of the branch's last five comparable runs and with its own first push, marking a
change beyond ±5 % as better or worse. Only branch runs recorded the way the PR's were — profiled or
not — count as comparable; the rest are hidden and the card says how many. The address always
reflects the current view, so it can be pasted as is.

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
one audited step per timespan — as an artifact of kind `flow-result`.

On the dashboard, every point of a run that has one links it as **report**, opened in the
[Lighthouse viewer](https://googlechrome.github.io/lighthouse/viewer/) through `?jsonurl=`, which
fetches the file from the store (it serves `access-control-allow-origin: *`). A card whose scenario
has a report also offers **Lighthouse against develop**: opened, it downloads the latest report and
develop's latest for the same scenario and model (on develop, the one before it) and lists the
audits whose values moved, biggest relative change first. Pull request runs record no Lighthouse
report, so a pull request's card offers no diff; its points table links reports only for the branch
runs drawn beside the PR's.

Or fetch one and render it, with nothing installed but Lighthouse itself:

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

So while Lighthouse is on, the desktop nightly runs the `@perf` tests a second time without it, in
the `run-e2e-suite-desktop-perf-tests` job (`playwright-desktop-nightly-perf.config.ts`, shard
`desktop-perf`). Its untraced rows are what develop's baseline compares pull requests against, and
for a metric both rows carry, the dashboard draws a run's untraced point in place of its traced one.
`budgets.ts` was recorded without a tracer; refresh it from an unprofiled run.

The browser history document and its mapping live in `packages/perf-e2e/src/browserHistory.ts`, the
flow-result stripping in `lighthouseFlow.ts`, and the web/desktop adapter in
`suite/e2e/performance/publishPerformance.ts`.

## Baselines

Only a run on `develop` seals `baseline/<platform>/<branch>/latest.json`
(`PERF_SEAL_BASELINE`), which `mergeStoredBaseline` lets win over the numbers committed in a
`budgets.ts`. Until the first baseline is sealed, `fetchBaselineDocument` reports `absent` and the
committed values stand — as they do whenever the object cannot be read.

A baseline holds only untraced measurements, the way pull requests measure. A publish that measured
nothing untraced on a platform leaves that platform's previous baseline in place.

## Where things live

| Path                                   | What                                                            |
| -------------------------------------- | --------------------------------------------------------------- |
| `packages/perf-e2e/src/store.ts`       | key scheme, index rows, baseline document, upload bundle — pure |
| `packages/perf-e2e/src/storeReader.ts` | reading the history back, credential-free, never throwing       |
| `packages/perf-e2e/src/publishRuns.ts` | the publish half every platform shares                          |
