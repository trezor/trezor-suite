# Dependency Injection

## Context

Most Suite logic lives in Redux thunks. Thunks give us five recurring problems:

1. 🪆 they make every caller responsible for the dependencies of everything below it,
2. 🔩 they import each other's implementations, so a test can replace a child thunk only with `jest.mock`,
3. 🎒 they force a feature to expose its private services to the whole app,
4. 🌍 they have no owner, so anything stateful that cannot go into Redux ends up as a module-level variable,
5. 🔗 and they write business logic in Redux, although Redux is only observable state.

### 🪆 Problem 1: A parent thunk must provide the dependencies of all its children

#### 🔴 Thunks

A thunk gets its dependencies from `extra` and passes the same `extra` to every thunk it dispatches. A parent therefore declares not only what it uses, but everything its children use:

```ts
type ThunkBDeps = WithServices<GreenServiceDep>;

const thunkB = createThunk<void, void, { extra: ThunkBDeps }>('thunkB', (_, { extra }) => {
    extra.services.greenService.run(); // uses greenService
});

type ThunkADeps = WithServices<RedServiceDep> & // for itself
    ThunkBDeps; // for its child thunkB: greenService

const thunkA = createThunk<void, void, { extra: ThunkADeps }>('thunkA', (_, { dispatch, extra }) => {
    extra.services.redService.run(); // uses redService
    dispatch(thunkB()); // dispatches thunkB
});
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

Real cases in Suite: [`RunDiscoveryThunkDeps`](https://github.com/trezor/trezor-suite/blob/develop/suite-common/wallet-core/src/discovery/discoveryThunks.ts#L383), [`InitThunkDeps`](https://github.com/trezor/trezor-suite/blob/develop/packages/suite/src/actions/suite/initAction.ts#L83) and [`SignAndPushSendFormTransactionThunkDeps`](https://github.com/trezor/trezor-suite/blob/develop/packages/suite/src/actions/wallet/send/sendFormThunks.ts#L274).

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

### 🔩 Problem 2: A thunk depends on its child's implementation, so tests must mock modules

#### 🔴 Thunks

A parent thunk imports its child and dispatches it. It programs against the implementation, not against an interface, so nobody can give it a different one:

```ts
// package/src/thunkA.ts
import { thunkB } from './thunkB'; // the implementation, fixed at import time

