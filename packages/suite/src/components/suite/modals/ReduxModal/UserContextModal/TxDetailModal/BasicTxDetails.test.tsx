import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { messages } from '@suite/intl';
import { mockNetworkIcon } from '@suite-common/networks/mocks';
import { createTestCompositionRoot, testMocks } from '@suite-common/test-utils';
import { getBlockUrl, getNetwork } from '@suite-common/wallet-config';
import { explorerInitialState } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import {
    type WalletAccountTransaction,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { BasicTxDetails } from './BasicTxDetails';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../../mocks/mockInitialAppState';

const btcSymbol = asNetworkSymbol('btc');
const network = getNetwork(btcSymbol);
const networkIcon = mockNetworkIcon();
const EXPLORER_TX_URL = 'https://mempool.space/tx/';

const account = mockWalletAccount({
    symbol: btcSymbol,
    descriptor: asAccountDescriptor('btcDescriptor'),
});

const getTransaction = (transaction: Partial<WalletAccountTransaction>) =>
    testMocks.getWalletTransaction({
        symbol: btcSymbol,
        descriptor: account.descriptor,
        deviceState: account.deviceState,
        type: 'recv',
        blockHeight: 923456,
        blockHash: '00000000000000000001f1a5ad7d15c96b9c6ac8c0c8b2f2f8c9f3c7b4d5e6f7',
        ...transaction,
    });

const renderDetails = (transaction: WalletAccountTransaction) => {
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: {
            ...mockInitialAppState,
            wallet: {
                ...mockInitialAppState.wallet,
                accounts: [account],
                explorer: explorerInitialState,
                transactions: {
                    transactions: { [account.key]: [transaction] },
                    phishing: {},
                    fetchStatusDetail: {},
                },
            },
        },
        serializableCheck: { ignoredActions: [] },
    });

    renderWithProviders(
        { ...services, networks: { networkIcon } },
        <BasicTxDetails
            tx={transaction}
            accountKey={account.key}
            network={network}
            explorerUrl={EXPLORER_TX_URL}
            blockUrl={getBlockUrl({
                explorer: explorerInitialState[btcSymbol]?.default,
                networkType: network.networkType,
                blockHeight: transaction.blockHeight,
                blockHash: transaction.blockHash,
            })}
        />,
    );
};

describe('BasicTxDetails', () => {
    it('shows a confirmed transaction with the icon and the label of its list row', () => {
        renderDetails(getTransaction({}));

        expect(screen.getByTestId('@modal/tx-details/confirmed')).toHaveTextContent(
            messages.TR_CONFIRMED_TX.defaultMessage,
        );
        expect(screen.getByRole('heading')).toHaveTextContent(
            messages.TR_TX_LABEL_RECEIVED.defaultMessage,
        );
        expect(screen.getByTestId('@transaction-icon/arrowDown')).toBeInTheDocument();
        expect(screen.queryByTestId('@transaction-icon/pending-ring')).not.toBeInTheDocument();
    });

    it('links the block a confirmed transaction is in, without a confirmation count', () => {
        const transaction = getTransaction({});

        renderDetails(transaction);

        const block = screen.getByTestId('@tx-detail/block-value');

        expect(screen.getByText(messages.TR_TX_BLOCK.defaultMessage)).toBeInTheDocument();
        expect(block).toHaveTextContent('923,456');
        expect(block).toHaveAttribute(
            'href',
            `https://mempool.space/block/${transaction.blockHash}`,
        );
        expect(screen.getByTestId('@modal/tx-details/confirmed')).not.toHaveTextContent(/\d/);
    });

    it('shows a pending transaction as pending, ringed and without a block', () => {
        renderDetails(
            getTransaction({ type: 'sent', blockHeight: undefined, blockHash: undefined }),
        );

        expect(screen.getByTestId('@modal/tx-details/unconfirmed')).toHaveTextContent(
            messages.TR_TX_STATUS_PENDING.defaultMessage,
        );
        expect(screen.getByRole('heading')).toHaveTextContent(
            messages.TR_TX_LABEL_SENDING.defaultMessage,
        );
        expect(screen.getByTestId('@transaction-icon/pending-ring')).toBeInTheDocument();
        expect(screen.queryByTestId('@tx-detail/block-value')).not.toBeInTheDocument();
    });

    it('shows a failed transaction as failed', () => {
        renderDetails(getTransaction({ type: 'failed' }));

        expect(screen.getByTestId('@modal/tx-details/failed')).toHaveTextContent(
            messages.TR_TX_STATUS_FAILED.defaultMessage,
        );
        expect(screen.getByTestId('@transaction-icon/x')).toBeInTheDocument();
        expect(screen.queryByTestId('@modal/tx-details/confirmed')).not.toBeInTheDocument();
    });
});
