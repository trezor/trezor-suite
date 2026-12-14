---
name: performance-react-hooks
description: React render performance for Trezor Suite — memoization under React Compiler, referentially stable hook dependencies, minimal dependency arrays, and telling a wasted memo from a render loop. Use when adding useMemo, useCallback or memo, when writing a dependency array, or when a component re-renders or refetches more than it should.
---

# React Hooks Performance

Values that change identity on every render, and the memos, effects and requests that fire because of it.
Check a re-render claim before and after: [`DebugView`](../../suite-native/atoms/src/DebugView.tsx) plus
the dev-utils rerender-count toggle on mobile, the React DevTools Profiler on web. Jest never runs the
compiler on either platform — `packages/suite` and `suite-native` both transform with `@swc/jest`, which
executes no babel plugin and does not enable `jsc.transform.reactCompiler` — so a render-count assertion
in a unit test says nothing about production anywhere. On web, A/B a profile by temporarily removing
`babel-plugin-react-compiler` in [`createBaseConfig.ts`](../../suite-app/app/webpack/createBaseConfig.ts)
on the same working tree; a branch-vs-`develop` comparison measures every unrelated change too.

## React Compiler runs whole-app on web, desktop, and mobile

- **All three platforms are compiled whole-app.** Mobile (`suite-native`) enables
  `experiments.reactCompiler: true` in [`app.config.ts`](../../suite-native-app/app/app.config.ts),
  and web/desktop run `babel-plugin-react-compiler` unconditionally across every workspace source
  file in [`createBaseConfig.ts`](../../suite-app/app/webpack/createBaseConfig.ts) and
  [`vite.config.mts`](../../suite-app/web-app/vite.config.mts). The compiler's lint rules apply
  everywhere regardless.
- **Stop adding manual memoization — and don't mass-delete what is already there.**
  The compiler prunes the memo blocks it can prove redundant; a sweep of the ~600 existing
  `useMemo`/`useCallback` sites is a large unreviewable diff for a modest win. A hand-written memo whose
  equivalence the compiler cannot prove fails `react-hooks/preserve-manual-memoization`.
- **A bail-out is worse than a missing memo** — it silently drops auto-memoization for the whole
  function, callbacks included. The syntax that causes one, and the fix for each, is in the next
  section; `react-hook-form`'s `useForm().watch()` and an `eslint-disable` for `exhaustive-deps`
  are in the one after.
- **Green lint is not a correctness gate for compiled code.** None of these rules — nor jest —
  can see the frozen-read failure modes under "Compiled code: three review rules no linter enforces"
  below. `yarn react-compiler:check` is the gate that does: it compiles every web/desktop React
  source tree and fails on render-time `react-hook-form` reads, cached `useForm()` spreads,
  edited-in-place `formState` reads, frozen impure captures, and outlined closure ReferenceErrors
  ([`reactCompilerFrozenReads.ts`](../../suite-app/app/webpack/reactCompilerFrozenReads.ts), run by
  the `other-checks` CI job). Run it locally before pushing anything that changes any React code.

## What makes the compiler bail, and what to do instead

