import { type Store } from '@reduxjs/toolkit';

import { type DeviceRootState } from '@suite-common/device';
import { type MessageSystemRootState } from '@suite-common/message-system';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { type TradingRootStateWithDeviceAndAccounts } from '@suite-common/trading';
import {
    type AccountsRootState,
    type FeesRootState,
    type FormDraftRootState,
    formDraftActions,
} from '@suite-common/wallet-core';
import { type SettingsSliceRootState } from '@suite-native/settings';
import { act, renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import {
    getBtcAccount,
    getInitializedTradingStateWithQuotes,
} from '@suite-native/trading-fixtures';
import { type TradingRootState, getFormDraftKeyByTradeType } from '@suite-native/trading-state';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';

import { useComposeTradingTransaction } from './useComposeTradingTransaction';
import { createTradingTestStore } from '../../test-utils/tradingTestUtils';

type State = TradingRootState &
    AccountsRootState &
    DeviceRootState &
    TradingRootStateWithDeviceAndAccounts &
    FeesRootState &
    FormDraftRootState &
    MessageSystemRootState &
    SettingsSliceRootState;

const mockComposeTradingTransactionThunk = jest.fn(
    (payload: unknown) => () =>
        Object.assign(Promise.resolve({ type: 'composeTradingTransactionThunkMock', payload }), {
            unwrap: () => Promise.resolve(true),
        }),
);

jest.mock('../../thunks', () => ({
    composeTradingTransactionThunk: (payload: unknown) =>
        mockComposeTradingTransactionThunk(payload),
}));

const btcAccount = getBtcAccount({ descriptor: asAccountDescriptor('btc1') });

// The device of the trading account: the SLIP-24 support is read from the device that signs.
const accountDevice = mockSuiteDevice(
    { state: { staticSessionId: btcAccount.deviceState } },
    { major_version: 2, minor_version: 12, patch_version: 5 },
);
const exchangeFormDraftKey = getFormDraftKeyByTradeType('exchange');

const btcFeeInfo = {
    blockHeight: 100,
    blockTime: 10,
    minFee: 1,
    maxFee: 100,
    minPriorityFee: 0,
    levels: [{ label: 'normal' as const, feePerUnit: '1', blocks: 1 }],
};

describe('useComposeTradingTransaction', () => {
    const getInitializedStore = (): Store<State> => {
        const tradingState = getInitializedTradingStateWithQuotes();
        tradingState.exchange.tradingAccountKey = btcAccount.key;
        tradingState.exchange.selectedQuote = tradingState.exchange.quotes[0];

        return createTradingTestStore({
            tradeType: 'exchange',
            overrides: {
                appSettings: { experimentalFeatures: ['slip24'] },
                device: { devices: [accountDevice], selectedDevice: accountDevice },
                wallet: {
                    accounts: [btcAccount],
                    fees: {
                        [btcAccount.symbol]: {
                            status: 'loaded' as const,
                            data: btcFeeInfo,
                        },
                    },
                    formDrafts: {
                        [exchangeFormDraftKey]: {
                            selectedFee: 'normal',
                            feePerUnit: '1',
                            feeLimit: '100',
                        },
                    },
                    trading: tradingState,
                },
            },
        });
    };

    const renderUseComposeTradingTransaction = (store: Store<State>) =>
        renderHookWithStoreProvider(() => useComposeTradingTransaction({ tradeType: 'exchange' }), {
            services: { store },
        });

    beforeEach(() => {
        mockComposeTradingTransactionThunk.mockClear();
    });

    it('should compose transaction with latest draft fee values from store', async () => {
        const store = getInitializedStore();

        const { result } = await renderUseComposeTradingTransaction(store);

        await act(() => {
            store.dispatch(
                formDraftActions.storeDraft({
                    key: exchangeFormDraftKey,
                    formDraft: {
                        selectedFee: 'custom',
                        feePerUnit: '42',
                        feeLimit: '21000',
                        maxPriorityFeePerGas: '2',
                        maxFeePerGas: '100',
                    },
                }),
            );
        });

        await act(async () => {
            await result.current.composeTradingTransaction();
        });

        expect(mockComposeTradingTransactionThunk).toHaveBeenCalledWith(
            expect.objectContaining({
                tradeType: 'exchange',
                account: expect.objectContaining({
                    key: btcAccount.key,
                }),
                feeInfo: expect.objectContaining({
                    blockHeight: btcFeeInfo.blockHeight,
                    blockTime: btcFeeInfo.blockTime,
                    minFee: btcFeeInfo.minFee,
                    maxFee: btcFeeInfo.maxFee,
                }),
                selectedFeeLevel: 'custom',
                feePerUnit: '42',
                feeLimit: '21000',
                maxPriorityFeePerGas: '2',
                maxFeePerGas: '100',
                isSlip24Active: true,
            }),
        );
    });
});
