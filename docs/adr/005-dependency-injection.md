# Dependency Injection

## Context

Most Suite logic lives in Redux thunks. Thunks give us four recurring problems:

1. 🪆 they make every caller responsible for the dependencies of everything below it,
2. 🎒 they hand every thunk the whole `extra` even when it needs one private service,
3. 🌍 they have no owner, so anything stateful that cannot go into Redux ends up as a module-level variable,
4. 🔗 and they write business logic in Redux, although Redux is only observable state.

### 🪆 Problem 1: A parent thunk must provide the dependencies of all its children

A thunk receives its dependencies through `extra`, and so does every thunk it dispatches. The parent's contract therefore has to contain the dependencies of its whole subtree:

- [`RunDiscoveryThunkDeps`](https://github.com/trezor/trezor-suite/blob/develop/suite-common/wallet-core/src/discovery/discoveryThunks.ts#L383) needs `analytics` because of `updateDiscoveryThunk`, `getTradedAccountKeys` because of `reportAccountInfoThunk`, `reportSecurityCheck` because of `processDiscoveryEntropyCheckThunk`, and `thunks.fetchAndSaveMetadata` because of a helper. Onboarding's `goToSuiteThunk` sits on top of it and inherits all of them.
- [`InitThunkDeps`](https://github.com/trezor/trezor-suite/blob/develop/packages/suite/src/actions/suite/initAction.ts#L83) intersects six dependency types and fifteen state types. Through WalletConnect it requires `lockDevice`, which only the connect-popup flow four levels down uses.
- [`SignAndPushSendFormTransactionThunkDeps`](https://github.com/trezor/trezor-suite/blob/develop/packages/suite/src/actions/wallet/send/sendFormThunks.ts#L274) requires `getIsWindowVisible`, because a grandchild that syncs accounts with the blockchain uses it.

```ts
// discoveryThunks.ts
export type RunDiscoveryThunkDeps = WithServices<AnalyticsDep & GetTradedAccountKeysDep> & // children
    ProcessDiscoveryEntropyCheckThunkDeps & // a child thunk
    { thunks: FetchAndSaveMetadataDep }; // a helper

// initAction.ts
type InitThunkDeps = ConnectInitThunkDeps &
    GotoThunkDeps &
    InitBlockchainThunkDeps &
    InitTokenDefinitionsThunkDeps &
    PeriodicFetchFiatRatesThunkDeps &
    WalletConnectInitThunkDeps & // brings `lockDevice` from four levels down
    WithServices<InitThunkDesktopApiDep>;
```

The codebase has 215 `…ThunkDeps` and 416 `…ThunkState` types, many of them aliases that only repeat a child's type. The contracts are typed, linted and complete: a thunk can use only what its Deps declare, [`enforce-thunk-contracts`](https://github.com/trezor/trezor-suite/blob/develop/eslint-local-rules/named-contracts/thunks/rule.ts) keeps them named and next to the thunk, [`no-unused-intersection-members`](https://github.com/trezor/trezor-suite/blob/develop/eslint-local-rules/no-unused-intersection-members/README.md) reports members the thunk does not need, and `dispatch` inside a thunk is typed by the thunk's own contract, so a parent that does not declare a child's State and Deps does not compile.

Making the compiler check this ([#35731](https://github.com/trezor/trezor-suite/pull/35731)) showed the cost. About 30 parents across eight packages had silently missed a child's dependencies; the app only worked because every thunk receives the same `extra` holding every service. Completing them grew contracts far from where the dependencies are used, and the tests built from those contracts:

```ts
// createThunk.ts: a thunk dispatches children with its own contract
dispatch: ThunkDispatch<TState, TExtra, UnknownAction>;

// discoveryThunks.ts: starting a run must declare everything the run needs
export type StartDiscoveryThunkDeps = RunDiscoveryThunkDeps;

// ejectAllWalletsThunk.ts: ejecting wallets restarts discovery, so it carries the discovery services
export type EjectAllWalletsThunkDeps = CancelDiscoveryForRestartThunkDeps & StartDiscoveryThunkDeps;
```

The compiler now keeps the contracts honest, but it cannot make them local: every parent still declares the dependencies of its whole subtree.

Tests pay the same price. A test of a parent must mock the services of its grandchildren, like [discovery's `createExtra`](https://github.com/trezor/trezor-suite/blob/develop/suite-common/wallet-core/src/discovery/discoveryThunks.test.ts#L190) or `goToSuite.test.ts`, which supplies `fetchAndSaveMetadata` and `getTradedAccountKeys` used three levels down. Mocking the child thunks away does not help: the test of `ejectAllWalletsThunk` replaces both of its children with mocks and still has to supply `analytics`, `getTradedAccountKeys`, `reportSecurityCheck` and `fetchAndSaveMetadata`, because the contract demands them.

```ts
const createExtra = (): RunDiscoveryThunkDeps => ({
    services: {
        analytics: mockAnalytics(),
        getTradedAccountKeys: mockGetTradedAccountKeys(),
        reportSecurityCheck: jest.fn(), // for a child thunk
    },
    thunks: { fetchAndSaveMetadata: jest.fn() }, // for a helper
});
```

### 🎒 Problem 2: A thunk gets the whole `extra`, even when it needs one private service

`extra` is the only way to give a thunk anything, so a feature must publish its internal building blocks there, bundled into one object. Refer a friend shows it. [`fetchReferralProgramThunk`](https://github.com/trezor/trezor-suite/blob/develop/suite-common/refer-a-friend/src/referAFriendThunks.ts#L271) needs exactly one function: `referralApiFetch`, the feature's private client of the referral backend. Its contract is [`WithServices<ReferAFriendDep>`](https://github.com/trezor/trezor-suite/blob/develop/suite-common/refer-a-friend/src/referAFriendThunks.ts#L28), the whole [`ReferAFriend`](https://github.com/trezor/trezor-suite/blob/develop/suite-common/refer-a-friend/src/createReferAFriendCompositionRoot.ts#L22) object: the API client together with deriving the referral key on the device, loading and saving the encrypted key, and evicting it from the session cache.

```ts
type ReferAFriendThunkDeps = WithServices<ReferAFriendDep>; // the whole ReferAFriend object

export const fetchReferralProgramThunk = createThunk<void, void, { extra: ReferAFriendThunkDeps }>(
    `${REFER_A_FRIEND_MODULE}/fetchReferralProgramThunk`,
    async (_, { dispatch, extra }) => {
        // The only service the thunk uses.
        const result = await extra.services.referAFriend.referralApiFetch({
            method: 'GET',
            endpoint: 'v1/program',
        });
        // ...
    },
);

// The test mocks the whole object for every thunk.
const extra = createMockDeps<JoinReferralProgramThunkDeps>({
    services: {
        referAFriend: {
            referralApiFetch,
            retrieveReferralKeyFromDevice,
            loadReferralKey,
            saveReferralKey,
            removeReferralKeyFromSession,
        },
    },
});
```

- **Private parts become public.** `referralApiFetch` and the session cache's `remove` are implementation details of refer a friend, yet anything with `extra` can call them through `extra.services.referAFriend`.
- **The contract overstates the dependencies.** The type says that fetching the public program needs the device, encryption and key storage. The [test setup](https://github.com/trezor/trezor-suite/blob/develop/suite-common/refer-a-friend/src/referAFriendThunks.test.ts#L128) mocks all five functions for every thunk.
- **Thunks shape the composition root.** Instead of wiring each operation with what it uses, the [root](https://github.com/trezor/trezor-suite/blob/develop/suite-common/refer-a-friend/src/createReferAFriendCompositionRoot.ts#L42) flattens its internals into one object for `extra`, and plain helpers between the thunks receive the whole object by hand (`referAFriend: ReferAFriendDep['referAFriend']`).

As services, each operation declares only what it uses, and `referralApiFetch` never leaves the root:

```ts
export type FetchReferralProgramDeps = ReferralApiFetchDep & DispatchDep;

export const createFetchReferralProgram = (deps: FetchReferralProgramDeps) => async () => {
    const result = await deps.referralApiFetch({ method: 'GET', endpoint: 'v1/program' });
    // ...
};

// createReferAFriendCompositionRoot
const referralApiFetch = createReferralApiFetch({ fetch: deps.fetch, getReferAFriendApiUrl });

return {
    fetchReferralProgram: createFetchReferralProgram({ referralApiFetch, dispatch: deps.dispatch }),
    joinReferralProgram: createJoinReferralProgram({
        referralApiFetch,
        obtainReferralKey,
        dispatch: deps.dispatch,
    }),
};
```

### 🌍 Problem 3: Thunks have no owner, so state becomes a superglobal

SDK clients, provider instances, timers and registries cannot live in Redux. Thunks have no lifecycle to hold them, so they become module-level variables that any thunk reads and writes:

- **WalletConnect.** [`let walletKit`](https://github.com/trezor/trezor-suite/blob/develop/suite-common/walletconnect/src/walletConnectThunks.ts#L32) is a process-wide variable assigned by whichever init runs first. Three code paths trigger init, and the pair thunk [lazily inits it too](https://github.com/trezor/trezor-suite/blob/develop/suite-common/walletconnect/src/walletConnectThunks.ts#L492). The SDK's event handlers keep the `dispatch` of the store that initialized it, and nothing ever disposes it.
- **Legacy metadata labeling.** [`providerInstance` and `fetchIntervals`](https://github.com/trezor/trezor-suite/blob/develop/suite/metadata/src/metadataProviderThunks.ts#L38) are exported mutable objects. Other files mutate them through a namespace import, and a thunk returns the provider instance, which turns `dispatch` into a service locator.
- **Many more:** `CoinjoinService`'s [static instance registry](https://github.com/trezor/trezor-suite/blob/develop/suite/coinjoin/src/coinjoinService.ts#L36), the [`tradeApi` singleton](https://github.com/trezor/trezor-suite/blob/develop/suite-common/trading/src/tradeApi.ts#L486) with a static API key, polling timers in token definitions, staking and the message system, the process-wide set of scoped Connect call ids, and the native device access mutex. There are about 20–25 such globals reachable from thunks and middlewares.
- **SDK singletons.** 61 of 185 thunk files import `TrezorConnect` directly, and 37 test files `jest.mock('@trezor/connect')`. The same apps already inject it as `getTrezorConnect` elsewhere.

```ts
// walletConnectThunks.ts
let walletKit: IWalletKit; // assigned by whichever init runs first, never disposed

export const walletConnectPairThunk = createThunk(/* ... */ async ({ uri }, { dispatch }) => {
    if (!walletKit) {
        await dispatch(walletConnectInitThunk());
    }
    await walletKit.pair({ uri });
});

// metadataProviderThunks.ts
export const providerInstance: Record<DataType, ProviderInstance | undefined> = {
    labels: undefined,
    passwords: undefined,
};
export const fetchIntervals: { [id: FetchIntervalTrackingId]: any } = {};

// metadataLabelingActions.ts
import * as metadataProviderActions from './metadataProviderThunks';

clearInterval(metadataProviderActions.fetchIntervals[fetchIntervalTrackingId]);
delete metadataProviderActions.fetchIntervals[fetchIntervalTrackingId];

// coinjoinService.ts, tradeApi.ts
class CoinjoinService {
    private static instances: Record<NetworkSymbol, CoinjoinServiceInstance> = {};
}
export const tradeApi = new TradeApi();
```

Ownership, initialization order and disposal of this state are implicit. It is shared by every store in the process, and tests must reset or mock whole modules.

### 🔗 Problem 4: Business logic is written in Redux instead of using it

Redux is observable state: a store of data with rules for changing it (reducers), ways to read it (selectors) and a way to be notified when it changes (subscriptions). Nothing more. Business logic should use it the way it uses any other dependency: change data by dispatching plain actions and read it through getters.

A thunk is the opposite. The logic is written in Redux and only exists inside a store:

- **It runs only through `dispatch`.** Its inputs come from `dispatch`, `getState` and `extra`, and its result comes back as the payload of an action. There are 365 `.unwrap()` calls in the codebase just to get results and errors back out.
- **Errors become actions.** `createAsyncThunk` catches what the logic throws and dispatches a `rejected` action instead. A caller that awaits `dispatch` without `.unwrap()` never sees the failure.
- **Every call is a series of actions.** Each thunk dispatches `pending` and `fulfilled` or `rejected` actions that no reducer needs, and its name lives in the global action namespace.
- **Tests need a store.** A test of the logic builds state, a mock `dispatch` and `extra` (28 test files use `createMockDispatch`) instead of calling a function with its collaborators.

```ts
// Written in Redux: callable only through a store, the result comes back as an action
export const fetchReferralProgramThunk = createThunk(
    `${REFER_A_FRIEND_MODULE}/fetchReferralProgramThunk`,
    async (_, { dispatch, extra }) => {
        /* ... */
    },
);

await dispatch(fetchReferralProgramThunk()).unwrap();

// Uses Redux: a plain function, Redux is just one of its dependencies
const fetchReferralProgram = createFetchReferralProgram({ referralApiFetch, dispatch });

await fetchReferralProgram();
```

#### A running process kept in Redux

Account discovery is a process: it runs, is awaited, waits for the user and can be cancelled. Redux holds only a snapshot of it. A run starts in four thunks, ends from middlewares, deletions and UI cancels, and about 130 files read it from Redux. No code owns a run, so anything about a whole run, such as reporting its outcome and duration (#32267), has to be rebuilt from state transitions. The [discovery epic](https://github.com/trezor/trezor-suite/issues/35209) records the details.

#### Suite Sync already does it right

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

- **Easier:** every unit declares only its direct dependencies, and the compiler checks the wiring once at the root. Tests mock direct collaborators only. Stateful collaborators have an owner, a lifecycle and per-root isolation. A process is one awaited operation, so cross-cutting concerns such as analytics and timing wrap it in one place.
- **Harder:** composition roots grow and need module-level roots to stay readable, which [ADR-001](001-separate-app-and-lego-code.md#app-modules) already allows. Thunks and services coexist until migration finishes, and migrating takes many epics. A value derived from Redux and service state cannot be a memoized Redux selector.
- **Ruled out:** new thunks, `extra.thunks`, module-level mutable state, direct SDK singleton imports in application logic, and Redux selectors reading services.
- **Not a concern:** Redux DevTools and the Redux logger do not show service state.
- **Unchanged:** confidential data in a service snapshot (device state, descriptors, balances) is redacted before it reaches logs or Sentry, as for Redux state today.
- **Revisit** if composition roots become hard to follow despite module-level roots, or if many stateful services need values derived across each other.
