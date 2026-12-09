# Headless composition of network modules

> [!NOTE]
> Builds on [ADR-003](./003-network-modularization.md) and changes none of its decisions. ADR-003
> allows a headless contract for answers with the same shape for every network, and leaves "which
> operations it contains … to be explored and defined". This ADR defines it.

## Context

Under ADR-003 a feature whose UI differs per network is the module's component, and its logic stays
headless in `-suite-common`. Several callers need answers from that logic without rendering a
screen, and have no contract for them today:

- **Suite-owned flows.** Trading, Earn, staking and RBF compose, sign and broadcast transactions,
  and need fees. They render no network screen and have no contract for it, so each keeps its own
  switch over the network or its own copy of the device request.
- **Sign & verify.** On `develop` each family signs through its own headless function, such as
  [`createBitcoinSign`][bitcoin-sign], which takes Bitcoin's signature formats, and the family's Sign
  and Verify components call it. Shared code has no function to call: the WalletConnect adapters
  build their own device requests ([Bitcoin][wc-bitcoin], Ethereum, Solana), and Trading calls
  Connect directly to [sign typed data][trading-sign].
- **Answers that depend on configuration.** Block subscription or polling, the source of fees,
  Blockaid or ERC-7730 coverage: these depend on the backend, remote metadata or a probe at run
  time. On `develop` they are `networkType` checks ([`shouldSubscribeBlocks`][subscribe-blocks]) or
  values per symbol, and fees refresh on one 60-second timer for every network.
- **A list of what a network supports,** per context, for support levels and chains added over
  their own RPC.
- **Modules without Suite bindings,** written by someone who does not write React.

## Decision

The key words MUST, MUST NOT, SHOULD and MAY are to be read as in
[RFC 2119](https://www.rfc-editor.org/rfc/rfc2119). **Shared code** is code outside a family's
packages: Suite features, pages, thunks, services and WalletConnect. The **headless API** is a
family's functions and properties that shared code uses, in
`@trezor/network-module-suite-common-types`.

1. A function or property that shared code uses MUST be part of the headless API. Shared code MUST
   use it and MUST NOT rebuild it. A function only the family's components call MAY stay internal
   until shared code needs it.
2. A headless function MUST have the same shape for every network: the shape shared code sees.
   It takes what every caller can supply and fills in the rest with the family's default values,
   such as Bitcoin's default signature format; family-specific parameters stay in the family's own
   API and components.
3. The headless API MUST NOT describe UI. It returns results: a fee estimate, a transaction, an
   error. A value a family hands out and gets back, such as a chosen fee, MUST be opaque to shared
   code.
4. Parameters and results MUST be serializable. Call controls, such as an `AbortSignal`, go in a
   separate options argument. Expected failures SHOULD be returned, not thrown.
5. The headless API MUST be resolved for a context, as ADR-003 resolves features. The module reads
   its backend settings and remote metadata from injected services, not from app state or from each
   caller.
6. An absent function or property is unsupported. Remote configuration MAY disable what the release
   ships; executable code MUST ship in the release.
7. The module MUST state how its data can be followed, such as fees or a broadcast transaction
   until it confirms: subscription or polling, and the shortest useful interval, as plain values or
   an async function that resolves them. The app owns the subscription and binds it, with the
   module's headless functions, to its state, as with TanStack Query's `queryOptions`. Shared code
   MAY pause or slow fetching for app reasons.
8. The headless API MUST NOT read app state or import React. App-owned services, such as Trezor
   Connect, analytics and notifications, MUST be injected.
9. A module MAY ship only its headless package, with no React or `@suite*` imports. Shared code
   that needs only the headless API, such as WalletConnect or Trading, can use it; a feature that
   needs a component is absent until the family ships one.
10. For anything shared code can also do, a family's headless function and its components MUST
    call the same family function. The headless function fills in the family's default values
    (rule 2), and a component MAY pass the family's own parameters, such as a signature format the
    user picked. A screen and a service then reach the device through one path.
11. Shared code MUST NOT choose behavior by comparing a network's identity (`networkType`, symbol,
    chain id) to a literal. It MAY use identity as an opaque key, for caches, settings, analytics,
    URLs and assets.
12. Each built-in network's supported functions in its default configuration MUST be covered by a
    snapshot test.

## Examples

