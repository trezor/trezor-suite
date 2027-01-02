import { combineReducers } from '@reduxjs/toolkit';

import { type AnalyticsDep, type AnalyticsSharedEvents } from '@suite-common/analytics';
import { type TestCompositionStore, createTestCompositionRoot } from '@suite-common/test-utils';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAmountSubunit } from '@suite-common/wallet-utils';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import {
    type InitYieldAllowanceThunkState,
    initYieldAllowanceThunk,
    submitYieldApproveThunk,
} from './yieldApprovalThunks';
import { fetchAllowance } from '../../allowance/fetchAllowance';
import {
    getYieldSessionKey,
    initialStablecoinYieldSessionState,
    initialStablecoinYieldState,
    yieldActions,
    yieldReducer,
} from '../yieldReducer';
import { selectYieldSession } from '../yieldSelectors';
import { type YieldFlowResolvedData } from '../yieldTypes';

jest.mock('../../allowance/fetchAllowance', () => ({
    fetchAllowance: jest.fn(),
}));

const FLOW_KEY = 'account-key:yield-id:0xtoken';
const OWNER_ADDRESS = '0x1f9090aaE28b8a3dCeaDf281B0F12828e676c326';
const WETH_ADDRESS = '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2';
const VAULT_ADDRESS = '0xd63070114470f685b75B74D60EEc7c1113d33a3D';
const USDT_ADDRESS = '0xdAC17F958D2ee523a2206206994597C13D831ec7';

const account = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    descriptor: asAccountDescriptor(OWNER_ADDRESS),
    deviceState: 'mock@device:0',
});

// Wrapped-native (WETH) deposit: 18 decimals, spender resolved from receiptToken.
const flowData = {
    account,
    vault: {
        id: `eth-${VAULT_ADDRESS}`,
        chainId: 1,
        metadata: { underMaintenance: false, deprecated: false },
        status: { enter: true, exit: true },
    },
    token: {
        networkSymbol: 'eth',
        symbol: 'weth',
        decimals: 18,
        contractAddress: WETH_ADDRESS,
        balance: '100',
    },
    receiptToken: {
        networkSymbol: 'eth',
        symbol: 'wsteth',
        decimals: 18,
        contractAddress: VAULT_ADDRESS,
    },
} as unknown as YieldFlowResolvedData;

const usdtFlowData = {
    ...flowData,
    token: {
        networkSymbol: 'eth',
        symbol: 'usdt',
        decimals: 6,
        contractAddress: USDT_ADDRESS,
        balance: '100',
    },
} as unknown as YieldFlowResolvedData;

// 0.2 WETH in subunits (18 decimals) — the amount the user just wrapped.
const WRAPPED_AMOUNT = '0.2';
const toSubunits = (weth: string) => asAmountSubunit(new BigNumber(weth).shiftedBy(18));
const toUsdtSubunits = (usdt: string) => asAmountSubunit(new BigNumber(usdt).shiftedBy(6));

const analytics = mockAnalytics<AnalyticsSharedEvents>();

const initStore = (preloadedState?: InitYieldAllowanceThunkState) =>
    createTestCompositionRoot<WithServices<AnalyticsDep>, InitYieldAllowanceThunkState>({
        services: () => ({ analytics }),
        preloadedState,
        reducer: combineReducers({
            wallet: combineReducers({ stablecoinYield: yieldReducer }),
        }),
    }).services.store;

const getStep = (
    store: TestCompositionStore<InitYieldAllowanceThunkState, WithServices<AnalyticsDep>>,
) => selectYieldSession(store.getState(), 'deposit', FLOW_KEY).step;

const getApproval = (
    store: TestCompositionStore<InitYieldAllowanceThunkState, WithServices<AnalyticsDep>>,
) => selectYieldSession(store.getState(), 'deposit', FLOW_KEY).approval;

// Seed a wrapped-native deposit session sitting on the `approve` step, with the
// just-wrapped amount stored in `session.action.amount` (mirrors the wrap→approve
// transition produced by resolveWrappedNativeStep after the wrap tx confirms).
const seedWrappedDepositAtApprove = (
    store: TestCompositionStore<InitYieldAllowanceThunkState, WithServices<AnalyticsDep>>,
    amount: string,
) => {
    store.dispatch(
        yieldActions.initSession({
            flowType: 'deposit',
            flowKey: FLOW_KEY,
            isWrappedNativeVault: true,
        }),
    );
    store.dispatch(
        yieldActions.resolveWrappedNativeStep({
            flowType: 'deposit',
            flowKey: FLOW_KEY,
            step: 'wrap',
            amount,
        }),
    );
};

