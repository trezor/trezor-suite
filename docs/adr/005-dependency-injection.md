# Compose application logic from injected services instead of thunks

## Context

Most Suite logic lives in Redux thunks. Thunks give us five recurring problems:

1. 🔩 they import each other's implementations, so a test can replace a child thunk only with `jest.mock`,
2. 🪆 they make every caller responsible for the dependencies of everything below it,
3. 🌍 they have no owner, so anything stateful that cannot go into Redux ends up as a module-level variable,
4. 🎒 they force a feature to expose its private services to the whole app,
5. 🔗 and they make business logic depend on Redux, although Redux only needs its results to update the UI.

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

### 🎒 Problem 4: A private service must be exposed for a thunk to use it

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

- Refer a friend exposes its private backend client [`referralApiFetch`](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/suite-common/refer-a-friend/src/createReferAFriendCompositionRoot.ts#L25) through `extra.services.referAFriend` only so that its thunks, such as [`fetchReferralProgramThunk`](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/suite-common/refer-a-friend/src/referAFriendThunks.ts#L280), can call it.
- [`createStakingCompositionRoot`](https://github.com/trezor/trezor-suite/blob/1459be730e14b9688d142cb3f3c1b56b7eb2a450/suite-common/earn-staking/src/createStakingCompositionRoot.ts#L17) builds `stakingProductRepository` privately and returns it, together with the platform-specific `deviceAccess` it was given, only so that the package's own staking thunks can reach them through `extra.services.staking`.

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

### 🔗 Problem 5: Business logic depends on Redux

Business logic should be independent of Redux. Redux is observable state: a store of data with rules for changing it (reducers), ways to read it (selectors) and a way to be notified when it changes (subscriptions). Nothing more. Only the results and intermediate results of the logic are dispatched to the store as plain actions, so that the UI shows them. The logic reads the data it needs through getters.

#### 🔴 Thunks

The logic of a thunk is written (kinda) "in Redux":

- **It runs only through `dispatch`.** Its inputs come from `dispatch`, `getState` and `extra`, and its result comes back as the payload of an action. Callers need `.unwrap()` just to get results and errors back out.
- **Errors become actions.** `createAsyncThunk` catches what the logic throws and dispatches a `rejected` action instead. A caller that awaits `dispatch` without `.unwrap()` never sees the failure.
- **Every call is a series of actions.** Each thunk dispatches `pending` and `fulfilled` or `rejected` actions that mostly no reducer listens to.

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

In a service, `dispatch` only passes a plain action to the reducers to update the UI, and its result is treated as `void`. Logic never awaits it, reads a result from it or reaches its dependencies through it.

## Decision

> [!IMPORTANT]
> Application logic is composed from **services** with explicit dependencies, wired once in **composition roots**. New logic is not written as thunks.

### Services

- **Only direct collaborators.** A service is created by `createX(deps)` and declares only what it uses itself. A collaborator's own dependencies are wired in the composition root and never reach the caller. The compiler checks the wiring once, at the root. The [dependency injection skill](../../skills/dependency-injection/SKILL.md) defines the shape (`XDeps`, `X`, `XDep`, `createX`, `injectX`).
- **Redux holds data, not logic.** Services dispatch their results as plain actions and read data through getters. The result of `dispatch` is never used. Reducers, actions and selectors stay.
- **No module-level state.** SDK clients, provider instances, timers, registries and mutexes belong to a service created in a composition root, with explicit initialization and disposal. Two roots never share them.
- **SDKs are injected.** Trezor Connect is reached through `getTrezorConnect`, never through a direct import in application logic.
- **Callers.** React gets services with `useServices`, and services get each other as dependencies.

### Stateful and stateless services

- **Stateless service:** holds no state between calls. Everything it needs comes from its dependencies and arguments.
- **Stateful service:** owns state, such as an SDK client, a timer or a running process, with explicit initialization and disposal.

A composition root can register the same factory more than once, under different names, each instance with different dependencies or configuration. This replaces an implementation in one part of the application without touching the others. Each instance of a stateful service owns its own state. When instances are created on demand per id, a repository service owns them, like Suite Sync's storage repository.

### Migration

- **New code** adds no thunks, no `extra.thunks` entries and no module-level mutable state.
- **Thunks and services coexist.** A remaining thunk may call a service through `extra.services`. A service that still needs a legacy thunk receives it as an injected function created in the root.
- **Existing thunks** move to services feature by feature, in epics. A feature moves whole: its thunks become services, its module-level state gets an owner, and its tests are ported to mock only direct collaborators.

## Rejected alternatives

- **Keep thunks with strictly typed `dispatch`:** the compiler catches missing dependencies, but every parent still carries its subtree's dependencies, and stateful collaborators still have no owner.
- **Inject thunks into thunks (`extra.thunks`):** already deprecated. It hides the same subtree dependencies behind a static object filled outside the composition root.
- **Module-level singletons with setters:** they remain superglobals, with implicit initialization order and shared state between stores and tests.
- **Redux listener middleware or sagas:** they still coordinate logic through actions and a state snapshot.

## Consequences

- **Easier:**
    1. **Dependency on interfaces, not implementations.** A service depends on contracts, never on another service's implementation, the store or the platform. It is reusable: another feature, network module or application uses it with its own implementations, such as desktop and mobile. It is testable: a test passes typed mocks of the contracts instead of `jest.mock`.
    2. **Loose coupling and encapsulation.** A service knows only its direct collaborators, so a change inside a collaborator, including a new dependency, stays local to it and the composition root. A package exposes only its public services and keeps the rest private.
    3. **Composability.** Services are plain functions combined in composition roots. A root can wire the same factory several times with different dependencies or configuration, or replace one implementation in one part of the application. A process is one awaited call, so cross-cutting concerns such as analytics, timing or cancellation wrap it in one place.
    4. **Explicit ownership and lifecycle.** Stateful collaborators have an owner, explicit initialization and disposal, and each composition root has its own instances.

- **Harder:** composition roots grow and need module-level roots to stay readable, which [ADR-001](001-separate-app-and-lego-code.md#app-modules) already allows. Thunks and services coexist until migration finishes.
- **Ruled out:** new thunks, `extra.thunks`, module-level mutable state, direct SDK singleton imports in application logic.
- **Revisit** in future ADRs:
    1. **Observable services:** components reactively observe state that a service owns, instead of Redux. Probably a new ADR.
    2. **Business logic decoupled from Redux:** services get no `getState` or `dispatch` at all. A future ADR.
    3. **Composition roots:** how to organize them as they grow, so that we do not drown in them.
