# Compose orchestration logic from injected services instead of thunks

This ADR adopts **Pure DI**, as defined by [Mark Seemann](https://blog.ploeh.dk/2014/06/10/pure-di/): "Pure DI is Dependency Injection without a DI Container." Dependencies are wired by hand in a [composition root](https://blog.ploeh.dk/2011/07/28/CompositionRoot/), "a (preferably) unique location in an application where modules are composed together."

## Terminology

"Business logic" covers several different kinds of code. Before the problems and the decision, we define the terms this ADR uses, so that it is clear what we are talking about.

- **Orchestration logic** decides what happens next and talks to the outside world. It calls the device, Trezor Connect and backends, awaits, waits for the user, runs over time, can be cancelled and holds SDK clients and timers. Discovery, sending a transaction and syncing labels are orchestration logic. It lives in **services**.
- **State logic** is a pure function of the state. A reducer computes the next state from the current state and an action. A selector derives data for the UI from the state. It is synchronous and deterministic, with no I/O. It stays in **Redux**.
- **Domain rules** are plain pure functions, such as computing a fee or validating an address. Neither Redux nor services own them: reducers, selectors and services all call them.
- **Redux** is a state management tool and nothing more. Its reducers and selectors are thin wrappers that apply domain rules to the state.

To tell orchestration and state logic apart, ask what the code needs. If it needs only the state and an action, it is state logic. If it needs anything else, such as an `await`, a device, a backend, time or another service, it is orchestration logic.

```ts
// Domain rule: a plain pure function
const isAccountEmpty = (account: Account) => account.history.total === 0;

// State logic: the reducer stores results, the selector derives data for the UI
const accountsReducer = createReducer(initialState, builder => {
    builder.addCase(accountDiscovered, (state, action) => {
        state.push(action.payload);
    });
});

const selectUsedAccounts = (state: AccountsRootState) =>
    state.accounts.filter(account => !isAccountEmpty(account));

// Orchestration logic: a service that talks to the device and decides what happens next
const createDiscoverAccounts = (deps: DiscoverAccountsDeps) => async (params: DiscoverParams) => {
    for (const path of params.paths) {
        const account = await deps.getAccountInfo({ device: params.device, path });
        deps.dispatch(accountDiscovered(account));

        if (isAccountEmpty(account)) break;
    }
};
```

This is the split that Gary Bernhardt calls [functional core, imperative shell](https://www.destroyallsoftware.com/screencasts/catalog/functional-core-imperative-shell) and Mark Seemann an [impureim sandwich](https://blog.ploeh.dk/2020/03/02/impureim-sandwich/): impure orchestration logic gathers data, the pure core of state logic and domain rules computes, and orchestration logic acts on the result.

> [!IMPORTANT]
> This ADR is mainly about **orchestration logic**: how it is composed, where it lives and how it gets its dependencies. State logic and domain rules stay as they are.

## Context

Most Suite orchestration logic lives in Redux thunks. Thunks give us five recurring problems:

1. 🔩 they import each other's implementations, so a test can replace a child thunk only with `jest.mock`,
2. 🪆 they make every caller responsible for the dependencies of everything below it,
3. 🌍 they have no owner, so anything stateful that cannot go into Redux ends up as a module-level variable,
4. 🎒 they force a feature to expose its private services to the whole app,
5. 🔗 and they make Redux call orchestration logic, although orchestration logic should only call Redux to store its results.

### 🔩 Problem 1: A thunk depends on its child's implementation, so tests must mock modules

#### 🔴 Thunks

A parent thunk imports its child and dispatches it. It programs against the implementation, not against an interface, so nobody can give it a different one:

```ts
// package/src/thunkA.ts
import { thunkB } from './thunkB'; // the implementation, fixed at import time

export const thunkA = createThunk<void, void, void>('thunkA', (_, { dispatch }) => {
    dispatch(thunkB());
});
```

The only way to replace `thunkB` in a test of `thunkA` is to replace its whole module:

```ts
// package/src/thunkA.test.ts
jest.mock('./thunkB', () => ({
    thunkB: jest.fn(() => () => Promise.resolve()), // imitates a thunk action creator
}));
```

The mock is keyed by a file path, is hoisted above the imports and applies to the whole test file. It imitates the shape of a thunk action creator instead of implementing a typed contract, so the compiler does not check it, and it goes stale when `thunkB` changes. Moving `thunkB` to another file breaks the tests of every parent.

Real cases in Suite: [`sendTransactionThunk.test.ts`](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/suite-common/trading/src/thunks/exchange/sendTransactionThunk.test.ts#L23) wraps `sendDexTransactionThunk` in a module mock to spy on it, and [`broadcastStakingStepThunk.test.ts`](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/suite-common/earn-staking/src/engine/broadcastStakingStepThunk.test.ts#L50) replaces `trackStakingStepConfirmationThunk` and even `fetchAndUpdateAccountThunk` inside the whole `@suite-common/wallet-core` package.

#### 🟢 Dependency Injection

`serviceA` depends on the `ServiceB` contract. The composition root passes the implementation, and a test passes a typed mock:

```ts
type ServiceADeps = ServiceBDep; // the contract, not the implementation

const createServiceA = (deps: ServiceADeps) => ({
    run: () => deps.serviceB.run(),
});

// The composition root
const serviceA = createServiceA({ serviceB: createServiceB(/* ... */) });

// The test of serviceA: a typed object instead of a module mock
const serviceB: ServiceB = { run: jest.fn() };
const serviceA = createServiceA({ serviceB });
```

### 🪆 Problem 2: A parent thunk must provide the dependencies of all its children

#### 🔴 Thunks

A thunk gets its dependencies from `extra` and passes the same `extra` to every thunk it dispatches. A parent therefore declares not only what it uses, but everything its children use:

```ts
type ThunkBDeps = WithServices<GreenServiceDep>;

const thunkB = createThunk<void, void, { extra: ThunkBDeps }>('thunkB', (_, { extra }) => {
    extra.services.greenService.run(); // uses greenService
});

type ThunkADeps = WithServices<RedServiceDep> & // for itself
    ThunkBDeps; // for its child thunkB: greenService

const thunkA = createThunk<void, void, { extra: ThunkADeps }>(
    'thunkA',
    (_, { dispatch, extra }) => {
        extra.services.redService.run(); // uses redService
        dispatch(thunkB()); // dispatches thunkB
    },
);
```

`thunkA` uses `redService` and also declares `greenService`. A new dependency of `thunkB` changes the contract of every thunk above it. A test of `thunkA` runs `thunkB` too, so it has to provide its services:

```ts
const extra: ThunkADeps = {
    services: {
        redService: mockRedService(),
        greenService: mockGreenService(), // for thunkB
    },
};
```

Real cases in Suite: [`RunDiscoveryThunkDeps`](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/suite-common/wallet-core/src/discovery/discoveryThunks.ts#L383), [`InitThunkDeps`](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/packages/suite/src/actions/suite/initAction.ts#L93) and [`SignAndPushSendFormTransactionThunkDeps`](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/packages/suite/src/actions/wallet/send/sendFormThunks.ts#L274).

#### 🟢 Dependency Injection

Each service declares only its direct collaborators. The composition root wires them once, and a test of `serviceA` mocks only what `serviceA` calls:

```ts
type ServiceBDeps = GreenServiceDep;

const createServiceB = (deps: ServiceBDeps) => ({
    run: () => deps.greenService.run(),
});

type ServiceADeps = RedServiceDep & ServiceBDep; // nothing from inside serviceB

const createServiceA = (deps: ServiceADeps) => ({
    run: () => {
        deps.redService.run();
        deps.serviceB.run();
    },
});

// The composition root
const serviceB = createServiceB({ greenService });
const serviceA = createServiceA({ redService, serviceB });

// The test of serviceA
const serviceA = createServiceA({ redService: mockRedService(), serviceB: mockServiceB() });
```

### 🌍 Problem 3: Thunks have no owner, so state becomes a superglobal

#### 🔴 Thunks

SDK clients, provider instances, timers and registries cannot live in Redux. Thunks have no lifecycle to hold them, so they become module-level variables that any thunk reads and writes:

```ts
// package/src/thunks.ts
let clientA: ClientA | undefined; // shared by every store in the process, never disposed

export const thunkInitA = createThunk<void, void, void>('thunkInitA', (_, { dispatch }) => {
    clientA = createClientA({ onEvent: event => dispatch(eventReceived(event)) });
});

export const thunkPublicB = createThunk<void, void, void>(
    'thunkPublicB',
    async (_, { dispatch }) => {
        if (!clientA) {
            await dispatch(thunkInitA()); // whoever runs first initializes it
        }
        clientA!.run();
    },
);
```

Ownership, initialization order and disposal of `clientA` are implicit. It keeps the `dispatch` of the store that happened to initialize it, and tests must reset or mock the whole module.

Real cases in Suite:

- WalletConnect's [`let walletKit`](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/suite-common/walletconnect/src/walletConnectThunks.ts#L32), initialized by whichever of three init paths runs first, or [lazily by the pair thunk](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/suite-common/walletconnect/src/walletConnectThunks.ts#L492).
- Legacy metadata labeling's [`providerInstance` and `fetchIntervals`](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/suite/metadata/src/metadataProviderThunks.ts#L38), mutated from other files through a namespace import.
- `CoinjoinService`'s [static instance registry](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/suite/coinjoin/src/coinjoinService.ts#L36) and the [`tradeApi` singleton](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/suite-common/trading/src/tradeApi.ts#L486).
- Polling timers in token definitions, staking and the message system, the process-wide set of scoped Connect call ids, and the native device access mutex.
- `TrezorConnect`, imported directly by many thunk files.

#### 🟢 Dependency Injection

A stateful service owns `clientA`: it creates it on first use, shares it with every call and disposes it. The package's composition root creates the service once and injects it into the services that use it:

```ts
// package/src/createClientAService.ts
export const createClientAService = (deps: DispatchDep) => {
    let clientA: ClientA | undefined; // owned by this instance, not by the module

    return {
        get: () => {
            clientA ??= createClientA({ onEvent: event => deps.dispatch(eventReceived(event)) });

            return clientA;
        },
        dispose: () => {
            clientA?.dispose();
            clientA = undefined;
        },
    };
};

// package/src/createPackageCompositionRoot.ts
export const createPackageCompositionRoot = (deps: DispatchDep) => {
    const clientAService = createClientAService(deps);

    return {
        servicePublicB: createServicePublicB({ clientAService }),
        dispose: () => clientAService.dispose(),
    };
};
```

### 🎒 Problem 4: A private service must be exposed for a thunk to use it

#### 🔴 Thunks

A statically exported thunk cannot close over private dependencies, and passing them as call arguments would expose them to every caller. It has to take them from `extra`, which is shared by every thunk in the app — so a package's composition root must expose its private services for `extra`:

```ts
// package/src/createServicePrivateA.ts: an implementation detail
export type ServicePrivateADep = { servicePrivateA: ServicePrivateA };

export const createServicePrivateA = (deps: PlatformEncryptionDep): ServicePrivateA => ({
    run: () => deps.platformEncryption.encrypt(/* ... */),
});

// package/src/thunkPublicB.ts
type ThunkPublicBDeps = WithServices<ServicePrivateADep>;

export const thunkPublicB = createThunk<void, void, { extra: ThunkPublicBDeps }>(
    'thunkPublicB',
    (_, { extra }) => {
        extra.services.servicePrivateA.run();
    },
);

// package/src/createPackageCompositionRoot.ts
export const createPackageCompositionRoot = (deps: PlatformEncryptionDep) => ({
    // Returned only so that the app puts it into extra for thunkPublicB.
    servicePrivateA: createServicePrivateA({ platformEncryption: deps.platformEncryption }),
});

// package/src/index.ts: the package's public API
export { thunkPublicB } from './thunkPublicB';
export { createPackageCompositionRoot } from './createPackageCompositionRoot';
```

The package cannot keep anything private. `servicePrivateA` leaves the package with its root, every thunk in the app can call it, and nothing stops another package from depending on it.

Real cases in Suite:

- Refer a friend exposes its private backend client [`referralApiFetch`](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/suite-common/refer-a-friend/src/createReferAFriendCompositionRoot.ts#L25) through `extra.services.referAFriend` only so that its thunks, such as [`fetchReferralProgramThunk`](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/suite-common/refer-a-friend/src/referAFriendThunks.ts#L280), can call it.
- [`createStakingCompositionRoot`](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/suite-common/earn-staking/src/createStakingCompositionRoot.ts#L17) builds `stakingProductRepository` privately and returns it, together with the platform-specific `deviceAccess` it was given, so that the package's own staking thunks and middleware can reach them through `extra.services.staking`.

#### 🟢 Dependency Injection

The package's composition root creates `servicePrivateA` and injects it into `servicePublicB`. Only `servicePublicB` leaves the package:

```ts
// package/src/createServicePublicB.ts
type ServicePublicBDeps = ServicePrivateADep;

export const createServicePublicB = (deps: ServicePublicBDeps) => ({
    run: () => deps.servicePrivateA.run(),
});

// package/src/createPackageCompositionRoot.ts
export const createPackageCompositionRoot = (deps: PlatformEncryptionDep) => {
    const servicePrivateA = createServicePrivateA({ platformEncryption: deps.platformEncryption });

    return { servicePublicB: createServicePublicB({ servicePrivateA }) };
};

// package/src/index.ts: the package's public API
export { createPackageCompositionRoot } from './createPackageCompositionRoot';
```

### 🔗 Problem 5: Redux calls orchestration logic

Redux is observable state: a store of data with rules for changing it (reducers), ways to read it (selectors) and a way to be notified when it changes (subscriptions). Nothing more.

Orchestration logic may call state logic: it dispatches its results and intermediate results as plain actions, so that the UI shows them, and reads data through getters. That is the [impureim sandwich](#terminology), and it is fine. The opposite direction is the problem: state logic must never call orchestration logic.

#### 🔴 Thunks

A thunk inverts the direction. Its orchestration logic runs inside Redux, so `dispatch`, the entry point of state logic, starts impure code:

- **It runs only through `dispatch`.** Its inputs come from `dispatch`, `getState` and `extra`, and its result comes back as the payload of an action. Callers need `.unwrap()` just to get results and errors back out.
- **Errors become actions.** `createAsyncThunk` catches what the thunk throws and dispatches a `rejected` action instead. A caller that awaits `dispatch` without `.unwrap()` never sees the failure.
- **Every call is a series of actions.** Each thunk dispatches `pending` and `fulfilled` or `rejected` actions. Many middlewares and reducers listen to them, so these lifecycle actions became an implicit public API of the thunk.
- **Actions start orchestration logic.** Middlewares listen to actions and dispatch thunks in reaction, so a state change starts impure code.

```ts
// Called through `dispatch`, the result comes back as an action.
export const thunkPublicA = createThunk<Result, void, { extra: ThunkPublicADeps }>(
    'thunkPublicA',
    async (_, { dispatch, extra }) => {
        /* ... */
    },
);

const result = await dispatch(thunkPublicA()).unwrap();
```

Real case in Suite: account discovery is a process: it runs, is awaited, waits for the user and can be cancelled. Redux holds only a snapshot of it. A run starts in several thunks and ends from middlewares, deletions and UI cancels. No code owns a run.

#### 🟢 Dependency Injection

A service is a plain function. Redux is just one of its dependencies: it dispatches plain actions and reads state through getters.

```ts
type PublicADeps = DispatchDep & GetSomethingDep & ClientADep;

const createPublicA = (deps: PublicADeps) => async (): Promise<Result> => {
    const something = deps.getSomething();
    deps.dispatch(publicAStarted());

    const partial = await deps.clientA.load(something);
    deps.dispatch(publicAProgressed(partial));

    const result = await deps.clientA.finish(partial);
    deps.dispatch(publicAFinished(result));

    return result;
};

const result = await publicA();
```

In a service, `dispatch` only passes a plain action to the reducers to update the UI, and its result is treated as `void`. Orchestration logic never awaits it, reads a result from it or reaches its dependencies through it.

Until [Revisit](#revisit) 2 decouples orchestration logic from Redux completely, the direction stays one-way: orchestration logic never reads its own results back from the store. A service computes with its arguments, its dependencies and the state it holds, and returns the result. If `dispatch` were a no-op, the service would still return the correct result. Getters read only data that someone else owns.

## Decision

> [!IMPORTANT]
> [Orchestration logic](#terminology) is composed from **services** with explicit dependencies, wired once in **composition roots**. New orchestration logic is not written as thunks.

### Services

- **Only direct collaborators.** A service is created by `createX(deps)` and declares only what it uses itself. A collaborator's own dependencies are wired in the composition root and never reach the caller. The compiler checks the wiring once, at the root. The [dependency injection skill](../../skills/dependency-injection/SKILL.md) defines the shape (`XDeps`, `X`, `XDep`, `createX`, `injectX`).
- **Redux holds data and state logic, not orchestration logic.** Services dispatch their results as plain actions and read data through getters. The result of `dispatch` is never used. Reducers, actions and selectors stay, with state logic only.
- **No module-level state.** SDK clients, provider instances, timers, registries and mutexes belong to a service created in a composition root, with explicit initialization and disposal (see [Lifecycle](#stateful-and-stateless-services)). Two roots never share them.
- **SDKs are injected.** Trezor Connect is reached through `getTrezorConnect`, never through a direct import in orchestration logic.
- **Callers.** Services get each other as dependencies. Components get them with `useServices` or as dependencies of a component factory (see [Components](#components)).

### Stateful and stateless services

- **Stateless service:** holds no state between calls. Everything it needs comes from its dependencies and arguments.
- **Stateful service:** owns state, such as an SDK client, a timer or a running process, with explicit initialization and disposal.

Lifecycle:

- **Composition is synchronous.** A root only constructs and wires services. Asynchronous initialization happens on first use or in an explicit `start()` that the caller of the root runs after composition.
- **The creator disposes.** A root that creates stateful services returns `dispose`, which disposes them in reverse order of creation and may be asynchronous. The app shell disposes the top-level root, and tests dispose the roots they compose.

A composition root can register the same factory more than once, under different names, with different dependencies:

```ts
const services = {
    settingsStorage: createStorage({ backend: indexedDb }),
    secretStorage: createStorage({ backend: createEncryptedBackend({ backend: indexedDb }) }),
};
```

Each instance of a stateful service owns its own state. When instances are created on demand per id, a repository service owns them, like Suite Sync's [storage repository](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/suite-common/suite-sync/src/storage/createSuiteSyncStorageRepository.ts#L10).

### Components

A component gets services in one of two ways. Both are accepted.

#### Static component with `useServices`

> [!CAUTION]
> This is a trade-off. Most of the current codebase composes components statically, by importing them, and `useServices` lets those components use services without being converted to factories.

The component is imported directly and selects the services it needs from the React context:

```tsx
const Component2 = (props: Component2Props) => {
    const { serviceA } = useServices(injectServiceA);

    return <Component1 onSubmit={() => serviceA.run(props.id)}>{/* ... */}</Component1>;
};
```

It is simple and keeps existing components as they are. It is a [service locator](https://blog.ploeh.dk/2010/02/03/ServiceLocatorisanAnti-Pattern/), which has two limits:

- **Wiring leaks into the component.** `injectServiceA` reads the service from the app's services object by the key the composition root registered it under. The component is tied to how the app is wired, not only to the `ServiceA` contract, and gets the same implementation as the rest of the app unless a nested provider replaces the whole services object.
- **The compiler cannot check the wiring.** The services come from a React context typed as `any`, so the component's props say nothing about what it needs. A missing service is found only at runtime. Without a provider, `useServices` throws on render. With a provider that lacks the service, the injector returns `undefined`, and the failure comes only when the service is first called, often in an event handler.

#### Component as a service

> [!TIP]
> This is the purest way: a component is wired like any other service. In a React codebase it has practical limits. Every child component that needs a service has to be created in a composition root and passed down, so roots grow with the component tree. Factories must run once, never during render, or React remounts the component.

A factory gets the services and child components it uses as dependencies, and the composition root wires them:

```tsx
type Component2Deps = ServiceADep & { Component1: Component1 };

const createComponent2 =
    (deps: Component2Deps): Component2 =>
    props => (
        <deps.Component1 onSubmit={() => deps.serviceA.run(props.id)}>{/* ... */}</deps.Component1>
    );

// The composition root
const Component1 = createComponent1({ serviceB });
const Component2 = createComponent2({ serviceA, Component1 });
```

Its dependencies are explicit and checked by the compiler, and one component can be wired with different services or children. Modularization uses it: [`createBitcoinSuiteNetworkModule`](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/networks/bitcoin/network-bitcoin-suite/src/createBitcoinSuiteNetworkModule.ts#L27) creates the sign component with `createBitcoinSignComponent({ bitcoinSign: createBitcoinSign(deps) })`, and the component [calls `deps.bitcoinSign`](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/networks/bitcoin/network-bitcoin-suite/src/signVerify/createBitcoinSignComponent.tsx#L98) instead of looking it up.

### Migration

- **New code** adds no thunks, no `extra.thunks` entries and no module-level mutable state.
- **Thunks and services coexist.** A remaining thunk may call a service through `extra.services`. A service that still needs a legacy thunk receives it as an injected function created in the root.
- **Existing thunks** move to services feature by feature, in epics. A feature moves whole: its thunks become services, its module-level state gets an owner, and its tests are ported to mock only direct collaborators.
- **Lifecycle actions keep their listeners.** Before a thunk is removed, every middleware or reducer that listens to its `pending`, `fulfilled` or `rejected` action gets an explicit plain action dispatched by the service instead.

## Rejected alternatives

- **Keep thunks with strictly typed `dispatch`:** the compiler catches missing dependencies, but every parent still carries its subtree's dependencies, and stateful collaborators still have no owner.
- **Keep thunks with a global service locator (`ExtraDependenciesStatic` in `extra`):** one upstream type holds every service in the app, so parents do not list child dependencies explicitly. In practice it is a [service locator](https://blog.ploeh.dk/2010/02/03/ServiceLocatorisanAnti-Pattern/) that hides every thunk's real dependencies behind one app-wide type: every thunk effectively depends on the whole app's services, tests must guess what a call tree actually uses, domain types leak into a central upstream package (breaking encapsulation and modularization), and Problems 1, 3, 4 and 5 remain unsolved.
- **Inject thunks into thunks (`extra.thunks`):** already deprecated. It hides the same subtree dependencies behind a static object filled outside the composition root.
- **Module-level singletons with setters:** they remain superglobals, with implicit initialization order and shared state between stores and tests.
- **Redux listener middleware or sagas:** they still coordinate orchestration logic through actions and a state snapshot.
- **DI container with decorators (InversifyJS, TSyringe, TypeDI, NestJS):** their autowiring resolves class constructor parameters at runtime from `reflect-metadata`, so a missing dependency is found only at runtime. They can also register plain factories, but then the wiring is written by hand, as in Pure DI, behind a container API. Their decorators rely on TypeScript's legacy `experimentalDecorators` and `emitDecoratorMetadata`, because standard decorators have no parameter decorators, and React Native needs extra Babel plugins for them.
- **DI container without decorators (Awilix, typed-inject, Brandi, RSDI, iti):** they work with factories and wire the graph automatically, but they add a library and a registration API on top. Awilix finds a missing dependency only at runtime. typed-inject checks the wiring at compile time, but needs positional arguments and a static `inject` array instead of `createX(deps)`. Brandi needs a token for every dependency. RSDI and iti check the wiring at compile time and keep `createX(deps)` unchanged, so they are the candidates once composition roots grow too large (see [Revisit](#revisit)). The comparison is in [#36030](https://github.com/trezor/trezor-suite/issues/36030).
- **Effect (`Context`, `Layer`):** the compiler tracks every requirement in the type, and layers handle resource acquisition and release. It is a whole programming model with its own types for effects and errors, not only DI, and adopting it is a much larger change than this decision.
- **React Context as the DI mechanism:** it is a service locator scoped to the component tree, and only components can use it. Services cannot, and the compiler does not check that a provider has what a component reads. `useServices` uses it only as a bridge from a composition root into React (see [Components](#components)).

> [!CAUTION]
> We reject these libraries for now as a premature optimization, not because they are wrong (some are). Classes and runtime metadata make the wiring more complicated and add runtime overhead, and each library brings its own complexity and biases about how code is structured. We value simplicity, and we require type safety: a missing service must fail at compile time, not at runtime. Pure DI needs nothing but functions and types, and it stays open to any of the above: if roots outgrow it, the same factories can be registered in a container or wrapped in layers later, without rewriting the services.

## Consequences

### Harder

Indirection: an implementation is no longer one import away. A service sees only a contract, and finding the implementation means looking at the composition root.

Composition roots grow and need module-level roots to stay readable.

### Easier

> [!WARNING]
> The indirection pays off quickly. Tasks that were **hard with thunks** become trivial:

- **Swap an implementation per platform**, such as the router or persistence: one line in each application's composition root, with no change in the orchestration logic that uses it.
- **Measure a process**, such as the duration and outcome of a discovery run: wrap the one awaited call.
- **Run orchestration logic in Storybook, E2E or tests** with a fake device, backend or clock: compose a root with fakes instead of mocking modules.
- **Add a dependency deep down:** only the composition root changes, not every caller above it.

This follows from:

1. 🔩 **Dependency on interfaces, not implementations.** A service depends on contracts, never on another service's implementation, the whole store or the platform. It is reusable: another feature, network module or application uses it with its own implementations, such as desktop and mobile. It is testable: a test passes typed mocks of the contracts instead of `jest.mock`.
2. 🪆 **Loose coupling.** A service knows only its direct collaborators, so a change inside a collaborator, including a new dependency, stays local to it and the composition root.
3. 🌍 **Explicit ownership and lifecycle.** Stateful collaborators have an owner, explicit initialization and disposal, and each composition root has its own instances.
4. 🎒 **Encapsulation.** A package exposes only its public services and keeps the rest private.
5. 🔗 **Composability.** Services are plain functions combined in composition roots. A root can wire the same factory several times with different dependencies or configuration, or replace one implementation in one part of the application. A process is one awaited call, so cross-cutting concerns such as analytics, timing or cancellation wrap it in one place.

## Revisit

1. **Observable services** will be needed, so that components reactively observe state that a service owns instead of Redux. Probably a new ADR. The refactoring of discovery will most likely need them.
2. **Orchestration logic needs to be decoupled from Redux.** Services then get no `getState` or `dispatch` at all. Getters stay: they declare only a parameter and a return type, so something other than the store, such as an observable service, can back them.
3. **Composition roots** will need better organization as they grow. We may consider better tooling or a library.
4. **Middlewares** react to thunk lifecycle actions today. How they work once thunks are gone is a topic for another ADR.
5. **Lazy loading.** A root that imports every factory pulls all orchestration logic into the initial bundle, while thunks load with their lazily loaded pages. Loading a module's composition root per route and registering it into the app, like a plugin system, is a topic for another ADR. This ADR does not mean that everything is wired eagerly at startup.

## Sources

- Mark Seemann: [Pure DI](https://blog.ploeh.dk/2014/06/10/pure-di/), [Composition Root](https://blog.ploeh.dk/2011/07/28/CompositionRoot/), [Service Locator is an Anti-Pattern](https://blog.ploeh.dk/2010/02/03/ServiceLocatorisanAnti-Pattern/), [Dependency rejection](https://blog.ploeh.dk/2017/02/02/dependency-rejection/), [Impureim sandwich](https://blog.ploeh.dk/2020/03/02/impureim-sandwich/)
- Gary Bernhardt: [Functional Core, Imperative Shell](https://www.destroyallsoftware.com/screencasts/catalog/functional-core-imperative-shell)
- [Evolu: Dependency injection](https://www.evolu.dev/docs/dependency-injection)