The compiler compiles components and hooks only, closures declared inside them included, so the
universal fix is to move the offending code out: into a module-level function, a thunk, an event
handler or an effect. The current list is
[`react-compiler-bail-snapshot.txt`](../../suite-app/app/webpack/react-compiler-bail-snapshot.txt):
`bail` is the whole file, `partial` some of its functions, `opt-out` a deliberate `'use no memo'`.
The bail-outs are tracked under [#32578](https://github.com/trezor/trezor-suite/issues/32578).
Ordered by how many files each hit in the 2026-10 snapshot:

- **A `try` with a `finally`, or without a `catch`,** is not lowered at all. With
  `babel-plugin-react-compiler` 1.0.0 a `try` wrapping `?.`, `&&`, `||`, `??` or a ternary bails too;
  newer compiler versions accept that one. Both apply anywhere in the function or its callbacks: move
  the `try` into a thunk or a module-level helper, or compute the conditional before it.
- **Reading or writing `ref.current` during render** ("Cannot access refs during render"). The "latest
  ref" pattern `callbackRef.current = callback` executed on every render is the main offender; a
  parameter default such as `(field = defaultFieldRef.current)` is the same mistake, reported as
  "cannot be safely reordered". Assign refs in an effect —
  [`useCurrentRef`](../../packages/react-utils/src/hooks/useCurrentRef.ts) does exactly that — or in
  the handler that needs them. A value needed during render is state or a `useWatch()` subscription,
  not a ref; see the `useFreshRef` note at the end of this file.
- **Three compiler bugs in 1.0.0**, all worked around by hoisting the sub-expression into a `const`:
  `Math.min` / `Math.max` with a ternary or a call as an argument ("MethodCall::property", still present
  in newer versions); `&&`, `||` or `??` whose left operand wraps a ternary, an optional chain or another
  logical inside a comparison or a call, as in `fn({ x: a ? b : c }) ?? '0'` or `a?.b === c?.d && …`
  ("Unexpected terminal kind … for logical test block"); and a `switch` whose cases `return` from inside
  `{ }` blocks ("Expected a break target"). The last two go away with a compiler bump.
- **A destructuring default that is not a literal or a plain identifier** ("cannot be safely
  reordered"): `= new Set()`, `= asAmountSubunit(new BigNumber(0))`, `= <Translation … />` and
  `= obj.prop` all bail, in parameters and in `const { … } =` alike. Apply the default with `??` after
  the destructure, or hoist the constant to module scope, which also keeps its identity stable.
- **A hook called inside a nested function**, typically a component defined in another component's
  body: hoist it to module scope, where it also stops remounting on every render. **A `useMemo` or
  `useCallback` whose first argument is not an inline function expression** bails as well
  (`useMemo(getSynchronize, deps)`), and an `async` one memoizes a promise — a bug on its own.
- **A computed key in a destructuring pattern** (`const { [symbol]: _, ...rest } = errors`): build the
  filtered object in a helper.

## Compiled code: three review rules no linter enforces

The compiler's proven failure mode in this repo is code it compiles _successfully_, not code it bails
on. `useForm()` returns a `useRef` payload, so `watch`, `getValues` and anything closing over them keep
one identity for the component's whole life. The compiler then emits `if ($[0] !== getValues) { … }`,
that test is false after the first render, and the value read inside the block freezes permanently.
Lint cannot see it, `@swc/jest` cannot see it, and the send-form E2E specs fill a field once and never
assert a second change.

- **A render-body `watch()`, `getValues()`, `getDefaultValue()` or `formState.errors` read is a
  blocker.** `formState.errors` is mutated in place, so `Object.keys(formState.errors)` is
  cached on the first render just the same, and so is any value read through a stable ref — a
  `useFreshRef` chain is what opted `useChangeStringsExtractor` out. Subscribe with `useWatch()` instead
  and keep imperative reads inside event handlers and effects. This overrides the `getValues()`
  suggestion under "Never add a new `eslint-disable` for `exhaustive-deps`" below.
- **A new `eslint-disable` for `react-hooks/exhaustive-deps` or `react-hooks/rules-of-hooks` also opts
  code out of compilation.** Those two rule names are `babel-plugin-react-compiler`'s
  `DEFAULT_ESLINT_SUPPRESSIONS`, and the repo passes no `eslintSuppressionRules` override. A
  `// eslint-disable-next-line` inside a component drops that whole component; a file-top `/* eslint-disable */` for either rule drops the whole
  file. Disabling `react-hooks/exhaustive-deps` is banned repo-wide by
  `local-rules/no-restricted-disable`. Suppressing any other rule name has no effect on compilation.
- **`'use no memo'` is the only escape hatch.** Don't use it for new code unless explicitly allowed by a developer. The goal is to eliminate the directive completely: every remaining one is tracked under [#33281](https://github.com/trezor/trezor-suite/issues/33281), and a new one needs a sub-issue there.

## Relocate render-body work before memoizing it, and memoize only what pays

A bare `.find` / `.filter` / `.sort` over `accounts`, `account.tokens`, `transactions` or
`availableVaults` in a component body re-runs on every render, and moving it is the preferred fix: an
existing memoized selector, a named hook (`useEnabledNetworkOptions`), or a child component. Build new
selectors with `createWeakMapSelector`
([selectorsUtils.ts](../../packages/redux-utils/src/selectorsUtils.ts)). What stays in the component earns a `useMemo`
only if the work is genuinely expensive over a real list, or a downstream component or hook needs the
result's identity to be stable — O(1) arithmetic and formatting belong in a plain util. Redundant memos
get flagged about as often as missing ones:
([#25937](https://github.com/trezor/trezor-suite/pull/25937#discussion_r2939547571),
[#22136](https://github.com/trezor/trezor-suite/pull/22136#discussion_r2401589060)).

## Keep hook dependencies referentially stable

`?? []`, `{}`, a default parameter, an inline arrow and every `.filter()` result produce a new reference
per render, so each memo, callback and effect below them re-runs. `exhaustive-deps` stays silent because
the dependency _is_ listed, and two shapes are provably invisible to it: one derived from a call
expression (`const filtered = items.filter(...)`), and one that crosses the hook boundary
(`useThing({ list: maybe ?? [] })` feeding a `useMemo` inside `useThing`). Fix with a module-level
constant, or `returnStableArrayIfEmpty`
([selectorsUtils.ts](../../packages/redux-utils/src/selectorsUtils.ts), 115 call sites) in a selector.

```tsx
// bad - useAccounts.ts:9 - ethereum, solana, ripple, stellar and tron have no `addresses`, so both
// defaults are a fresh array and the useMemo that lists them never hits
const { unused = [], used = [] } = addresses ?? {};

// good - one reference for the life of the module
const EMPTY_ADDRESSES: readonly AccountAddress[] = [];

const { unused = EMPTY_ADDRESSES, used = EMPTY_ADDRESSES } = addresses ?? {};
```

[#29054](https://github.com/trezor/trezor-suite/pull/29054#discussion_r3466751441),
[#24493](https://github.com/trezor/trezor-suite/pull/24493#discussion_r2720871227)

## Minimal required dependencies

Narrower than the containing object, never wider than the closure: `accountKey`, not `account`;
`payload.amount`, not `payload` ([#23523](https://github.com/trezor/trezor-suite/pull/23523#discussion_r2576737518)).

## Distinguish a wasted memo from a render loop

The failure modes are nothing alike, and only one of them is a loop:

- An unstable dependency on `useMemo` or `useCallback` recomputes every render. Memoization is gone, the
  render count stays bounded. Wasteful, terminates — and it is this repo's actual recurring pain.
- The same dependency on a `useEffect` that fires a request refires it every render. The render count
  still doesn't grow, so this looks like the mild case, and it is the worst one: the request count is
  unbounded, and if the response writes to state the next render fires the next request. That cycle is
  paced by network latency rather than by React, so it never trips "Maximum update depth exceeded" —
  that guard only counts synchronous nested updates. It fails silently against the backend instead of
  loudly in dev.
- The same dependency on a `useEffect` that stores a fresh reference is a synchronous cycle: render mints
  a new array, the effect runs, `setState` renders again, "Maximum update depth exceeded" on about the
  fiftieth nested update. Storing a primitive from it (`setState(claimable.length)`) terminates, because
  React bails out on `Object.is` — an unstable dependency is necessary but not sufficient.

```tsx
// silent and unbounded - `account` is a new object after every blockchain update, so this refetches
// every transaction again, and the fetch writes back to the account. Shipped in the Ethereum staking
// dashboard from 2024-08 until #23523 narrowed it 15 months later.
useEffect(() => {
    dispatch(fetchAllTransactionsForAccountThunk({ accountKey, noLoading: true }));
}, [account, accountKey, dispatch]);

// loud and immediate - a fresh array each render, stored by the effect that re-renders to mint the next
const claimable = rewards.filter(reward => reward.isClaimable);

useEffect(() => setClaimableRewards(claimable), [claimable]);

// good - AdaStakingDashboard.tsx:52 - the effect depends on stable primitives only
useEffect(() => {
    dispatch(fetchAllTransactionsForAccountThunk({ accountKey, noLoading: true }));
}, [accountKey, dispatch]);

// good - derived state is not state; there is no effect left to cycle
const claimable = useMemo(() => rewards.filter(reward => reward.isClaimable), [rewards]);
```

State that can be computed from what you already have is not state; derive it during render and there is
no cycle to have. When an effect really must fetch, depend on the identifier and not the record —
`accountKey`, never `account`. `react-hooks/set-state-in-effect` is **off** here, so nothing warns you
about the third case, and nothing warns you about the second one at all.

## Never add an `eslint-disable` for `exhaustive-deps`

Disabling `react-hooks/exhaustive-deps` is banned by `local-rules/no-restricted-disable` across the
repo. Beyond hiding stale-closure bugs and memory leaks, `react-hooks/exhaustive-deps` is one of the
React Compiler's `DEFAULT_ESLINT_SUPPRESSIONS`, so suppressing it silently drops the enclosing
function — or, at file scope, the whole file — from compilation.

Restructure instead:

- **Non-reactive reads or callbacks inside `useEffect`:** extract them with React 19's
  `useEffectEvent`, keeping only the true reactive triggers in the dependency array. When a trigger
  value is not consumed directly inside the effect body, pass it to the Effect Event or mark it
  explicitly with `void triggerDep;`.
- **Post-mount value-transition side effects:** use
  [`useValueChangeEffect`](../../packages/react-utils/src/hooks/useValueChangeEffect.ts) from
  `@trezor/react-utils` instead of repeating a `previousValueRef` + `useEffect` guard or an untyped
  `useDidUpdate(cb, deps)`. It compares `Object.is` (or an optional `isEqual`) against the last
  value inside `useEffect([value])` — safe under `<StrictMode>` remounts — and wraps
  `onChange(value, previousValue)` in `useEffectEvent` so non-trigger reads stay fresh.
- **Hooks that cannot call `useEffectEvent`** (such as React Navigation's
  `useFocusEffect(useCallback(...))`, or callbacks passed as values to Reanimated's `runOnJS(...)`):
  sync the latest value into a ref inside `useEffect` (or via
  [`useCurrentRef`](../../packages/react-utils/src/hooks/useCurrentRef.ts)) and read `.current`
  inside the callback.
- **Sync-or-async derived values:** compute the value or promise with standard `useMemo` and unwrap
  it with [`useResolvedValue`](../../packages/react-utils/src/hooks/useResolvedValue.ts) instead of
  forwarding a dynamic `deps` array through a custom hook.
- **Form values and memos:** subscribe with `useWatch()`, convert the memo to `useState` +
  `useEffect`, or move snapshot reads into a Redux thunk. Reading imperatively with `getValues()`
  during render is the frozen-read bug above, so keep `getValues()` to event handlers and effects.
  When a value is genuinely read through a stable callback and the linter cannot see it, keep the
  dependency listed and reference it with `void` so the rule stays live —
  `useTradingBuyFormDefaultValues.ts:45` does this with `void coins;`.
- **Refs:** [`useFreshRef`](../../packages/react-utils/src/hooks/useFreshRef.ts) assigns during
  render, which bails the React Compiler (and a read hidden behind a stable callback compiles and
  freezes like `getValues()` — `useChangeStringsExtractor` carries `'use no memo'` for that chain).
  A value needed during render is state or a `useWatch()` subscription. `useCurrentRef` assigns in
  an effect, so during render `.current` holds the last committed value; use it for handlers and
  effects. Neither tracks the previous value — for that, assign a plain `useRef` at the end of the
  effect.
- **Verify instability first:** a `useCallback(…, [])` handler, a `useState`/`useReducer` setter,
  `dispatch`, or a `react-hook-form` `setValue`/`reset` is already stable and belongs in the array
  ([#26319](https://github.com/trezor/trezor-suite/pull/26319#discussion_r3137461927),
  [#27384](https://github.com/trezor/trezor-suite/pull/27384#discussion_r3193474335)).

## Related skills

- [Components](../components/SKILL.md) — hook order, pass the narrow prop, and don’t optimise until you
  can point at the cost.
- [Redux](../redux/SKILL.md) — one `useSelector` per value. The `useSelector` exported by
  `@trezor/redux-utils`

- [Asymptotic complexity](../performance-complexity/SKILL.md) — indexing, sorting and reducing over
  collections that grow.
- [DOM and CSS](../performance-dom/SKILL.md) — forced layout, observers, compositor-only animation.
- [Long and non-essential tasks](../performance-scheduling/SKILL.md) — yielding long tasks, deferring
  background work.