describe('initYieldAllowanceThunk', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it.each([false, true])(
        'reports automatically reusing an allowance once (wrapped native: %s)',
        async wrappedNative => {
            jest.mocked(fetchAllowance).mockResolvedValue(toSubunits('0.3'));
            const store = initStore();
            if (wrappedNative) {
                seedWrappedDepositAtApprove(store, WRAPPED_AMOUNT);
            } else {
                store.dispatch(
                    yieldActions.initSession({ flowType: 'deposit', flowKey: FLOW_KEY }),
                );
            }

            await store
                .dispatch(
                    initYieldAllowanceThunk({ flowType: 'deposit', flowKey: FLOW_KEY, flowData }),
                )
                .unwrap();

            expect(getStep(store)).toBe('action');
            expect(analytics.report).toHaveBeenCalledTimes(1);
            expect(analytics.report).toHaveBeenCalledWith({
                type: 'yield/deposit',
                payload: {
                    type: 'approve',
                    action: 'skip',
                    networkSymbol: 'eth',
                    vaultId: flowData.vault.id,
                },
            });
        },
    );

    it.each(['withdraw', 'claim'] as const)(
        'does not report a deposit approval skip for the %s flow',
        async flowType => {
            jest.mocked(fetchAllowance).mockResolvedValue(toSubunits('0.3'));
            const store = initStore({
                wallet: {
                    stablecoinYield: {
                        ...initialStablecoinYieldState,
                        [flowType]: {
                            [getYieldSessionKey(FLOW_KEY)]: initialStablecoinYieldSessionState,
                        },
                    },
                },
            });

            const request = { flowType, flowKey: FLOW_KEY, flowData };
            // @ts-expect-error Exercise the runtime guard without widening the deposit-only API.
            await store.dispatch(initYieldAllowanceThunk(request)).unwrap();

            const session = selectYieldSession(store.getState(), flowType, FLOW_KEY);
            expect(session.approval.allowanceStatus).toBe('loaded');
            expect(session.approval.allowanceAmount).toBe('0.3');
            expect(session.approval.isSkipped).toBe(true);
            expect(analytics.report).not.toHaveBeenCalled();
        },
    );

    it('reports one automatic skip when concurrent allowance reads finish', async () => {
        jest.mocked(fetchAllowance).mockResolvedValue(toSubunits('0.3'));
        const store = initStore();
        seedWrappedDepositAtApprove(store, WRAPPED_AMOUNT);

        await Promise.all([
            store
                .dispatch(
                    initYieldAllowanceThunk({ flowType: 'deposit', flowKey: FLOW_KEY, flowData }),
                )
                .unwrap(),
            store
                .dispatch(
                    initYieldAllowanceThunk({ flowType: 'deposit', flowKey: FLOW_KEY, flowData }),
                )
                .unwrap(),
        ]);

        expect(getStep(store)).toBe('action');
        expect(analytics.report).toHaveBeenCalledTimes(1);
    });

    it('keeps the approve step when a dust allowance is smaller than the wrapped amount (#30551)', async () => {
        // Leftover dust allowance, far below the 0.2 WETH just wrapped.
        (fetchAllowance as jest.Mock).mockResolvedValue(new BigNumber('1000'));

        const store = initStore();
        seedWrappedDepositAtApprove(store, WRAPPED_AMOUNT);
        expect(getStep(store)).toBe('approve');

        await store
            .dispatch(initYieldAllowanceThunk({ flowType: 'deposit', flowKey: FLOW_KEY, flowData }))
            .unwrap();

        expect(getStep(store)).toBe('approve');
        expect(analytics.report).not.toHaveBeenCalled();
    });

    it('skips the approve step when the allowance already covers the wrapped amount', async () => {
        // 0.3 WETH allowance ≥ 0.2 WETH wrapped.
        (fetchAllowance as jest.Mock).mockResolvedValue(toSubunits('0.3'));

        const store = initStore();
        seedWrappedDepositAtApprove(store, WRAPPED_AMOUNT);

        await store
            .dispatch(initYieldAllowanceThunk({ flowType: 'deposit', flowKey: FLOW_KEY, flowData }))
            .unwrap();

        expect(getStep(store)).toBe('action');
    });

    it('skips the approve step when the allowance exactly equals the wrapped amount', async () => {
        (fetchAllowance as jest.Mock).mockResolvedValue(toSubunits(WRAPPED_AMOUNT));

        const store = initStore();
        seedWrappedDepositAtApprove(store, WRAPPED_AMOUNT);

        await store
            .dispatch(initYieldAllowanceThunk({ flowType: 'deposit', flowKey: FLOW_KEY, flowData }))
            .unwrap();

        expect(getStep(store)).toBe('action');
    });

    it('skips on any non-zero allowance when no amount is entered yet (non-wrapped deposit)', async () => {
        // Non-wrapped deposit: the approve step precedes amount entry, so there is no
        // request amount to compare against — legacy skip-on-nonzero behavior is preserved.
        (fetchAllowance as jest.Mock).mockResolvedValue(new BigNumber('1000'));

        const store = initStore();
        store.dispatch(yieldActions.initSession({ flowType: 'deposit', flowKey: FLOW_KEY }));
        expect(getStep(store)).toBe('approve');

        await store
            .dispatch(initYieldAllowanceThunk({ flowType: 'deposit', flowKey: FLOW_KEY, flowData }))
            .unwrap();

        expect(getStep(store)).toBe('action');
    });

    it('keeps the approve step when there is no allowance at all', async () => {
        (fetchAllowance as jest.Mock).mockResolvedValue(new BigNumber('0'));

        const store = initStore();
        seedWrappedDepositAtApprove(store, WRAPPED_AMOUNT);

        await store
            .dispatch(initYieldAllowanceThunk({ flowType: 'deposit', flowKey: FLOW_KEY, flowData }))
            .unwrap();

        expect(getStep(store)).toBe('approve');
        expect(analytics.report).not.toHaveBeenCalled();
    });

    it('holds the step when skipping is opted out of, even on a covering allowance', async () => {
        (fetchAllowance as jest.Mock).mockResolvedValue(toSubunits('0.3'));

        const store = initStore();
        seedWrappedDepositAtApprove(store, WRAPPED_AMOUNT);

        await store
            .dispatch(
                initYieldAllowanceThunk({
                    flowType: 'deposit',
                    flowKey: FLOW_KEY,
                    flowData,
                    shouldSkipApprovalStep: false,
                }),
            )
            .unwrap();

        expect(getStep(store)).toBe('approve');
        expect(getApproval(store).allowanceAmount).toBe('0.3');
        expect(analytics.report).not.toHaveBeenCalled();
    });

    it('refreshes the allowance on the action step without moving the flow', async () => {
        (fetchAllowance as jest.Mock).mockResolvedValue(toSubunits('0.3'));

        const store = initStore();
        seedWrappedDepositAtApprove(store, WRAPPED_AMOUNT);
        store.dispatch(
            yieldActions.completeApproval({
                flowType: 'deposit',
                flowKey: FLOW_KEY,
                amount: WRAPPED_AMOUNT,
            }),
        );
        store.dispatch(
            yieldActions.invalidateAllowance({ flowType: 'deposit', flowKey: FLOW_KEY }),
        );
        expect(getStep(store)).toBe('action');

        await store
            .dispatch(
                initYieldAllowanceThunk({
                    flowType: 'deposit',
                    flowKey: FLOW_KEY,
                    flowData,
                    shouldSkipApprovalStep: false,
                }),
            )
            .unwrap();

        expect(getStep(store)).toBe('action');
        expect(getApproval(store).allowanceStatus).toBe('loaded');
        expect(getApproval(store).allowanceAmount).toBe('0.3');
        expect(analytics.report).not.toHaveBeenCalled();
    });

    it('records an error and rethrows when the allowance cannot be read', async () => {
        (fetchAllowance as jest.Mock).mockRejectedValue(new Error('rpc unavailable'));

        const store = initStore();
        seedWrappedDepositAtApprove(store, WRAPPED_AMOUNT);

        // `unwrap` rethrows redux's serialized error, which is a plain object rather than an
        // Error instance — hence matching on the shape instead of `toThrow`.
        await expect(
            store
                .dispatch(
                    initYieldAllowanceThunk({ flowType: 'deposit', flowKey: FLOW_KEY, flowData }),
                )
                .unwrap(),
        ).rejects.toMatchObject({ message: 'rpc unavailable' });

        expect(getApproval(store).allowanceStatus).toBe('error');
        expect(getApproval(store).allowanceAmount).toBeNull();
        expect(getStep(store)).toBe('approve');
        expect(analytics.report).not.toHaveBeenCalled();
    });
});