The names are illustrative. Shared logic is written as services with injected dependencies, as
[ADR-005](https://github.com/trezor/trezor-suite/pull/35784) proposes. A family's network module
exposes its headless API like this:

```ts
type SignContext = {
    networkSymbol: NetworkSymbol;
    accountType: AccountType;
    device: DeviceIdentity;
};

type SuiteCommonNetworkModule = {
    signVerify?: {
        signMessage(
            context: SignContext,
            params: SignMessageParams,
        ): Promise<Result<{ signature: string }, SignVerifyError>>;
        verifyMessage?(
            context: SignContext,
            params: VerifyMessageParams,
        ): Promise<Result<void, SignVerifyError>>; // absent: cannot verify
    };
    fees?: {
        getRefreshPolicy(symbol: NetworkSymbol): {
            follow: 'subscription' | 'poll';
            minIntervalMs: number;
        };
        estimateFeeLevels(
            symbol: NetworkSymbol,
            options?: { signal?: AbortSignal }, // call controls, not serializable (rule 4)
        ): Promise<Result<FeeLevels, FeeError>>;
    };
};
```

**Sign & verify.** The shared `signMessage` takes no signature format (rules 2 and 3). The family
implements it over the function its own components already call, as on `develop`, with the
family's default format, so a screen, WalletConnect and Trading sign through one path (rule 10).

```ts
// Bitcoin's module: the shared function over Bitcoin's own one
const bitcoinSign = createBitcoinSign(deps);
const signVerify = {
    signMessage: (context, params) =>
        bitcoinSign(context, { ...params, format: BITCOIN_DEFAULT_SIGNATURE_FORMAT }),
};

// Bitcoin's own Sign component: Bitcoin's types
await deps.bitcoinSign(context, { path, message, hex, format: 'electrum' }); // ✓
await deps.bitcoinSign(context, { path, message, hex, format: 'cose' }); // ✗ not Bitcoin's

// shared code: any network
const signed = await networkModule.signVerify?.signMessage(context, { path, message, hex });
const canVerify = networkModule.signVerify?.verifyMessage !== undefined;
```

**Fees with Redux.** A service asks the network for its levels and dispatches them as a plain
action, so Redux holds the data and not the logic. The refetch hook that Send, Trading and Earn
share refreshes as the network says.

```ts
type FeeLevelsServiceDeps = GetNetworkFeesDep & DispatchDep;

export const createFeeLevelsService = ({ getNetworkFees, dispatch }: FeeLevelsServiceDeps) => ({
    update: async (symbol: NetworkSymbol) => {
        const result = await getNetworkFees(symbol)?.estimateFeeLevels(symbol);
        if (result?.success) dispatch(feeLevelsUpdated({ symbol, feeLevels: result.payload }));

        return result;
    },
    getRefreshInterval: (symbol: NetworkSymbol) =>
        getNetworkFees(symbol)?.getRefreshPolicy(symbol).minIntervalMs,
});

export const useRefetchFees = (symbol: NetworkSymbol) => {
    const { feeLevelsService } = useServices(injectFeeLevelsService);

    useEffect(() => {
        const intervalMs = feeLevelsService.getRefreshInterval(symbol);
        if (intervalMs === undefined) return;

        const id = setInterval(() => feeLevelsService.update(symbol), intervalMs);

        return () => clearInterval(id);
    }, [feeLevelsService, symbol]);
};
```

**Fees with TanStack Query.** The same two functions as one query per network. Components subscribe
with `useQuery`; a service reads the same cache entry.

```ts
export const getFeeLevelsQueryOptions = (
    { getNetworkFees }: GetNetworkFeesDep,
    symbol: NetworkSymbol,
) => {
    const fees = getNetworkFees(symbol);

    return queryOptions({
        queryKey: ['fee-levels', symbol], // identity as an opaque key (rule 11)
        queryFn: fees
            ? async ({ signal }) => {
                  const result = await fees.estimateFeeLevels(symbol, { signal });
                  if (!result.success) throw new Error(result.error.message);

                  return result.payload;
              }
            : skipToken, // the network has no fee estimate
        refetchInterval: fees?.getRefreshPolicy(symbol).minIntervalMs,
    });
};

const { data: feeLevels } = useQuery(getFeeLevelsQueryOptions(networks, symbol)); // Send, Trading, Earn
const feeLevels = await queryClient.ensureQueryData(getFeeLevelsQueryOptions(networks, symbol)); // a service
```

**Signing in a service.** Logic that WalletConnect and Trading also run is a service: it gets the
app's services as dependencies, keeps the side effects and returns a result, with no Redux or React.
WalletConnect awaits it; a component runs it with `useMutation` to get pending and error state. A
device action is never retried.

```tsx
type SignMessageDeps = GetNetworkModuleDep & ToastsDep & AnalyticsDep;

export const createSignMessage =
    ({ getNetworkModule, toasts, analytics }: SignMessageDeps) =>
    async (context: SignContext, params: SignMessageParams) => {
        const signVerify = getNetworkModule(context.networkSymbol).signVerify;
        if (!signVerify) return err(unsupportedError);

        const result = await signVerify.signMessage(context, params);
        analytics.report({ type: 'sign-message', success: result.success }); // no account data
        if (!result.success) toasts.show({ type: 'sign-message-error', reason: result.error.type });

        return result;
    };

const { signMessage } = useServices(injectSignMessage);
const signMutation = useMutation({
    mutationFn: async ({ context, params }: SignMessageArgs) => {
        const result = await signMessage(context, params);
        if (!result.success) throw result.error;

        return result.payload;
    },
    retry: false, // a retry would prompt on the device again
    onSuccess: ({ signature }) => setValue('signature', signature),
});
```

**Signing in a component.** A screen that alone needs the side effects binds the headless function
in `useMutation` directly and keeps toasts and analytics in its callbacks. Data stays in queries
over the same functions, and an action that changes it invalidates them.

```tsx
const { networks, toasts, analytics } = useServices(injectSignVerifyServices);
const queryClient = useQueryClient();
const signVerify = networks.getNetworkModule(context.networkSymbol).signVerify;

const signMutation = useMutation({
    mutationFn: async (params: SignMessageParams) => {
        if (!signVerify) throw unsupportedError; // the network cannot sign

        const result = await signVerify.signMessage(context, params);
        if (!result.success) throw result.error;

        return result.payload;
    },
    retry: false, // a retry would prompt on the device again
    onSuccess: ({ signature }) => {
        setValue('signature', signature);
        toasts.show({ type: 'sign-message-success' });
    },
    onError: (error: SignVerifyError) =>
        toasts.show({ type: 'sign-message-error', reason: error.type }),
    onSettled: (_, error) => analytics.report({ type: 'sign-message', success: !error }), // no account data
});

// a send form: the fee query from above, refetched after a broadcast
const { data: feeLevels } = useQuery(getFeeLevelsQueryOptions(networks, symbol));
const onBroadcast = () => queryClient.invalidateQueries({ queryKey: ['fee-levels', symbol] });
```

This ADR does not decide which functions exist beyond those shared code uses, how Suite caches
remote data, or whether external developers may write Suite UI.

## Rejected alternatives

- **Leaving the headless API undefined:** each family's logic stays shaped per family, so Trading,
  Earn, thunks and WalletConnect keep a switch over families.
- **An engine API:** networks describe their screens as data and one shared UI interprets them. The
  engine grows with every network's differences; ADR-003 rejects it for the same reason.
- **Networks that return no UI at all:** every feature would go through one shared screen per
  feature, bent with conditions where a network's flow differs. Network-specific UI stays the
  family's component.

## Consequences

- **Easier:** Trading, Earn, RBF, services, WalletConnect and tests call one function per action. A
  network's supported functions can be listed and tested per context. Remote metadata or a probe
  changes availability without a release. An external module can start headless-only.
- **Harder:** a function shared code uses needs one shape for every network first. Network-specific
  UI still needs a component per family and platform.
- **Migration is per feature:** a family can ship its components first and move a function into the
  headless API when shared code needs it.
- **Revisit when** a headless function keeps needing family-specific parameters: that part is UI and
  belongs in a component.

[bitcoin-sign]: https://github.com/trezor/trezor-suite/blob/721eb752f1a2b9c1456f9219c65bf8ae6a1eda9e/networks/bitcoin/network-bitcoin-suite-common/src/signVerify/createBitcoinSign.ts#L47
[wc-bitcoin]: https://github.com/trezor/trezor-suite/blob/721eb752f1a2b9c1456f9219c65bf8ae6a1eda9e/suite-common/walletconnect/src/adapters/bitcoin.ts#L102
[trading-sign]: https://github.com/trezor/trezor-suite/blob/721eb752f1a2b9c1456f9219c65bf8ae6a1eda9e/suite-common/trading/src/thunks/exchange/signDataAndConfirmThunk.ts#L103
[subscribe-blocks]: https://github.com/trezor/trezor-suite/blob/bd3630cfba27da8033d77ebb6a808f3784b41d74/suite-common/wallet-utils/src/backendUtils.ts#L79
