import { type UnknownAction, combineReducers, configureStore } from '@reduxjs/toolkit';

import { toTokenAddress } from '@suite-common/tokens';
import { initialWalletSettingsState } from '@suite-common/wallet-core';
import { mockTronResources } from '@suite-common/wallet-core/mocks';
import type { Account, AccountKey } from '@suite-common/wallet-types';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { localeReducer } from '@suite-native/intl';
import {
    act,
    createLightStore,
    createStaticReducer,
    createStoreFromPreloadedState,
    renderHookWithStoreProvider,
} from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type UseFeesFormProps, useFeesForm } from './useFeesForm';
import { createFeeLevel } from '../../__fixtures__/feeLevels';
import {
    ETH_ACCOUNT_KEY as FIXTURE_ACCOUNT_KEY,
    getEthAccount,
    getWalletState,
} from '../../__fixtures__/walletState';
import { sendFormInitialState, transactionManagementActions } from '../../sendFormSlice';

const ethSymbol = asNetworkSymbol('eth');
const ETH_ACCOUNT_KEY = mockAccountKey({ symbol: ethSymbol, descriptor: 'eth1' });
const USDT_CONTRACT = toTokenAddress('TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t');

describe('useFeesForm', () => {
    describe('Tron fee limit sync', () => {
        const renderTronFeesForm = async (
            tronAccount: Partial<Account> = {},
            props: Partial<UseFeesFormProps> = {},
        ) => {
            const wallet = getWalletState();
            const initialSendState: typeof sendFormInitialState = {
                ...sendFormInitialState,
                feeLevels: {
                    normal: createFeeLevel({ estimatedFeeLimit: '13000000', feePerByte: '100' }),
                },
            };
            const store = createLightStore({
                reducer: {
                    discreetMode: createStaticReducer({ isActive: false }),
                    locale: localeReducer,
                    wallet: combineReducers({
                        settings: createStaticReducer(initialWalletSettingsState),
                        accounts: createStaticReducer([
                            {
                                ...getEthAccount(),
                                symbol: asNetworkSymbol('trx'),
                                networkType: 'tron',
                                ...tronAccount,
                            },
                        ]),
                        fees: createStaticReducer(wallet.fees),
                        send: (state = initialSendState, action: UnknownAction) =>
                            transactionManagementActions.storeFeeLevels.match(action)
                                ? { ...state, feeLevels: action.payload.feeLevels }
                                : state,
                    }),
                },
            });
            const rendered = await renderHookWithStoreProvider(useFeesForm, {
                initialProps: {
                    accountKey: FIXTURE_ACCOUNT_KEY,
                    defaultFeeLevel: 'normal',
                    ...props,
                },
                services: { store },
            });
            const recompose = () =>
                act(() => {
                    store.dispatch(
                        transactionManagementActions.storeFeeLevels({
                            feeLevels: {
                                normal: createFeeLevel({ estimatedFeeLimit: '14000000' }),
                            },
                        }),
                    );
                });

            return { ...rendered, recompose };
        };

        it('follows a new estimate', async () => {
            const { result, recompose } = await renderTronFeesForm();

            expect(result.current.getValues('customFeeLimit')).toBe('13000000');
            await recompose();

            expect(result.current.getValues('customFeeLimit')).toBe('14000000');
        });

        it.each([
            { customFeeLimit: '16000000', isValid: true },
            { customFeeLimit: '16000001', isValid: false },
        ])(
            'lets staked energy raise the TRC-20 limit above the TRX balance ($customFeeLimit SUN)',
            async ({ customFeeLimit, isValid }) => {
                const { result } = await renderTronFeesForm(
                    {
                        availableBalance: '1000000',
                        misc: { tronResources: mockTronResources({ availableEnergy: 150000 }) },
                    },
                    { tokenContract: USDT_CONTRACT },
                );

                await act(async () => {
                    result.current.setValue('customFeeLimit', customFeeLimit);
                    expect(await result.current.trigger('customFeeLimit')).toBe(isValid);
                });
            },
        );
    });

    it('allows Custom EIP-1559 inputs when every Standard level failed before a rate was saved', async () => {
        const wallet = getWalletState();
        const { result } = await renderHookWithStoreProvider(useFeesForm, {
            initialProps: { accountKey: FIXTURE_ACCOUNT_KEY, defaultFeeLevel: 'custom' },
            preloadedState: {
                wallet: {
                    ...wallet,
                    send: {
                        ...wallet.send,
                        feeLevels: {
                            normal: { type: 'error', error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE' },
                        },
                    },
                    fees: {
                        eth: {
                            status: 'loaded',
                            data: {
                                blockHeight: 100,
                                blockTime: 12,
                                minFee: 1,
                                maxFee: 100,
                                minPriorityFee: 1,
                                levels: [
                                    {
                                        label: 'normal',
                                        blocks: 2,
                                        feePerUnit: '10000000000',
                                        maxFeePerGas: '20000000000',
                                        maxPriorityFeePerGas: '2000000000',
                                    },
                                ],
                            },
                        },
                    },
                },
            },
        });

        expect(result.current.getValues('customFeePerUnit')).toBe('20');
        await act(async () => {
            result.current.setValue('customFeeLimit', '21000');
            result.current.setValue('customMaxFeePerGas', '10');
            result.current.setValue('customMaxPriorityFeePerGas', '2');
            expect(await result.current.trigger()).toBe(true);
        });
    });

    const mockProps: UseFeesFormProps = {
        accountKey: ETH_ACCOUNT_KEY,
        defaultFeeLevel: 'normal',
        defaultFeePerUnit: '20000000000', // 20 gwei
    };

    const renderUseFeesForm = (props: UseFeesFormProps = mockProps) =>
        renderHookWithStoreProvider(useFeesForm, {
            initialProps: props,
            preloadedState: {
                wallet: {
                    fees: {},
                    send: {
                        feeLevels: {
                            normal: {
                                type: 'final',
                                totalSpent: '1000433210428000',
                                fee: '433210428000',
                                feePerByte: '0.020629068',
                                feeLimit: '11000',
                                bytes: 0,
                                inputs: [],
                                estimatedFeeLimit: '11000',
                            },
                            high: {
                                type: 'final',
                                totalSpent: '1000433210428000',
                                fee: '733210428000',
                                feePerByte: '0.040629068',
                                feeLimit: '21000',
                                bytes: 0,
                                inputs: [],
                                estimatedFeeLimit: '21000',
                            },
                            custom: {
                                type: 'final',
                                totalSpent: '1000426691398000',
                                fee: '426691398000',
                                feePerByte: '0.020318638',
                                feeLimit: '31000',
                                bytes: 0,
                                inputs: [],
                                estimatedFeeLimit: '31000',
                            },
                        },
                    },
                    accounts: [
                        {
                            symbol: ethSymbol,
                            networkType: 'ethereum',
                            key: ETH_ACCOUNT_KEY,
                            path: "m/44'/60'/0'/0/0",
                            balance: '1000000000000000000',
                            availableBalance: '1000000000000000000',
                            formattedBalance: '1.0',
                            tokens: [],
                            empty: false,
                            history: { total: 0, unconfirmed: 0 },
                        },
                    ],
                },
            },
        });

    it('should initialize with default values', async () => {
        const { result } = await renderUseFeesForm();

        expect(result.current.getValues()).toEqual({
            feeLevel: 'normal',
            customFeePerUnit: '20000000000',
            customFeeLimit: '11000',
        });
    });

    it('should update fee level when changed', async () => {
        const { result } = await renderUseFeesForm();

        await act(() => {
            result.current.setValue('feeLevel', 'high');
        });

        expect(result.current.getValues('feeLevel')).toBe('high');
    });

    it('should update custom fee per unit when changed', async () => {
        const { result } = await renderUseFeesForm();

        await act(() => {
            result.current.setValue('customFeePerUnit', '30000000000');
        });

        expect(result.current.getValues('customFeePerUnit')).toBe('30000000000');
    });

    it('should update custom fee limit when changed', async () => {
        const { result } = await renderUseFeesForm();

        await act(() => {
            result.current.setValue('customFeeLimit', '21000');
        });

        expect(result.current.getValues('customFeeLimit')).toBe('21000');
    });

    it('should keep a cleared custom fee rate empty when its default is refreshed', async () => {
        const { result, rerender } = await renderUseFeesForm();

        await act(() => {
            result.current.setValue('customFeePerUnit', '');
        });
        await act(() => rerender({ ...mockProps, defaultFeePerUnit: '30000000000' }));

        expect(result.current.getValues('customFeePerUnit')).toBe('');
    });

    const TRX_ACCOUNT_KEY = mockAccountKey({ symbol: asNetworkSymbol('trx'), descriptor: 'trx1' });

    const renderWithRefreshableFeeLevels = async (accountKey: AccountKey) => {
        const normal = createFeeLevel({ feeLimit: '21000', estimatedFeeLimit: '21000' });
        const walletState = getWalletState();
        const wallet = {
            ...walletState,
            accounts: [
                ...walletState.accounts,
                { ...walletState.accounts[0], key: TRX_ACCOUNT_KEY, symbol: 'trx' },
            ],
            send: { feeLevels: { normal } },
        };
        const initialState = createStoreFromPreloadedState({ wallet }).getState();
        const store = configureStore({
            reducer: (
                state = initialState,
                action: { type: string; payload?: Partial<typeof normal> },
            ) =>
                action.type === 'refreshFeeLevels'
                    ? {
                          ...state,
                          wallet: {
                              ...state.wallet,
                              send: { feeLevels: { normal: { ...normal, ...action.payload } } },
                          },
                      }
                    : state,
            middleware: getDefaultMiddleware =>
                getDefaultMiddleware({ serializableCheck: false, immutableCheck: false }),
        });
        const { result } = await renderHookWithStoreProvider(useFeesForm, {
            initialProps: { accountKey, defaultFeeLevel: 'normal' },
            services: { store },
        });
        const refreshFeeLevels = (payload?: Partial<typeof normal>) =>
            act(() => {
                store.dispatch({ type: 'refreshFeeLevels', payload });
            });

        return { result, refreshFeeLevels };
    };

    it.each([
        ['Ethereum', FIXTURE_ACCOUNT_KEY],
        ['Tron', TRX_ACCOUNT_KEY],
    ])(
        'should keep a cleared %s fee limit empty when the reference fee is refreshed',
        async (_, accountKey) => {
            const { result, refreshFeeLevels } = await renderWithRefreshableFeeLevels(accountKey);
            expect(result.current.getValues('customFeeLimit')).toBe('21000');

            await act(() => {
                result.current.setValue('customFeeLimit', '');
            });
            await refreshFeeLevels();

            expect(result.current.getValues('customFeeLimit')).toBe('');
        },
    );

    it('should keep following the Tron fee limit estimate while the field has a value', async () => {
        const { result, refreshFeeLevels } = await renderWithRefreshableFeeLevels(TRX_ACCOUNT_KEY);

        await refreshFeeLevels({ estimatedFeeLimit: '42000' });

        expect(result.current.getValues('customFeeLimit')).toBe('42000');
    });

    it('should fill an untouched custom fee rate when its default arrives late', async () => {
        const { result, rerender } = await renderUseFeesForm({
            ...mockProps,
            defaultFeePerUnit: undefined,
        });
        expect(result.current.getValues('customFeePerUnit')).toBeUndefined();

        await act(() => rerender(mockProps));

        expect(result.current.getValues('customFeePerUnit')).toBe('20000000000');
    });

    it('should handle empty fee levels without crashing', async () => {
        const { result } = await renderHookWithStoreProvider(() => useFeesForm(mockProps), {
            preloadedState: {
                wallet: {
                    fees: {},
                    send: {
                        feeLevels: {},
                    },
                    accounts: [
                        {
                            symbol: ethSymbol,
                            networkType: 'ethereum',
                            key: ETH_ACCOUNT_KEY,
                            path: "m/44'/60'/0'/0/0",
                            balance: '1000000000000000000',
                            availableBalance: '1000000000000000000',
                            formattedBalance: '1.0',
                            tokens: [],
                            empty: false,
                            history: { total: 0, unconfirmed: 0 },
                        },
                    ],
                },
            },
        });

        expect(result.current.getValues('feeLevel')).toBe('normal');
        expect(result.current.getValues('customFeeLimit')).toBeUndefined();
    });

    it('should initialize with custom default values', async () => {
        const customProps: UseFeesFormProps = {
            accountKey: ETH_ACCOUNT_KEY,
            defaultFeeLevel: 'high',
            defaultFeePerUnit: '15000000000',
        };

        const { result } = await renderUseFeesForm(customProps);

        expect(result.current.getValues()).toEqual({
            feeLevel: 'high',
            customFeePerUnit: '15000000000',
            customFeeLimit: '11000',
        });
    });

    it('allows custom gas validation from an available level when normal is unavailable', async () => {
        const wallet = getWalletState();
        const { result } = await renderHookWithStoreProvider(
            () =>
                useFeesForm({
                    accountKey: FIXTURE_ACCOUNT_KEY,
                    defaultFeeLevel: 'low',
                    defaultFeePerUnit: '8',
                }),
            {
                preloadedState: {
                    wallet: {
                        ...wallet,
                        send: {
                            ...wallet.send,
                            feeLevels: {
                                normal: { type: 'error', error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE' },
                                low: createFeeLevel({
                                    feeLimit: '30000',
                                    estimatedFeeLimit: '21000',
                                    maxFeePerGas: '8',
                                    maxPriorityFeePerGas: '1',
                                }),
                            },
                        },
                    },
                },
            },
        );
        expect(result.current.getValues('customFeeLimit')).toBe('30000');
        await act(async () => {
            expect(await result.current.trigger('customFeeLimit')).toBe(true);
        });
        await act(async () => {
            result.current.setValue('customFeeLimit', '20000');
            expect(await result.current.trigger('customFeeLimit')).toBe(false);
        });
    });

    it('validates Ethereum prepared fees that provide a gas limit without a separate estimate', async () => {
        const wallet = getWalletState();
        const { result } = await renderHookWithStoreProvider(
            () =>
                useFeesForm({
                    accountKey: FIXTURE_ACCOUNT_KEY,
                    defaultFeeLevel: 'normal',
                    defaultFeePerUnit: '8',
                }),
            {
                preloadedState: {
                    wallet: {
                        ...wallet,
                        send: {
                            ...wallet.send,
                            feeLevels: {
                                normal: createFeeLevel({
                                    feeLimit: '30000',
                                    estimatedFeeLimit: undefined,
                                }),
                            },
                        },
                    },
                },
            },
        );
        await act(async () => {
            expect(await result.current.trigger('customFeeLimit')).toBe(true);
        });
        await act(async () => {
            result.current.setValue('customFeeLimit', '29999');
            expect(await result.current.trigger('customFeeLimit')).toBe(false);
        });
    });

    it('allows a fresh preview without using a previous Custom gas limit as the minimum', async () => {
        const wallet = getWalletState();
        const { result } = await renderHookWithStoreProvider(
            () =>
                useFeesForm({
                    accountKey: FIXTURE_ACCOUNT_KEY,
                    defaultFeeLevel: 'custom',
                    defaultFeePerUnit: '8',
                }),
            {
                preloadedState: {
                    wallet: {
                        ...wallet,
                        send: {
                            ...wallet.send,
                            feeLevels: {
                                normal: { type: 'error', error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE' },
                                custom: createFeeLevel({
                                    feeLimit: '90000',
                                    estimatedFeeLimit: undefined,
                                }),
                            },
                        },
                    },
                },
            },
        );
        await act(async () => {
            result.current.setValue('customFeeLimit', '45000');
            expect(await result.current.trigger('customFeeLimit')).toBe(true);
        });
    });
    it('uses a composed Custom estimate without trusting its user-entered gas limit', async () => {
        const wallet = getWalletState();
        const { result } = await renderHookWithStoreProvider(
            () =>
                useFeesForm({
                    accountKey: FIXTURE_ACCOUNT_KEY,
                    defaultFeeLevel: 'custom',
                    defaultFeePerUnit: '8',
                }),
            {
                preloadedState: {
                    wallet: {
                        ...wallet,
                        send: {
                            ...wallet.send,
                            feeLevels: {
                                normal: { type: 'error', error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE' },
                                custom: createFeeLevel({
                                    feeLimit: '90000',
                                    estimatedFeeLimit: '45000',
                                }),
                            },
                        },
                    },
                },
            },
        );
        await act(async () => {
            result.current.setValue('customFeeLimit', '45000');
            expect(await result.current.trigger('customFeeLimit')).toBe(true);
        });
        await act(async () => {
            result.current.setValue('customFeeLimit', '44999');
            expect(await result.current.trigger('customFeeLimit')).toBe(false);
        });
    });
});
