import { toTokenAddress } from '@suite-common/tokens';
import { type FormState } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { act, renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useFeeSelector } from './useFeeSelector';
import { createFeeLevel } from '../../__fixtures__/feeLevels';
import { ETH_ACCOUNT_KEY, getEthAccount, getWalletState } from '../../__fixtures__/walletState';

let mockAreFeesLoading = false;

jest.mock('./useFeesFetching', () => ({
    useFeesFetching: () => ({ areFeesLoading: mockAreFeesLoading }),
}));
jest.mock('@suite-native/atoms', () => ({
    ...jest.requireActual('@suite-native/atoms'),
    useBottomSheetModal: () => ({
        bottomSheetRef: { current: null },
        openModal: jest.fn(),
        closeModal: jest.fn(),
    }),
}));

afterEach(() => {
    mockAreFeesLoading = false;
});

it.each([false, true])(
    'keeps network loading from hiding a composed Solana fee (composed: %s)',
    async isComposed => {
        mockAreFeesLoading = true;
        const account = mockWalletAccount({ symbol: asNetworkSymbol('sol') });
        const wallet = getWalletState();
        const { result } = await renderHookWithStoreProvider(useFeeSelector, {
            initialProps: {
                accountKey: account.key,
                selectedFee: 'normal',
                updateThunk: () => () => undefined,
                formDraft: null,
            },
            preloadedState: {
                wallet: {
                    ...wallet,
                    accounts: [account],
                    send: {
                        ...wallet.send,
                        feeLevels: isComposed ? { normal: createFeeLevel({ fee: '5000' }) } : {},
                    },
                },
            },
        });
        expect(result.current.areFeesLoading).toBe(!isComposed);
        expect(result.current.fee).toBe(isComposed ? '5000' : null);
    },
);

it('rejects an empty TRC20 limit without taking the generic Custom fee path', async () => {
    const wallet = getWalletState();
    const updateThunk = jest.fn(() => () => undefined);
    const { result } = await renderHookWithStoreProvider(useFeeSelector, {
        initialProps: {
            accountKey: ETH_ACCOUNT_KEY,
            tokenContract: toTokenAddress('TRC20-token'),
            selectedFee: 'normal',
            updateThunk,
            formDraft: null,
        },
        preloadedState: {
            wallet: {
                ...wallet,
                accounts: [
                    { ...getEthAccount(), symbol: asNetworkSymbol('trx'), networkType: 'tron' },
                ],
            },
        },
    });

    await act(async () => {
        result.current.form.setValue('customFeeLimit', '');
        expect(await result.current.form.trigger('customFeeLimit')).toBe(false);
        await result.current.handleConfirm('custom', { customFeeLimit: '' });
    });
    expect(updateThunk).not.toHaveBeenCalled();
});

describe('TRC20 limit with a caller draft', () => {
    const tokenContract = toTokenAddress('TRC20-token');
    const formDraft: FormState = {
        outputs: [],
        selectedFee: 'custom',
        feePerUnit: '100',
        feeLimit: '20000000',
        options: [],
        isCoinControlEnabled: false,
        hasCoinControlBeenOpened: false,
        selectedUtxos: [],
    };

    const renderTrc20FeeSelector = () => {
        const wallet = getWalletState();
        const updateThunk = jest.fn(() => () => undefined);

        return renderHookWithStoreProvider(useFeeSelector, {
            initialProps: {
                accountKey: ETH_ACCOUNT_KEY,
                tokenContract,
                selectedFee: 'custom',
                updateThunk,
                formDraft,
                formDraftKey: 'trading-exchange',
            },
            services: { analytics: mockNativeAnalytics() },
            preloadedState: {
                wallet: {
                    ...wallet,
                    accounts: [
                        { ...getEthAccount(), symbol: asNetworkSymbol('trx'), networkType: 'tron' },
                    ],
                },
            },
        }).then(rendered => ({ ...rendered, updateThunk }));
    };

    it('stores an edited limit as the custom level', async () => {
        const { result, updateThunk } = await renderTrc20FeeSelector();

        await act(() => result.current.handleConfirm('custom', { customFeeLimit: '20000000' }));

        expect(updateThunk).toHaveBeenCalledWith({
            accountKey: ETH_ACCOUNT_KEY,
            tokenContract,
            formDraftKey: 'trading-exchange',
            feeLevelLabel: 'custom',
            feePerUnit: '100',
            feeLimit: '20000000',
        });
    });

    it('displays the confirmed custom limit from the draft', async () => {
        const { result } = await renderTrc20FeeSelector();

        expect(result.current.feeLimitSunOverride).toBe('20000000');
    });

    it('returns to the normal level when the limit equals the estimate', async () => {
        const { result, updateThunk } = await renderTrc20FeeSelector();

        await act(() => result.current.handleConfirm('custom', { customFeeLimit: '11000' }));

        expect(updateThunk).toHaveBeenCalledWith({
            accountKey: ETH_ACCOUNT_KEY,
            tokenContract,
            formDraftKey: 'trading-exchange',
            feeLevelLabel: 'normal',
        });
    });
});