export const thunkA = createThunk<void, void, { extra: ThunkADeps }>('thunkA', (_, { dispatch }) => {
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

Real cases in Suite: [`sendTransactionThunk.test.ts`](https://github.com/trezor/trezor-suite/blob/develop/suite-common/trading/src/thunks/exchange/sendTransactionThunk.test.ts#L23) wraps `sendDexTransactionThunk` in a module mock to spy on it, and [`broadcastStakingStepThunk.test.ts`](https://github.com/trezor/trezor-suite/blob/develop/suite-common/earn-staking/src/engine/broadcastStakingStepThunk.test.ts#L50) replaces `trackStakingStepConfirmationThunk` and even `fetchAndUpdateAccountThunk` inside the whole `@suite-common/wallet-core` package.

#### 🟢 Dependency Injection

`serviceA` depends on the `ServiceB` contract. The composition root passes the implementation, and a test passes a typed mock:

```ts
type ServiceADeps = ServiceBDep; // the contract, not the implementation

const createServiceA = (deps: ServiceADeps) => ({
    run: () => deps.serviceB.run(),
});

// The composition root
const serviceA = createServiceA({ serviceB: createServiceB({ greenService }) });

// The test of serviceA: a typed object instead of a module mock
const serviceB: ServiceB = { run: jest.fn() };
const serviceA = createServiceA({ serviceB });
```

### 🎒 Problem 3: A private service must be exposed for a thunk to use it

#### 🔴 Thunks

`extra` is the only way to give a thunk anything, and it is shared by every thunk in the app. A package's public thunk can use a service private to the package only if the package's composition root exposes the service for `extra`:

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

- Refer a friend exposes its private backend client [`referralApiFetch`](https://github.com/trezor/trezor-suite/blob/develop/suite-common/refer-a-friend/src/createReferAFriendCompositionRoot.ts#L22) through `extra.services.referAFriend` only so that its thunks, such as [`fetchReferralProgramThunk`](https://github.com/trezor/trezor-suite/blob/develop/suite-common/refer-a-friend/src/referAFriendThunks.ts#L271), can call it.
- [`createStakingCompositionRoot`](https://github.com/trezor/trezor-suite/blob/develop/suite-common/earn-staking/src/createStakingCompositionRoot.ts#L17) builds `stakingProductRepository` privately and returns it, together with the platform-specific `deviceAccess` it was given, only so that the package's own staking thunks can reach them through `extra.services.staking`.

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

### 🌍 Problem 4: Thunks have no owner, so state becomes a superglobal

#### 🔴 Thunks

SDK clients, provider instances, timers and registries cannot live in Redux. Thunks have no lifecycle to hold them, so they become module-level variables that any thunk reads and writes:

```ts
// package/src/thunks.ts
let clientA: ClientA | undefined; // shared by every store in the process, never disposed

export const thunkInitA = createThunk<void, void, void>('thunkInitA', (_, { dispatch }) => {
    clientA = createClientA({ onEvent: event => dispatch(eventReceived(event)) });
});

export const thunkPublicB = createThunk<void, void, void>('thunkPublicB', async (_, { dispatch }) => {
    if (!clientA) {
        await dispatch(thunkInitA()); // whoever runs first initializes it
    }
    clientA!.run();
});
```

Ownership, initialization order and disposal of `clientA` are implicit. It keeps the `dispatch` of the store that happened to initialize it, and tests must reset or mock the whole module.

Real cases in Suite:

- WalletConnect's [`let walletKit`](https://github.com/trezor/trezor-suite/blob/develop/suite-common/walletconnect/src/walletConnectThunks.ts#L32), initialized by whichever of three init paths runs first, or [lazily by the pair thunk](https://github.com/trezor/trezor-suite/blob/develop/suite-common/walletconnect/src/walletConnectThunks.ts#L492).
- Legacy metadata labeling's [`providerInstance` and `fetchIntervals`](https://github.com/trezor/trezor-suite/blob/develop/suite/metadata/src/metadataProviderThunks.ts#L38), mutated from other files through a namespace import.
- `CoinjoinService`'s [static instance registry](https://github.com/trezor/trezor-suite/blob/develop/suite/coinjoin/src/coinjoinService.ts#L36) and the [`tradeApi` singleton](https://github.com/trezor/trezor-suite/blob/develop/suite-common/trading/src/tradeApi.ts#L486).
- Polling timers in token definitions, staking and the message system, the process-wide set of scoped Connect call ids, and the native device access mutex.
- `TrezorConnect`, imported directly by 61 of 185 thunk files.

#### 🟢 Dependency Injection

The package's composition root owns `clientA`: it creates it once, injects it into the services that use it and disposes it with the root:

```ts
// package/src/createPackageCompositionRoot.ts
export const createPackageCompositionRoot = (deps: DispatchDep) => {
    const clientA = createClientA({ onEvent: event => deps.dispatch(eventReceived(event)) });

    return {
        servicePublicB: createServicePublicB({ clientA }),
        dispose: () => clientA.dispose(),
    };
};
```

### 🔗 Problem 5: Business logic is written in Redux instead of using it

Redux is observable state: a store of data with rules for changing it (reducers), ways to read it (selectors) and a way to be notified when it changes (subscriptions). Nothing more. Business logic should use it the way it uses any other dependency: change data by dispatching plain actions and read it through getters.

#### 🔴 Thunks

The logic of a thunk is written in Redux and only exists inside a store:

- **It runs only through `dispatch`.** Its inputs come from `dispatch`, `getState` and `extra`, and its result comes back as the payload of an action. There are 365 `.unwrap()` calls in the codebase just to get results and errors back out.
- **Errors become actions.** `createAsyncThunk` catches what the logic throws and dispatches a `rejected` action instead. A caller that awaits `dispatch` without `.unwrap()` never sees the failure.
- **Every call is a series of actions.** Each thunk dispatches `pending` and `fulfilled` or `rejected` actions that no reducer needs, and its name lives in the global action namespace.
- **Tests need a store.** A test of the logic builds state, a mock `dispatch` and `extra` (28 test files use `createMockDispatch`) instead of calling a function with its collaborators.

```ts
// Callable only through a store, the result comes back as an action.
export const thunkPublicA = createThunk<Result, void, { extra: ThunkPublicADeps }>(
    'thunkPublicA',
    async (_, { dispatch, extra }) => {
        /* ... */
    },
);

const result = await dispatch(thunkPublicA()).unwrap();
```

Real case in Suite: account discovery is a process: it runs, is awaited, waits for the user and can be cancelled. Redux holds only a snapshot of it. A run starts in four thunks, ends from middlewares, deletions and UI cancels, and about 130 files read it from Redux. No code owns a run, so anything about a whole run, such as reporting its outcome and duration (#32267), has to be rebuilt from state transitions. The [discovery epic](https://github.com/trezor/trezor-suite/issues/35209) records the details.

#### 🟢 Dependency Injection

A service is a plain function. Redux is just one of its dependencies: it dispatches plain actions and reads state through getters.

```ts
type PublicADeps = DispatchDep & GetSomethingDep;

const createPublicA = (deps: PublicADeps) => async (): Promise<Result> => {
    /* ... */
};

const result = await publicA();
```

### Suite Sync already does it right

[`createSuiteSyncCompositionRoot`](https://github.com/trezor/trezor-suite/blob/develop/suite-common/suite-sync/src/createSuiteSyncCompositionRoot.ts) builds the whole feature from services once:

- Each service declares only its direct collaborators. [`createTurnOnSuiteSync`](https://github.com/trezor/trezor-suite/blob/develop/suite-common/suite-sync/src/createTurnOnSuiteSync.ts) needs `ensureWalletSuiteSyncOn`, `dispatch` and two getters. It knows nothing about the keys, quota, storage and relays that `ensureWalletSuiteSyncOn` itself needs.
- Stateful parts have an owner. The repository of Evolu-backed storages, one per wallet, and the subscription storage are created in the root and passed to the services that use them. There is no module-level state.
- Redux stays for data. Services `dispatch` actions and read state through getters made with `toGetter`.
- Tests mock only direct collaborators with `createMockDeps`, without a store.

```ts
// createTurnOnSuiteSync.ts: only direct collaborators
export type TurnOnSuiteSyncDeps = {
    getIsSuiteSyncEnabled: () => boolean;
    dispatch: Dispatch;
} & EnsureWalletSuiteSyncOnDep &
    GetDeviceForStaticSessionIdDep;

// createSuiteSyncCompositionRoot.ts: the root owns the state and wires everything once
const suiteSyncStorageRepository = createSuiteSyncStorageRepository();

const ensureWalletSuiteSyncOn = createEnsureWalletSuiteSyncOnWithErrorHandler({
    dispatch: deps.dispatch,
    ensureWalletSuiteSyncOn: createEnsureWalletSuiteSyncOn({ getState: deps.getState /* ... */ }),
});

return {
    turnOnSuiteSync: createTurnOnSuiteSync({
        getIsSuiteSyncEnabled,
        dispatch: deps.dispatch,
        ensureWalletSuiteSyncOn,
        getDeviceForStaticSessionId,
    }),
    // ...
};
```

## Decision

> [!IMPORTANT]
> Application logic is composed from **services** with explicit dependencies, wired once in **composition roots**. New logic is not written as thunks. A **stateful observable service** is the special case for running processes.

### Services

- **Only direct collaborators.** A service is created by `createX(deps)` and declares only what it uses itself. A collaborator's own dependencies are wired in the composition root and never reach the caller. The compiler checks the wiring once, at the root. The [dependency injection skill](../../skills/dependency-injection/SKILL.md) defines the shape (`XDeps`, `X`, `XDep`, `createX`, `injectX`).
- **Redux holds data, not logic.** Services change data by dispatching plain actions and read it through getters. Reducers, actions and selectors stay.
- **No module-level state.** SDK clients, provider instances, timers, registries and mutexes belong to a service created in a composition root, with explicit initialization and disposal. Two roots never share them.
- **SDKs are injected.** Trezor Connect is reached through `getTrezorConnect`, never through a direct import in application logic.
- **Callers.** React gets services with `useServices`, and services get each other as dependencies. During migration, a remaining thunk may call a service through `extra.services`. A service that still needs a legacy thunk receives it as an injected function created in the root, never through `extra.thunks`.

### Hooks are wiring only

A hook calls `useServices`, `useObservable` and `useSelector` and passes the results to plain functions. Any logic, including values derived from service and Redux state, lives in those functions, which are tested without React.

### Stateful observable services

A stateful service is the case where dependency injection replaces state that would otherwise be a superglobal or a process kept in Redux. Use one when the thing is not data but a running process: a promise that needs synchronization, with state that is more than plain values.

`@trezor/dependency-injection` provides the contract and a helper:

```ts
export type Observable<T> = {
    getSnapshot: () => T;
    subscribe: (listener: () => void) => () => void;
};

// The service keeps `update` private and exposes only `state`.
export const createObservableState = <T>(initial: T) => {
    /* ... */
    return { state, update };
};
```

- **One writer.** Only the service changes its state, through its own methods (`start`, `cancel`, …). Contracts expose no setters.
- **Immutable snapshots.** Every change replaces the snapshot and never mutates it.
- **React** reads a slice with `useObservable(x.state, selector)`, built on `useSyncExternalStore`. The selector result is compared with `Object.is`, so a component re-renders only when its slice changes. `useObservable` lives next to `useServices`.
- **Thunks and other services** await the service's methods or read `deps.x.state.getSnapshot()`.
- **Redux selectors never read services.** A value derived from both is a plain function that takes both values.
- **No Redux mirror.** Readers observe the service. Its state is not copied into Redux.
- **Reacting to a process.** Code that must act after a process does something awaits the method that runs it and continues explicitly. Nothing listens to Redux actions to learn what a process did.

```ts
const { discovery } = useServices(injectDiscovery);
const run = useObservable(discovery.state, state => state.runs[devicePath]);
```

### Lifetime

- **Singleton:** one instance per composition root, e.g. discovery.
- **Repository:** one per composition root, holding instances keyed by an id, created on demand and disposed when removed, like Suite Sync's storage repository. Each instance owns its own state. The repository exposes an observable only if consumers need the set of instances.
- **Tests** create a fresh instance from its factory with mocked direct collaborators, without a store.

### Example: discovery

Illustrative only; the details belong to the [discovery epic](https://github.com/trezor/trezor-suite/issues/35209).

```ts
export type Discovery = {
    state: Observable<DiscoveryState>;
    start: (params: StartDiscoveryParams) => Promise<DiscoveryOutcome>;
    restart: (params: StartDiscoveryParams) => Promise<DiscoveryOutcome>;
    cancel: (devicePath: DeviceUniquePath) => void;
    submitPassphrase: (devicePath: DeviceUniquePath) => void;
};
```

A run is one awaited operation from start to outcome. Waiting for the user happens inside it, and `cancel` aborts it, so the run always settles with its own outcome. Reporting the outcome and its duration wraps `start` in one place:

```ts
export const createReportedDiscovery = (deps: ReportedDiscoveryDeps): Discovery => ({
    ...deps.discovery,
    start: async params => {
        const startedAt = Date.now();
        const outcome = await deps.discovery.start(params);
        deps.analytics.report(toDiscoveryResultEvent(params, outcome, Date.now() - startedAt));

        return outcome;
    },
});
```

### Migration

- **New code** adds no thunks, no `extra.thunks` entries and no module-level mutable state.
- **Existing thunks** move to services feature by feature, in epics. Discovery is the first ([#35209](https://github.com/trezor/trezor-suite/issues/35209)). A feature moves whole: its thunks become services, its module-level state gets an owner, and its tests are ported to mock only direct collaborators.

## Rejected alternatives

- **Keep thunks with strictly typed `dispatch`:** done in [#35731](https://github.com/trezor/trezor-suite/pull/35731). The compiler catches missing dependencies, but every parent still carries its subtree's dependencies, and stateful collaborators still have no owner.
- **Inject thunks into thunks (`extra.thunks`):** already deprecated. It hides the same subtree dependencies behind a static object filled outside the composition root.
- **Module-level singletons with setters:** they remain superglobals, with implicit initialization order and shared state between stores and tests.
- **Keep processes in Redux, or mirror a service's state into Redux:** the process stays spread across thunks, middlewares and reducers, or there are two sources of truth and every reader stays coupled to Redux.
- **jotai vanilla stores or an rxjs `BehaviorSubject` for observable state:** library types leak into service contracts. jotai is used only on mobile and rxjs only as a transitive dependency, while our contract maps one to one onto `useSyncExternalStore`.
- **Redux listener middleware or sagas:** they still coordinate logic through actions and a state snapshot.

## Consequences

- **Easier:** every unit declares only its direct dependencies, and the compiler checks the wiring once at the root. Tests mock direct collaborators only, as typed objects instead of `jest.mock`. Stateful collaborators have an owner, a lifecycle and per-root isolation. A process is one awaited operation, so cross-cutting concerns such as analytics and timing wrap it in one place.
- **Harder:** composition roots grow and need module-level roots to stay readable, which [ADR-001](001-separate-app-and-lego-code.md#app-modules) already allows. Thunks and services coexist until migration finishes, and migrating takes many epics. A value derived from Redux and service state cannot be a memoized Redux selector.
- **Ruled out:** new thunks, `extra.thunks`, module-level mutable state, direct SDK singleton imports in application logic, and Redux selectors reading services.
- **Not a concern:** Redux DevTools and the Redux logger do not show service state.
- **Unchanged:** confidential data in a service snapshot (device state, descriptors, balances) is redacted before it reaches logs or Sentry, as for Redux state today.
- **Revisit** if composition roots become hard to follow despite module-level roots, or if many stateful services need values derived across each other.
