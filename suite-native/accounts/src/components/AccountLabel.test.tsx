import { type StateFromReducersMapObject, combineReducers } from '@reduxjs/toolkit';

import { deviceInitialState } from '@suite-common/device';
import { messageSystemInitialState } from '@suite-common/message-system';
import { initialSuiteSyncDataState, initialSuiteSyncState } from '@suite-common/suite-sync';
import { initialWalletSettingsState } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { localeReducer } from '@suite-native/intl';
import {
    type PreloadedStatePartial,
    createLightStore,
    createStaticReducer,
    renderWithStoreProvider,
} from '@suite-native/test-utils-store';
import type { StaticSessionId } from '@trezor/connect';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { AccountLabel, type AccountLabelPropsWithAccount } from './AccountLabel';

const ethSymbol = asNetworkSymbol('eth');
const btcSymbol = asNetworkSymbol('btc');

const MOCK_ACCOUNT_DEVICE_SESSION_ID: StaticSessionId = '1@2:3';

describe('AccountLabel', () => {
    const ethAccount = mockWalletAccount({
        symbol: ethSymbol,
        accountLabel: 'ETH Account #1',
        deviceState: MOCK_ACCOUNT_DEVICE_SESSION_ID,

        accountType: 'normal',
        descriptor: asAccountDescriptor('eth1normal'),
        visible: true,
    });

    const ethLedgerAccount = mockWalletAccount({
        symbol: ethSymbol,
        accountLabel: 'ETH Ledger Account',
        deviceState: MOCK_ACCOUNT_DEVICE_SESSION_ID,

        accountType: 'ledger',
        descriptor: asAccountDescriptor('eth1ledger'),
        visible: true,
    });

    const accounts = [ethAccount, ethLedgerAccount];

    const reducer = {
        locale: localeReducer,
        device: createStaticReducer(deviceInitialState),
        messageSystem: createStaticReducer(messageSystemInitialState),
        suiteSync: createStaticReducer(initialSuiteSyncState),
        suiteSyncData: createStaticReducer(initialSuiteSyncDataState),
        wallet: combineReducers({
            settings: createStaticReducer(initialWalletSettingsState),
            accounts: createStaticReducer(accounts),
        }),
    } as const;

    const renderAccountLabel = (props: AccountLabelPropsWithAccount) =>
        renderWithStoreProvider(<AccountLabel {...props} />, {
            services: {
                store: createLightStore({
                    reducer,
                    preloadedState: {
                        wallet: {
                            settings: initialWalletSettingsState,
                            accounts,
                        },
                    } satisfies PreloadedStatePartial<StateFromReducersMapObject<typeof reducer>>,
                }),
            },
        });

    it('should render account label when account is provided', async () => {
        const { getByText } = await renderAccountLabel({ account: ethAccount });

        expect(getByText('ETH Account #1')).toBeOnTheScreen();
    });

    it('should render account label when descriptors are provided', async () => {
        const { getByText } = await renderAccountLabel({
            deviceStaticSessionId: ethAccount.deviceState,
            networkSymbol: ethAccount.symbol,
            accountDescriptor: ethAccount.descriptor,
        });

        expect(getByText('ETH Account #1')).toBeOnTheScreen();
    });

    it('should render nothing when accountLabel is not found', async () => {
        const { toJSON } = await renderAccountLabel({
            deviceStaticSessionId: ethAccount.deviceState,
            networkSymbol: btcSymbol,
            accountDescriptor: ethAccount.descriptor,
        });

        expect(toJSON()).toBeNull();
    });

    it('should propagate text props', async () => {
        const { getByText } = await renderAccountLabel({
            account: ethAccount,
            accessibilityLabel: 'ACCESSIBILITY_LABEL',
        });

        expect(getByText('ETH Account #1')).toHaveProp('accessibilityLabel', 'ACCESSIBILITY_LABEL');
    });

    it('should render account type badge when showAccountTypeBadge is set', async () => {
        const { getByText } = await renderAccountLabel({
            account: ethLedgerAccount,
            showAccountTypeBadge: true,
        });

        expect(getByText('ETH Ledger Account')).toBeOnTheScreen();
        expect(getByText('Ledger')).toBeOnTheScreen();
    });

    it('should render account type badge for the descriptor variant when showAccountTypeBadge is set', async () => {
        const { getByText } = await renderAccountLabel({
            deviceStaticSessionId: ethLedgerAccount.deviceState,
            networkSymbol: ethLedgerAccount.symbol,
            accountDescriptor: ethLedgerAccount.descriptor,
            showAccountTypeBadge: true,
        });

        expect(getByText('ETH Ledger Account')).toBeOnTheScreen();
        expect(getByText('Ledger')).toBeOnTheScreen();
    });

    it('should not render account type badge when showAccountTypeBadge is not set', async () => {
        const { getByText, queryByText } = await renderAccountLabel({ account: ethLedgerAccount });

        expect(getByText('ETH Ledger Account')).toBeOnTheScreen();
        expect(queryByText('Ledger')).not.toBeOnTheScreen();
    });
});
