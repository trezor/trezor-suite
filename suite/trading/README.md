# Trading Module Architecture Guide

## Table of Contents

1. **[Overview & Core Principles](#1-overview--core-principles)**
2. **[Folder Structure & Scope](#2-folder-structure--scope)**
3. **[Architecture Rules (Fractal Design)](#3-architectural-rules)**
4. **[Domain Specificity (Composition vs Abstraction)](#4-domain-specificity-composition-over-abstraction)**
5. **[Exports & Tree-shaking Strategy](#5-exports--tree-shaking-strategy)**

---

## 1. Overview & Core Principles

The `trading` package is a self-contained, pluggable suite module encompassing all trading-related logic and UI. It is designed to be highly decoupled from the main application suite.

### Core Principles

- **Pluggable Design**: Treat this package as an independent module. It should be easily "pluggable" into the main application.
- **Strict Dependency Flow**:
    - **Allowed**: Importing from `common` or `shared` packages.
    - **Prohibited**: Importing from the main `package/suite`.
    - **Refactor Signal**: If you need a `trading` utility inside the main `suite`, that utility must be moved to `suite-common/trading`.

---

## 2. Folder Structure & Scope

The module follows a **Domain-Driven** approach nested within the `views/` directory.

### Scope-Based Placement (The "Rule of Two")

To maintain a clean codebase, follow these placement rules:

- **Local Scope**: If a resource is used **only** within one specific view (e.g., `buy`), it **must** stay within `views/buy`.
- **Module Scope**: If a resource is shared between **two or more** views (e.g., `buy` and `sell`), move it to the root folders of the `trading/` package (e.g., `trading/hooks/`).
- **External Scope**: If a resource is needed **outside** the `trading` package (e.g. in the Settings), it must be moved to `suite-common/trading`.

### Directory Breakdown

```text
trading/
├── components/          # Shared UI used across multiple trading views
├── constants/           # Constants shared within the trading module
├── hooks/               # Logic shared across multiple trading views
├── types/               # TypeScript definitions for the trading domain
├── utils/               # Helper functions shared within the module
└── views/               # Domain-specific pages and their local assets
    ├── buy/
    │   ├── components/  # Local UI (e.g., BuyForm, BuySuccessModal)
    │   ├── hooks/       # Hooks used only within the Buy flow
    │   ├── utils/       # Math specific to buying logic
    │   └── TradingBuyPage.tsx
    ├── concierge/
    ├── exchange/
    └── sell/

```

---

## 3. Architectural Rules

### Buy Form and Confirmation State

```text
Redux inputs + catalogs → request → React Query → validated offers
                                       │                │
                                  field hooks     form effect → thunk
                                       │                │
                                   user choice ──→ Redux selection → confirmation
```

The rebuilt Buy form keeps editable inputs, preferences and one `selectedQuote` in `tradingForms.buy`. `selectBuyQuotesParams` derives the request from form inputs, the receive account and the two catalogs. The query key changes immediately; amount edits delay the HTTP call by 300 ms inside the cancellable query function.

- **Form root:** call `useBuyFormLifecycle(selectBuyQuotesParams)` once. It opens the form, runs the query, applies results to Redux and closes the form on unmount.
- **Desktop fields:** call `useBuyQuotes()` to read offers and loading state without starting another fetch or refresh timer. Pickers select an offer without another request. Refresh preserves the user's preferences.

[`buyQuotesQuery.ts`](../../suite-common/trading/src/queries/buy/buyQuotesQuery.ts) defines the cache key, loads both catalogs, fetches and validates offers, and configures refresh. [`useBuyFormQuotes.ts`](../../suite-common/trading/src/forms/buy/useBuyFormQuotes.ts) connects the form and its readers to that query.

The form effect forwards the current request to `applyBuyQuotesThunk` on a result change or cache hit. The thunk reads the result from the cache and updates Redux, not the network. Only a quote belonging to the current successful, idle query can be submitted. A failed request hides stale offers, clears the editable selection and shows a trading error toast.

When **Continue** opens confirmation, it freezes `selectedQuote` and stores the resolved destination in `submittedReceive`. Confirmation displays and submits this snapshot so a quote refresh cannot change the trade under review. Reopening the form clears the snapshot but preserves the user's inputs and preferences.

### Buy picker pattern (POC)

- The mapper builds `quote.provider` and `quote.paymentMethod` with a stable `id` and a display `name`. Compare IDs, not display names or object references. Keep the original trade for submission.
- `useBuyProvider` and `useBuyPaymentMethod` expose `{ value, options, isLoading, onChange }`. `value` is the selected ID, `options` are verified quotes, and `onChange` resolves an ID against the cached offers. Block changes while loading. A payment method previews its best rate but selects its first offer. For duplicate providers the first offer wins.
- The desktop field maps quotes to UI options and controls visibility (e.g. the receive address requirement). Keep JSX, translations and modal behavior out of picker hooks.
- Apply the Rule of Two to the implementation, not just similar-looking UI. Keep these hooks in Buy until another view or platform actually consumes the same behavior. Native, Sell and Exchange are not yet verified consumers.

### Buy POC verification

In a local webpack build with synthetic offers, `BuyProviderField` ran twice per refresh versus three times on `ca13fc9149c` (function calls, not React commits). Both builds made one request for four typed digits, two refreshes in 61 seconds and no extra requests for picker changes or warm catalogs. The mocked purchase used the selected provider and payment method after refresh and back navigation.

Before rollout, add automated regression coverage for mapper rejection, catalog ordering, cache hits on reopen, invalidation with passive readers, paused or failed refreshes, and stale selections at submission.

### Fractal Organization

We use a **fractal** structure inside `views`. Each domain (like `buy`) acts like a mini-version of the main package. This ensures that deleting a feature is as simple as deleting its folder, without leaving orphaned code in global directories.

### Component Internalization

When a component becomes complex (like `TradingBuyForm`), it should be turned into a folder containing its own logic (`useTradingForm.ts`) and styling. This keeps the high-level page component clean.

> **Note on Refactoring**: Always favor keeping code as local as possible. Do not move a hook to the root `trading/hooks/` folder "just in case." Move it only when a second view actually requires it.

---

## 4. Domain Specificity: Composition over Abstraction

We prioritize **Domain Specificity** over generic abstractions. We strictly avoid "God-hooks" or "Universal Types" that attempt to handle multiple trading flows within a single logic block.

### The Composition Pattern

Instead of branching logic inside a large hook using `if/else` or `switch`, we build specific **View-level hooks** by composing small, single-purpose **Atomic hooks** from the package root.

#### Root Atomic Hooks (`trading/hooks/`)

These hooks perform one task with a guaranteed, simple return type:

- `useAccountBalance(asset: string)`
- `useMarketPrice(pair: string)`

#### View-Specific Hooks (`trading/views/buy/hooks/`)

These orchestrate atomic hooks for a single view. The return type is **deterministic**.

```typescript
// ✅ RECOMMENDED: Specific and deterministic
const useBuyForm = () => {
    const { balance } = useAccountBalance('BTC');
    const { price } = useMarketPrice('BTC/USD');

    return {
        buyBalance: balance, // Explicitly named for the Buy context
        currentPrice: price,
    };
};
```

### Eliminating Type Casting (`as`)

The use of the `as` keyword is considered a **Code Smell**. If you are forced to cast, it usually means:

1. The hook return type is an ambiguous **Union** (e.g., `BuyData | SellData`).
2. The abstraction is too broad with too many optional fields.

**Rule:** If you need `as` to access data, refactor the hook to return a specific type for that View.

| Feature         | Generic "God-Hook"            | Composed Hook          |
| --------------- | ----------------------------- | ---------------------- |
| **Logic Flow**  | Complex `if (type === 'buy')` | Flat and linear        |
| **Return Type** | Ambiguous Union               | Strictly Deterministic |
| **Maintenance** | High risk of regressions      | Isolated and safe      |

---

## 5. Exports & Tree-shaking Strategy

The `trading` module is architected for **Tree-shaking** to ensure optimal bundle sizes.

### The "Public API" Pattern

Each sub-folder within `views/` acts as a self-contained domain with a strictly defined **Public API** via an `index.ts` file.

- **Internal Scope**: Local hooks and sub-components should only be imported within their specific domain.
- **Public API**: Only the entry-point (e.g., `TradingBuyPage.tsx`) is exposed via `index.ts`.

### Strategic Use of Barrel Files

Barrel files should **only** exist at the domain level. Avoid creating a "Mega-Barrel" at the root of the `trading` package.

#### ✅ Correct Export (`trading/views/buy/index.ts`):

```typescript
export { TradingBuyPage } from './TradingBuyPage';
```

#### ❌ Anti-pattern (Avoid `trading/index.ts`):

```typescript
export * from './views/buy';
export * from './views/sell';
// Reason: Forces the bundler to crawl every view, causing "Bundle Bloat."
```

### Direct Import Policy

Always use **Deep Imports** when consuming the module from the main application.

- ✅ **Optimized**: `import { Buy } from '@suite/trading/views/buy';`
- ❌ **Discouraged**: `import { Buy } from '@suite/trading';`

---
