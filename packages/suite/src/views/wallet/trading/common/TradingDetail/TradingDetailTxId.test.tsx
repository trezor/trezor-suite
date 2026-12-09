import '@suite-common/test-utils/globalOverrides';

import userEvent from '@testing-library/user-event';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { openModal } from '@suite/modal';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { transactionsInitialState } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import {
    type WalletAccountTransaction,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TradingDetailTxId } from './TradingDetailTxId';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../mocks/mockInitialAppState';

const sendAccount = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    descriptor: asAccountDescriptor('btcDescriptor'),
});
const receiveAccount = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    descriptor: asAccountDescriptor('ethDescriptor'),
});

const payoutTxid = 'payoutTxid';

const getInitialState = (): MockSuiteState => ({
    ...mockInitialAppState,
    wallet: {
        ...mockInitialAppState.wallet,
        accounts: [sendAccount, receiveAccount],
        transactions: {
            ...transactionsInitialState,
            transactions: {
                [receiveAccount.key]: [
                    { txid: payoutTxid, symbol: receiveAccount.symbol } as WalletAccountTransaction,
                ],
                [sendAccount.key]: [
                    {
                        txid: 'signedSendTxid',
                        symbol: sendAccount.symbol,
                    } as WalletAccountTransaction,
                ],
            },
        },
    },
});

describe('TradingDetailTxId', () => {
    it('opens the transaction detail of the account holding the transaction', async () => {
        const { services } = createTestCompositionRoot<
            WithServices<DesktopAnalyticsDep>,
            MockSuiteState
        >({
            preloadedState: getInitialState(),
            services: () => ({ analytics: mockDesktopAnalytics() }),
        });
        const { getActions } = services.store;

        const { container } = renderWithProviders(
            services,
            <TradingDetailTxId
                value={payoutTxid}
                account={sendAccount}
                receiveAccountKey={receiveAccount.key}
            />,
        );

        const link = container.querySelector('a');
        if (!link) throw new Error('The transaction ID is not rendered as a link.');

        await userEvent.click(link);

        expect(getActions()).toContainEqual(
            openModal({
                type: 'transaction-detail',
                txid: payoutTxid,
                descriptor: receiveAccount.descriptor,
                symbol: receiveAccount.symbol,
                deviceState: receiveAccount.deviceState,
                flow: 'detail',
            }),
        );
    });

    it('falls back to the send account when the transaction is not on the receive account', async () => {
        const { services } = createTestCompositionRoot<
            WithServices<DesktopAnalyticsDep>,
            MockSuiteState
        >({
            preloadedState: getInitialState(),
            services: () => ({ analytics: mockDesktopAnalytics() }),
        });
        const { getActions } = services.store;

        const { container } = renderWithProviders(
            services,
            <TradingDetailTxId
                value="signedSendTxid"
                account={sendAccount}
                receiveAccountKey={receiveAccount.key}
            />,
        );

        const link = container.querySelector('a');
        if (!link) throw new Error('The transaction ID is not rendered as a link.');

        await userEvent.click(link);

        expect(getActions()).toContainEqual(
            openModal({
                type: 'transaction-detail',
                txid: 'signedSendTxid',
                descriptor: sendAccount.descriptor,
                symbol: sendAccount.symbol,
                deviceState: sendAccount.deviceState,
                flow: 'detail',
            }),
        );
    });
});