describe('submitYieldApproveThunk', () => {
    const AMOUNT = '0.2';

    const seedDepositAtApprove = (
        store: TestCompositionStore<InitYieldAllowanceThunkState, WithServices<AnalyticsDep>>,
    ) => {
        store.dispatch(yieldActions.initSession({ flowType: 'deposit', flowKey: FLOW_KEY }));
        expect(getStep(store)).toBe('approve');
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('does not request token approval while deposits are paused', async () => {
        const store = initStore();
        seedDepositAtApprove(store);
        await store
            .dispatch(
                submitYieldApproveThunk({
                    flowType: 'deposit',
                    flowKey: FLOW_KEY,
                    flowData: {
                        ...flowData,
                        vault: { ...flowData.vault, status: { enter: false, exit: true } },
                    },
                    amount: AMOUNT,
                }),
            )
            .unwrap();
        expect(fetchAllowance).not.toHaveBeenCalled();
        expect(getApproval(store).modalState).toBeNull();
    });

    it('completes the approve step when the allowance already covers the amount', async () => {
        jest.mocked(fetchAllowance).mockResolvedValue(toSubunits('0.3'));
        const store = initStore();
        seedDepositAtApprove(store);

        await store
            .dispatch(
                submitYieldApproveThunk({
                    flowType: 'deposit',
                    flowKey: FLOW_KEY,
                    flowData,
                    amount: AMOUNT,
                }),
            )
            .unwrap();

        expect(getStep(store)).toBe('action');
        expect(getApproval(store).modalState).toBeNull();
        expect(getApproval(store).isRevokeRequired).toBe(false);
        expect(getApproval(store).isSubmitting).toBe(false);
    });

    it('opens the approve modal when there is no allowance yet', async () => {
        jest.mocked(fetchAllowance).mockResolvedValue(toSubunits('0'));
        const store = initStore();
        seedDepositAtApprove(store);

        await store
            .dispatch(
                submitYieldApproveThunk({
                    flowType: 'deposit',
                    flowKey: FLOW_KEY,
                    flowData,
                    amount: AMOUNT,
                }),
            )
            .unwrap();

        expect(getStep(store)).toBe('approve');
        expect(getApproval(store).modalState).toEqual({
            amount: AMOUNT,
            contractAddress: WETH_ADDRESS,
            spender: VAULT_ADDRESS,
            txType: 'approve',
        });
        expect(getApproval(store).isRevokeRequired).toBe(false);
        expect(getApproval(store).isSubmitting).toBe(false);
    });

    it('opens the approve modal to raise a too-low allowance of a token that can grow it', async () => {
        jest.mocked(fetchAllowance).mockResolvedValue(toSubunits('0.1'));
        const store = initStore();
        seedDepositAtApprove(store);

        await store
            .dispatch(
                submitYieldApproveThunk({
                    flowType: 'deposit',
                    flowKey: FLOW_KEY,
                    flowData,
                    amount: AMOUNT,
                }),
            )
            .unwrap();

        expect(getStep(store)).toBe('approve');
        expect(getApproval(store).modalState?.txType).toBe('approve');
        expect(getApproval(store).isRevokeRequired).toBe(false);
    });

    it('requires a revoke first when a too-low allowance belongs to a token needing a reset', async () => {
        jest.mocked(fetchAllowance).mockResolvedValue(toUsdtSubunits('0.1'));
        const store = initStore();
        seedDepositAtApprove(store);

        await store
            .dispatch(
                submitYieldApproveThunk({
                    flowType: 'deposit',
                    flowKey: FLOW_KEY,
                    flowData: usdtFlowData,
                    amount: AMOUNT,
                }),
            )
            .unwrap();

        expect(getStep(store)).toBe('approve');
        expect(getApproval(store).isRevokeRequired).toBe(true);
        expect(getApproval(store).modalState).toBeNull();
        expect(getApproval(store).isSubmitting).toBe(false);
    });
});
