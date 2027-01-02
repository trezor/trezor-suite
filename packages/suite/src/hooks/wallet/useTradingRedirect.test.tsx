import { act } from '@testing-library/react';

import { type DeviceRootState, deviceReducerInitialState } from '@suite-common/device';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import { tradingActions } from '@suite-common/trading';
import { type AccountsRootState } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import type { StaticSessionId } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useTradingRedirect } from './useTradingRedirect';

jest.mock('@suite/router', () => ({
    ...jest.requireActual('@suite/router'),
    gotoThunk: () => ({ type: 'gotoThunk' }),
}));

type State = DeviceRootState & AccountsRootState;

const OTHER_WALLET: StaticSessionId = 'otherWallet@device_id:0';
const SELECTED_WALLET: StaticSessionId = 'selectedWallet@device_id:1';

const symbol = asNetworkSymbol('btc');
const OTHER_WALLET_ACCOUNT = mockWalletAccount({ symbol, deviceState: OTHER_WALLET });
const SELECTED_WALLET_ACCOUNT = mockWalletAccount({ symbol, deviceState: SELECTED_WALLET });

const redirectToBuyDetail = () => {
    const preloadedState: State = {
        device: {
            ...deviceReducerInitialState,
            selectedDevice: mockSuiteDevice({ state: { staticSessionId: SELECTED_WALLET } }),
        },
        wallet: { accounts: [OTHER_WALLET_ACCOUNT, SELECTED_WALLET_ACCOUNT] },
    };
    const { services } = createTestCompositionRoot<void, State>({ preloadedState });
    const { result } = renderHookWithStoreProvider(useTradingRedirect, { services });

    act(() => {
        result.current.redirectToBuyDetail({
            symbol,
            index: SELECTED_WALLET_ACCOUNT.index,
            accountType: SELECTED_WALLET_ACCOUNT.accountType,
            transactionId: 'payment-1',
        });
    });

    return services.store.getActions();
};

describe(useTradingRedirect.name, () => {
    it('prefills the account of the selected wallet when another wallet has the same account', () => {
        expect(redirectToBuyDetail()).toContainEqual(
            tradingActions.setTradingFromPrefilledAccount({
                key: SELECTED_WALLET_ACCOUNT.key,
                cryptoId: undefined,
            }),
        );
    });
});