it('displays the confirmed fee when an amount edit resets the draft while the picker still holds High', async () => {
    const wallet = getWalletState();
    const { result, rerender } = await renderHookWithStoreProvider(useFeeSelector, {
        initialProps: {
            accountKey: ETH_ACCOUNT_KEY,
            selectedFee: 'high' as 'high' | 'normal',
            updateThunk: () => () => undefined,
            formDraft: null,
        },
        preloadedState: {
            wallet: {
                ...wallet,
                send: {
                    ...wallet.send,
                    feeLevels: {
                        normal: createFeeLevel({ fee: '21000000000000' }),
                        high: { type: 'error', error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE' },
                    },
                },
            },
        },
    });
    expect(result.current.shouldShowFeeUnavailableAlert).toBe(true);
    await rerender({
        accountKey: ETH_ACCOUNT_KEY,
        selectedFee: 'normal',
        updateThunk: () => () => undefined,
        formDraft: null,
    });
    expect(result.current.form.getValues('feeLevel')).toBe('high');
    expect(result.current.shouldShowFeeUnavailableAlert).toBe(false);
    expect(result.current.fee).toBe('21000000000000');
    await act(() => result.current.handleOpen());
    expect(result.current.form.getValues('feeLevel')).toBe('normal');
});

it.each(['AMOUNT_NOT_ENOUGH_CURRENCY_FEE', 'TR_GENERIC_ERROR_TITLE'] as const)(
    'shows a known summary estimate only for balance errors (%s)',
    async error => {
        const wallet = getWalletState();
        const { result } = await renderHookWithStoreProvider(useFeeSelector, {
            initialProps: {
                accountKey: ETH_ACCOUNT_KEY,
                selectedFee: 'normal' as const,
                updateThunk: () => () => undefined,
                formDraft: null,
            },
            preloadedState: {
                wallet: {
                    ...wallet,
                    fees: {
                        eth: {
                            status: 'loaded',
                            data: {
                                blockHeight: 200,
                                blockTime: 12,
                                minFee: 1,
                                maxFee: 100,
                                minPriorityFee: 1,
                                levels: [{ label: 'normal', feePerUnit: '10000000000', blocks: 2 }],
                            },
                        },
                    },
                    send: {
                        ...wallet.send,
                        feeLevels: {
                            normal: { type: 'error', error },
                            low: createFeeLevel({ feeLimit: '200000' }),
                        },
                    },
                },
            },
        });
        expect(result.current.fee).toBe(
            error === 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE' ? '2000000000000000' : null,
        );
        expect(result.current.shouldShowFeeUnavailableAlert).toBe(true);
        expect(result.current.isSubmittable).toBe(false);
    },
);

it.each([
    {
        selectedFee: 'normal' as const,
        estimatedFeeLimit: '200000',
        expectedFee: '2000000000000000',
    },
    { selectedFee: 'normal' as const, estimatedFeeLimit: '', expectedFee: '450000000000000' },
    {
        selectedFee: 'custom' as const,
        estimatedFeeLimit: '200000',
        expectedFee: '1350000000000000',
    },
])(
    'estimates unaffordable $selectedFee fees with saved gas estimate "$estimatedFeeLimit"',
    async ({ selectedFee, estimatedFeeLimit, expectedFee }) => {
        const wallet = getWalletState();
        const formDraft: FormState = {
            outputs: [],
            selectedFee,
            feePerUnit: '15',
            feeLimit: '45000',
            estimatedFeeLimit,
            maxFeePerGas: '30',
            maxPriorityFeePerGas: '2',
            options: [],
            isCoinControlEnabled: false,
            hasCoinControlBeenOpened: false,
            selectedUtxos: [],
        };
        const { result } = await renderHookWithStoreProvider(useFeeSelector, {
            initialProps: {
                accountKey: ETH_ACCOUNT_KEY,
                selectedFee,
                updateThunk: () => () => undefined,
                formDraft,
            },
            preloadedState: {
                wallet: {
                    ...wallet,
                    fees: {
                        eth: {
                            status: 'loaded',
                            data: {
                                blockHeight: 200,
                                blockTime: 12,
                                minFee: 1,
                                maxFee: 100,
                                minPriorityFee: 1,
                                levels: [
                                    { label: 'normal', feePerUnit: '10000000000', blocks: 2 },
                                    { label: 'custom', feePerUnit: '0', blocks: -1 },
                                ],
                            },
                        },
                    },
                    send: {
                        ...wallet.send,
                        feeLevels: {
                            normal: { type: 'error', error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE' },
                            custom: { type: 'error', error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE' },
                        },
                    },
                },
            },
        });

        expect(result.current.fee).toBe(expectedFee);
        expect(result.current.shouldShowFeeUnavailableAlert).toBe(true);
        expect(result.current.isSubmittable).toBe(false);
        await act(() => result.current.form.setValue('customMaxFeePerGas', '99'));
        expect(result.current.fee).toBe(expectedFee);
    },
);
