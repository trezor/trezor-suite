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
        state: SyncStakingPositionsThunkState,
        extra: SyncStakingPositionsThunkDeps,
        accountKey = ethAccount.key,
    ) => {
        const getState = () => state;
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
        const accountDataKey = commonQueryKeys.stakingAccountData(ethAccount.key, eth.id);

        it('syncs at once without the data and again with what the product read', async () => {
            const adapter = createAdapter(eth, {
                fetchAccountData: mock<NonNullable<StakingProductAdapter['fetchAccountData']>>(() =>
                    Promise.resolve(accountData),
                ),
            });
            const { actions } = await run(createState(), createDeps([adapter]));

            expect(adapter.fetchAccountData).toHaveBeenCalledWith({ account: ethAccount });
            expect(adapter.getPosition).toHaveBeenNthCalledWith(1, {
                account: ethAccount,
                productInfo: null,
                transactions: [],
            });
            expect(adapter.getPosition).toHaveBeenNthCalledWith(2, {
                account: ethAccount,
                productInfo: null,
                transactions: [],
                accountData,
            });
            expect(actions.filter(stakingActions.positionsSynced.match)).toHaveLength(2);
        });

        it('syncs at once with the data read last', async () => {
            const adapter = createAdapter(eth, {
                fetchAccountData: mock<NonNullable<StakingProductAdapter['fetchAccountData']>>(() =>
                    Promise.resolve(accountData),
                ),
            });
            const queryClient = mockStakingQueryClient();
            queryClient.setQueryData(accountDataKey, accountData);

            await run(createState(), createDeps([adapter], queryClient));

            expect(adapter.getPosition).toHaveBeenNthCalledWith(1, {
                account: ethAccount,
                productInfo: null,
                transactions: [],
                accountData,
            });
        });

        it('keeps the data read last when the product fails to read', async () => {
            const adapter = createAdapter(eth, {
                fetchAccountData: mock<NonNullable<StakingProductAdapter['fetchAccountData']>>(() =>
                    Promise.reject(new Error('Backend is down')),
                ),
            });
            const queryClient = mockStakingQueryClient();
            queryClient.setQueryData(accountDataKey, accountData);

            const { actions, result } = await run(
                createState(),
                createDeps([adapter], queryClient),
            );

            expect(result.type).toBe(syncStakingPositionsThunk.fulfilled.type);
            expect(queryClient.getQueryData(accountDataKey)).toEqual(accountData);
            expect(actions.filter(stakingActions.positionsSynced.match)).toHaveLength(1);
        });

        it('rejects data that does not match the contract and keeps the data read last', async () => {
            const adapter = createAdapter(eth, {
                fetchAccountData: mock<NonNullable<StakingProductAdapter['fetchAccountData']>>(() =>
                    Promise.resolve({ ...accountData, unstaking: '-1' as never }),
                ),
            });
            const queryClient = mockStakingQueryClient();
            queryClient.setQueryData(accountDataKey, accountData);

            await run(createState(), createDeps([adapter], queryClient));

            expect(queryClient.getQueryData(accountDataKey)).toEqual(accountData);
        });

        it('leaves the positions to a later sync of the account', async () => {
            let resolveAccountData: (data: StakingAccountData) => void = () => {};
            const adapter = createAdapter(eth, {
                fetchAccountData: mock<NonNullable<StakingProductAdapter['fetchAccountData']>>(
                    () =>
                        new Promise<StakingAccountData>(resolve => {
                            resolveAccountData = resolve;
                        }),
                ),
            });
            const state = createState();
            const deps = createDeps([adapter]);

            const earlier = run(state, deps);
            const later = run(state, deps);
            resolveAccountData(accountData);

            const [{ actions: earlierActions }, { actions: laterActions }] = await Promise.all([
                earlier,
                later,
            ]);

            expect(earlierActions.filter(stakingActions.positionsSynced.match)).toHaveLength(1);
            expect(laterActions.filter(stakingActions.positionsSynced.match)).toHaveLength(2);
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
