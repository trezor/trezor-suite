import {
    type StakingAccountData,
    type StakingProductAdapter,
    type StakingProductDescriptor,
    stakingAmountSchema,
    stakingProviderIdSchema,
} from '@suite-common/earn-staking-common';
import {
    mockStakingPosition,
    mockStakingProductAdapter,
    mockStakingProductDescriptor,
    mockStakingProductInfo,
} from '@suite-common/earn-staking-common/mocks';
import { type QueryClient, commonQueryKeys } from '@suite-common/react-query';
import { testMocks } from '@suite-common/test-utils';
import { transactionsInitialState } from '@suite-common/wallet-core';
import type { Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { createMockDispatch } from '@trezor/redux-utils/mocks';
import { createDeferred } from '@trezor/utils';

import { getCachedStakingProductInfo } from './stakingProductInfoQuery';
import { stakingActions } from './stakingReducer';
import {
    type RefreshStakingProductInfoThunkDeps,
    type RefreshStakingProductInfoThunkState,
    type SyncStakingPositionsThunkDeps,
    type SyncStakingPositionsThunkState,
    refreshStakingProductInfoThunk,
    syncAllStakingPositionsThunk,
    syncStakingPositionsThunk,
} from './stakingThunks';
import {
    mockStakingProductRepository,
    mockStakingQueryClient,
    mockStakingServices,
    mockStakingState,
} from '../../mocks';

const eth = mockStakingProductDescriptor();
const sol = mockStakingProductDescriptor({ networkSymbol: asNetworkSymbol('sol'), type: 'native' });
const thod = mockStakingProductDescriptor({ networkSymbol: asNetworkSymbol('thod') });
const ethAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const solAccount = mockWalletAccount({ symbol: asNetworkSymbol('sol') });
const btcAccount = mockWalletAccount({ symbol: asNetworkSymbol('btc') });

const createAdapter = (
    descriptor = eth,
    overrides: Partial<StakingProductAdapter> = {},
): StakingProductAdapter =>
    mockStakingProductAdapter({
        descriptor,
        fetchProductInfo: mock<StakingProductAdapter['fetchProductInfo']>(() =>
            Promise.resolve(mockStakingProductInfo()),
        ),
        ...overrides,
    });

const createDeps = (
    adapters: readonly StakingProductAdapter[],
    queryClient: QueryClient = mockStakingQueryClient(),
) => ({
    services: {
        staking: mockStakingServices({
            stakingProductRepository: mockStakingProductRepository({
                get: mock(productId => {
                    const adapter = adapters.find(item => item.descriptor.id === productId);

                    if (!adapter) throw new Error(`Unexpected product ${productId}`);

                    return adapter;
                }),
                listBySymbol: mock(networkSymbol =>
                    adapters.filter(adapter => adapter.descriptor.networkSymbol === networkSymbol),
                ),
            }),
        }),
        queryClient,
    },
});

const waitFor = async (condition: () => boolean) => {
    for (let attempt = 0; attempt < 50 && !condition(); attempt++) {
        await new Promise(resolve => setTimeout(resolve, 0));
    }
};

const seedInfo = (queryClient: QueryClient, productId: string, updatedAt: number) =>
    queryClient.setQueryData(
        commonQueryKeys.stakingProductInfo(productId),
        mockStakingProductInfo(),
        { updatedAt },
    );

describe('refreshStakingProductInfoThunk', () => {
    const createState = (
        accounts: readonly Account[] = [ethAccount, solAccount, btcAccount],
        descriptors: readonly StakingProductDescriptor[] = [eth, sol],
    ): RefreshStakingProductInfoThunkState => ({
        earn: { staking: mockStakingState({ descriptors }) },
        wallet: { accounts: [...accounts], transactions: transactionsInitialState },
    });

    const run = async (
        state: RefreshStakingProductInfoThunkState,
        extra: RefreshStakingProductInfoThunkDeps,
        params?: { force: boolean },
    ) => {
        const getState = () => state;
        const { actions, dispatch } = createMockDispatch({ getState, extra });

        await refreshStakingProductInfoThunk(params)(dispatch, getState, extra);

        return actions;
    };

    const syncedAccountKeys = (actions: readonly unknown[]) =>
        actions
            .filter(stakingActions.positionsSynced.match)
            .map(action => action.payload.accountKey);

    beforeEach(() => {
        jest.spyOn(console, 'warn').mockImplementation(() => {});
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('fetches and caches the info of every product', async () => {
        const ethAdapter = createAdapter(eth);
        const solAdapter = createAdapter(sol);
        const extra = createDeps([ethAdapter, solAdapter]);

        await run(createState(), extra);

        expect(ethAdapter.fetchProductInfo).toHaveBeenCalledTimes(1);
        expect(solAdapter.fetchProductInfo).toHaveBeenCalledTimes(1);
        expect(getCachedStakingProductInfo(extra.services.queryClient, eth.id)).toEqual(
            mockStakingProductInfo(),
        );
        expect(getCachedStakingProductInfo(extra.services.queryClient, sol.id)).toEqual(
            mockStakingProductInfo(),
        );
    });

    it('fetches the info of a testnet product too', async () => {
        const testnetAdapter = createAdapter(thod);

        await run(
            createState(undefined, [eth, thod]),
            createDeps([createAdapter(eth), testnetAdapter]),
        );

        expect(testnetAdapter.fetchProductInfo).toHaveBeenCalledTimes(1);
    });

    it('re-syncs the positions of a network whose info arrived, once', async () => {
        const actions = await run(
            createState(),
            createDeps([createAdapter(eth), createAdapter(sol)]),
        );

        expect(syncedAccountKeys(actions)).toEqual([ethAccount.key, solAccount.key]);
    });

    it('re-syncs a network without waiting for the info of another', async () => {
        const solAdapter = createAdapter(sol, {
            fetchProductInfo: mock<StakingProductAdapter['fetchProductInfo']>(
                () => new Promise(() => {}),
            ),
        });
        const extra = createDeps([createAdapter(eth), solAdapter]);
        const state = createState();
        const getState = () => state;
        const { actions, dispatch } = createMockDispatch({ getState, extra });

        refreshStakingProductInfoThunk()(dispatch, getState, extra);

        await waitFor(() => syncedAccountKeys(actions).length > 0);

        expect(syncedAccountKeys(actions)).toEqual([ethAccount.key]);
        expect(solAdapter.fetchProductInfo).toHaveBeenCalledTimes(1);
    });

    it('passes the query abort signal to the product', async () => {
        const adapter = createAdapter(eth);

        await run(createState(), createDeps([adapter]));

        expect(adapter.fetchProductInfo).toHaveBeenCalledWith({
            abortSignal: expect.any(AbortSignal),
        });
    });

    it('skips info fetched less than five minutes ago unless forced', async () => {
        const adapter = createAdapter(eth);
        const queryClient = mockStakingQueryClient();
        seedInfo(queryClient, eth.id, Date.now() - 60_000);
        const extra = createDeps([adapter], queryClient);

        await run(createState(), extra);
        expect(adapter.fetchProductInfo).not.toHaveBeenCalled();

        await run(createState(), extra, { force: true });
        expect(adapter.fetchProductInfo).toHaveBeenCalledTimes(1);
    });

    it('fetches again once the info is older than five minutes', async () => {
        const adapter = createAdapter(eth);
        const queryClient = mockStakingQueryClient();
        seedInfo(queryClient, eth.id, Date.now() - 6 * 60_000);

        await run(createState(), createDeps([adapter], queryClient));

        expect(adapter.fetchProductInfo).toHaveBeenCalledTimes(1);
    });

    it('does not re-sync when a forced fetch returns the same info', async () => {
        const queryClient = mockStakingQueryClient();
        seedInfo(queryClient, eth.id, Date.now() - 60_000);

        const actions = await run(createState(), createDeps([createAdapter(eth)], queryClient), {
            force: true,
        });

        expect(syncedAccountKeys(actions)).toEqual([]);
    });

    it('joins a fetch that is already running', async () => {
        const adapter = createAdapter(eth);
        const extra = createDeps([adapter]);
        const state = createState();
        const getState = () => state;
        const { dispatch } = createMockDispatch({ getState, extra });

        await Promise.all([
            refreshStakingProductInfoThunk()(dispatch, getState, extra),
            refreshStakingProductInfoThunk()(dispatch, getState, extra),
        ]);

        expect(adapter.fetchProductInfo).toHaveBeenCalledTimes(1);
    });

    it('warns about a failure without throwing or reporting an error', async () => {
        const adapter = createAdapter(eth, {
            fetchProductInfo: mock<StakingProductAdapter['fetchProductInfo']>(() =>
                Promise.reject(new Error('offline')),
            ),
        });
        const extra = createDeps([adapter]);

        const actions = await run(createState(), extra);

        expect(syncedAccountKeys(actions)).toEqual([]);
        expect(getCachedStakingProductInfo(extra.services.queryClient, eth.id)).toBeNull();
        expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('offline'));
        expect(console.error).not.toHaveBeenCalled();
    });
});

describe('syncStakingPositionsThunk', () => {
    const createState = (
        accounts: readonly Account[] = [ethAccount, btcAccount],
    ): SyncStakingPositionsThunkState => ({
        earn: { staking: mockStakingState({ descriptors: [eth, sol] }) },
        wallet: { accounts: [...accounts], transactions: transactionsInitialState },
    });

    const run = async (
        state: SyncStakingPositionsThunkState | (() => SyncStakingPositionsThunkState),
        extra: SyncStakingPositionsThunkDeps,
        accountKey = ethAccount.key,
    ) => {
        const getState = typeof state === 'function' ? state : () => state;
        const { actions, dispatch } = createMockDispatch({ getState, extra });
        const result = await syncStakingPositionsThunk({ accountKey })(dispatch, getState, extra);

        return { actions, result };
    };

    it('stores the positions the adapters of the account network report', async () => {
        const position = mockStakingPosition();
        const adapter = createAdapter(eth, {
            getPosition: mock<StakingProductAdapter['getPosition']>(() => position),
        });
        const { actions } = await run(createState(), createDeps([adapter, createAdapter(sol)]));

        expect(adapter.getPosition).toHaveBeenCalledWith({
            account: ethAccount,
            productInfo: null,
            accountData: null,
            transactions: [],
        });
        expect(actions.filter(stakingActions.positionsSynced.match)).toEqual([
            stakingActions.positionsSynced({
                accountKey: ethAccount.key,
                positions: [position],
                transactions: {},
            }),
        ]);
    });

    it('passes the cached product info to the adapter', async () => {
        const info = mockStakingProductInfo({ rate: 4.2 });
        const adapter = createAdapter(eth);
        const queryClient = mockStakingQueryClient({ productInfo: { [eth.id]: info } });

        await run(createState(), createDeps([adapter], queryClient));

        expect(adapter.getPosition).toHaveBeenCalledWith({
            account: ethAccount,
            productInfo: info,
            accountData: null,
            transactions: [],
        });
    });

    it('passes the stored transactions of the account to the adapter', async () => {
        const transaction = testMocks.getWalletTransaction({
            descriptor: ethAccount.descriptor,
            symbol: ethAccount.symbol,
        });
        const adapter = createAdapter(eth);
        const state: SyncStakingPositionsThunkState = {
            ...createState(),
            wallet: {
                accounts: [ethAccount],
                transactions: {
                    ...transactionsInitialState,
                    transactions: { [ethAccount.key]: [transaction] },
                },
            },
        };

        await run(state, createDeps([adapter]));

        expect(adapter.getPosition).toHaveBeenCalledWith({
            account: ethAccount,
            productInfo: null,
            accountData: null,
            transactions: [transaction],
        });
    });

    it('keeps the staking history the adapters read, with or without a position', async () => {
        const history = [{ txid: '0xstake', operation: 'stake' as const }];
        const adapter = createAdapter(eth, {
            getTransactions: mock<StakingProductAdapter['getTransactions']>(() => ({
                transactions: history,
                pendingTransactions: [],
            })),
        });
        const { actions } = await run(createState(), createDeps([adapter, createAdapter(sol)]));

        expect(adapter.getTransactions).toHaveBeenCalledWith({ transactions: [] });
        expect(actions.filter(stakingActions.positionsSynced.match)).toEqual([
            stakingActions.positionsSynced({
                accountKey: ethAccount.key,
                positions: [],
                transactions: { [eth.id]: history },
            }),
        ]);
    });

    it('keeps one list per product, whether the products read the same history or not', async () => {
        const history = [{ txid: '0xstake', operation: 'stake' as const }];
        const otherHistory = [{ txid: '0xother', operation: 'stake' as const }];
        const ethNative = mockStakingProductDescriptor({ type: 'native' });
        const ethLiquid = mockStakingProductDescriptor({ type: 'liquid' });
        const reads = (list: typeof history) =>
            mock<StakingProductAdapter['getTransactions']>(() => ({
                transactions: [...list],
                pendingTransactions: [],
            }));
        const { actions } = await run(
            createState(),
            createDeps([
                createAdapter(eth, { getTransactions: reads(history) }),
                createAdapter(ethNative, { getTransactions: reads(history) }),
                createAdapter(ethLiquid, { getTransactions: reads(otherHistory) }),
            ]),
        );

        const synced = actions.find(stakingActions.positionsSynced.match);

        expect(synced?.payload.transactions).toEqual({
            [eth.id]: history,
            [ethNative.id]: history,
            [ethLiquid.id]: otherHistory,
        });
    });

    it('clears the positions when no adapter reports one', async () => {
        const { actions } = await run(createState(), createDeps([createAdapter(eth)]));

        expect(actions.filter(stakingActions.positionsSynced.match)).toEqual([
            stakingActions.positionsSynced({
                accountKey: ethAccount.key,
                positions: [],
                transactions: {},
            }),
        ]);
    });

    it('does nothing for an account that is gone', async () => {
        const adapter = createAdapter(eth);
        const { actions } = await run(createState([btcAccount]), createDeps([adapter]));

        expect(adapter.getPosition).not.toHaveBeenCalled();
        expect(actions.filter(stakingActions.positionsSynced.match)).toEqual([]);
    });

    it('drops the position of a product whose adapter throws and keeps the others', async () => {
        const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
        const lido = mockStakingProductDescriptor({
            providerId: stakingProviderIdSchema.parse('lido'),
        });
        const position = mockStakingPosition({ productId: lido.id });
        const failing = createAdapter(eth, {
            getPosition: mock<StakingProductAdapter['getPosition']>(() => {
                throw new TypeError('0xd523 is not a pool');
            }),
        });
        const working = createAdapter(lido, {
            getPosition: mock<StakingProductAdapter['getPosition']>(() => position),
        });
        const { actions, result } = await run(createState(), createDeps([failing, working]));

        expect(result.type).toBe(syncStakingPositionsThunk.fulfilled.type);
        expect(actions.filter(stakingActions.positionsSynced.match)).toEqual([
            stakingActions.positionsSynced({
                accountKey: ethAccount.key,
                positions: [position],
                transactions: {},
            }),
        ]);
        expect(warn).toHaveBeenCalledWith(`Staking position for ${eth.id} failed: TypeError`);
        expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('0xd523'));

        warn.mockRestore();
    });

    it('rejects a position that does not match the contract', async () => {
        const adapter = createAdapter(eth, {
            getPosition: mock<StakingProductAdapter['getPosition']>(() => ({
                ...mockStakingPosition(),
                status: 'frozen' as never,
            })),
        });
        const { actions, result } = await run(createState(), createDeps([adapter]));

        expect(result.type).toBe(syncStakingPositionsThunk.rejected.type);
        expect(actions.filter(stakingActions.positionsSynced.match)).toEqual([]);
    });

    describe('with a product that reads data for the account', () => {
        const accountData: StakingAccountData = {
            kind: 'withdrawal-queue',
            unstaking: stakingAmountSchema.parse('5'),
            withdrawable: stakingAmountSchema.parse('7'),
        };
        const position = mockStakingPosition();
        const toPosition = (data: StakingAccountData) => ({
            ...position,
            balances: { ...position.balances, unstaking: data.unstaking },
        });

        const createReadingAdapter = (
            read: NonNullable<StakingProductAdapter['fetchAccountData']> = () =>
                Promise.resolve(accountData),
        ) =>
            createAdapter(eth, {
                fetchAccountData: mock(read),
                getPosition: ({ accountData: data }) => (data ? toPosition(data) : null),
            });

        it('publishes the position once the account data arrives', async () => {
            const adapter = createReadingAdapter();

            const { actions } = await run(createState(), createDeps([adapter]));

            expect(
                actions
                    .filter(stakingActions.positionsSynced.match)
                    .map(({ payload }) => payload.positions),
            ).toEqual([[], [toPosition(accountData)]]);
        });

        it('publishes from the cache once when a successful read does not change the data', async () => {
            const adapter = createReadingAdapter();
            const deps = createDeps([adapter]);
            await run(createState(), deps);

            const { actions } = await run(createState(), deps);

            expect(
                actions
                    .filter(stakingActions.positionsSynced.match)
                    .map(({ payload }) => payload.positions),
            ).toEqual([[toPosition(accountData)]]);
        });

        it.each([
            ['read failed', () => Promise.reject(new Error('Sensitive backend details'))],
            [
                'invalid account data',
                () => Promise.resolve({ ...accountData, unstaking: '-1' as never }),
            ],
        ] as const)('keeps the last position when the %s', async (reason, failure) => {
            const read = mock<NonNullable<StakingProductAdapter['fetchAccountData']>>(() =>
                Promise.resolve(accountData),
            );
            const adapter = createReadingAdapter(read);
            const deps = createDeps([adapter]);
            await run(createState(), deps);
            jest.mocked(read).mockImplementation(failure);
            const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

            const { actions, result } = await run(createState(), deps);

            expect(result.type).toBe(syncStakingPositionsThunk.fulfilled.type);
            expect(
                actions
                    .filter(stakingActions.positionsSynced.match)
                    .map(({ payload }) => payload.positions),
            ).toEqual([[toPosition(accountData)]]);
            expect(warn.mock.calls).toEqual([[`Staking account data for ${eth.id}: ${reason}`]]);
            warn.mockRestore();
        });

        it('settles the sync when a reader hangs', async () => {
            jest.useFakeTimers();
            const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
            const adapter = createReadingAdapter(
                () => createDeferred<StakingAccountData>().promise,
            );

            try {
                const pending = run(createState(), createDeps([adapter]));
                await jest.advanceTimersByTimeAsync(15_000);
                const { result } = await pending;

                expect(result.type).toBe(syncStakingPositionsThunk.fulfilled.type);
                expect(warn).toHaveBeenCalledWith(
                    `Staking account data for ${eth.id}: read timed out`,
                );
            } finally {
                warn.mockRestore();
                jest.useRealTimers();
            }
        });

        it('lets a slow account read finish when the position revalidates', async () => {
            jest.useFakeTimers();
            const pendingRead = createDeferred<StakingAccountData>();
            const read = mock<NonNullable<StakingProductAdapter['fetchAccountData']>>(
                () => pendingRead.promise,
            );
            const adapter = createAdapter(eth, {
                fetchAccountData: read,
                getPosition: ({ accountData: data }) =>
                    data ? toPosition(data) : { ...position, revalidateAt: Date.now() - 1 },
            });

            try {
                const pending = run(createState(), createDeps([adapter]));
                await jest.advanceTimersByTimeAsync(2_000);
                pendingRead.resolve(accountData);
                const { actions } = await pending;
                await jest.advanceTimersByTimeAsync(0);

                expect(read).toHaveBeenCalledTimes(1);
                expect(
                    actions.filter(stakingActions.positionsSynced.match).at(-1)?.payload.positions,
                ).toEqual([toPosition(accountData)]);
            } finally {
                jest.useRealTimers();
            }
        });

        it('publishes the latest account data when an older read finishes last', async () => {
            const previousRead = createDeferred<StakingAccountData>();
            const latestRead = createDeferred<StakingAccountData>();
            const latestAccount = { ...ethAccount, balance: '10' };
            const latestData = { ...accountData, unstaking: stakingAmountSchema.parse('10') };
            const fetchAccountData = mock<NonNullable<StakingProductAdapter['fetchAccountData']>>(
                ({ account }) => (account === latestAccount ? latestRead : previousRead).promise,
            );
            const adapter = createReadingAdapter(fetchAccountData);
            let state = createState();
            const deps = createDeps([adapter]);

            const earlier = run(() => state, deps);
            await waitFor(() => jest.mocked(fetchAccountData).mock.calls.length > 0);
            state = createState([latestAccount, btcAccount]);
            const later = run(() => state, deps);
            latestRead.resolve(latestData);
            const latestResult = await later;
            const [firstRead] = jest.mocked(fetchAccountData).mock.calls;
            expect(firstRead?.[0].abortSignal?.aborted).toBe(true);
            previousRead.resolve(accountData);
            const results = [await earlier, latestResult];

            const balances = results.flatMap(({ actions }) =>
                actions
                    .filter(stakingActions.positionsSynced.match)
                    .flatMap(({ payload }) =>
                        payload.positions.map(item => item.balances.unstaking),
                    ),
            );
            expect(balances).toEqual([latestData.unstaking]);
        });

        it('publishes fresh data when the account label changes during the read', async () => {
            const pendingRead = createDeferred<StakingAccountData>();
            const fetchAccountData = mock<NonNullable<StakingProductAdapter['fetchAccountData']>>(
                () => pendingRead.promise,
            );
            const adapter = createReadingAdapter(fetchAccountData);
            let state = createState();

            const pending = run(() => state, createDeps([adapter]));
            await waitFor(() => jest.mocked(fetchAccountData).mock.calls.length > 0);
            state = createState([{ ...ethAccount, accountLabel: 'Updated label' }, btcAccount]);
            pendingRead.resolve(accountData);
            const { actions } = await pending;

            expect(
                actions.filter(stakingActions.positionsSynced.match).at(-1)?.payload.positions,
            ).toEqual([toPosition(accountData)]);
        });
    });
});

describe('syncAllStakingPositionsThunk', () => {
    const state: SyncStakingPositionsThunkState = {
        earn: { staking: mockStakingState({ descriptors: [eth, sol] }) },
        wallet: {
            accounts: [ethAccount, solAccount, btcAccount],
            transactions: transactionsInitialState,
        },
    };

    const run = async (params?: { networkSymbol: ReturnType<typeof asNetworkSymbol> }) => {
        const extra = createDeps([createAdapter(eth), createAdapter(sol)]);
        const getState = () => state;
        const { actions, dispatch } = createMockDispatch({ getState, extra });

        await syncAllStakingPositionsThunk(params)(dispatch, getState, extra);

        return actions
            .filter(stakingActions.positionsSynced.match)
            .map(action => action.payload.accountKey);
    };

    it('syncs every account of a network with a product', async () => {
        expect(await run()).toEqual([ethAccount.key, solAccount.key]);
    });

    it('limits the sync to one network', async () => {
        expect(await run({ networkSymbol: asNetworkSymbol('sol') })).toEqual([solAccount.key]);
    });
});
