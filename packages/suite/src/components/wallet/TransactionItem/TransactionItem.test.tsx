import '@suite-common/test-utils/globalOverrides';

import { screen, within } from '@testing-library/react';

import { messages } from '@suite/intl';
import { initialMetadataState } from '@suite/metadata';
import { mockNetworkIcon } from '@suite-common/networks/mocks';
import { mockSuiteSync } from '@suite-common/suite-sync/mocks';
import { type SuiteSyncDep } from '@suite-common/suite-sync-types';
import { createTestCompositionRoot, testMocks } from '@suite-common/test-utils';
import { getNetwork } from '@suite-common/wallet-config';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import {
    type WalletAccountTransaction,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TransactionItem } from './TransactionItem';
import { type MockSuiteState, mockInitialAppState } from '../../../../mocks/mockInitialAppState';

// The editable label of a target row watches its own size, which jsdom cannot do.
global.ResizeObserver = class MockedResizeObserver {
    observe = jest.fn();
    unobserve = jest.fn();
    disconnect = jest.fn();
};

const FIRST_RECEIVE_ADDRESS = 'bc1qrk4w7l2m3p8s0zjh6u9fd5x2ne7cq4ty8gva3k';
const SECOND_RECEIVE_ADDRESS = 'bc1qp3d8xw0k5m2fz7ln4u6sj9qh3ec2rt8vy5ga7d';
const FIRST_CHANGE_ADDRESS = 'bc1q8m2c5h7x0w3k9fz4lq6dn2s8vr5ea7tj3gyk0u';
const SECOND_CHANGE_ADDRESS = 'bc1qa6v9s2kd4x7m0hz3wn5lq8fj2ce6rt9py4gu1e';
const EXTERNAL_ADDRESS = 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh';

const btcSymbol = asNetworkSymbol('btc');
const networkIcon = mockNetworkIcon();

const getAccountAddress = (address: string, path: string) => ({
    address,
    path,
    transfers: 1,
    balance: '0',
    sent: '0',
    received: '0',
});

const account = mockWalletAccount({
    symbol: btcSymbol,
    descriptor: asAccountDescriptor('btcDescriptor'),
    addresses: {
        used: [
            getAccountAddress(FIRST_RECEIVE_ADDRESS, "m/84'/0'/0'/0/0"),
            getAccountAddress(SECOND_RECEIVE_ADDRESS, "m/84'/0'/0'/0/1"),
        ],
        unused: [],
        change: [
            getAccountAddress(FIRST_CHANGE_ADDRESS, "m/84'/0'/0'/1/0"),
            getAccountAddress(SECOND_CHANGE_ADDRESS, "m/84'/0'/0'/1/1"),
        ],
    },
});

const getTransaction = (transaction: Partial<WalletAccountTransaction>) =>
    testMocks.getWalletTransaction({
        symbol: btcSymbol,
        descriptor: account.descriptor,
        deviceState: account.deviceState,
        // The account paid the fee: the input is its own.
        details: {
            vin: [
                { n: 0, addresses: [FIRST_RECEIVE_ADDRESS], isAddress: true, isAccountOwned: true },
            ],
            vout: [],
            size: 141,
            totalInput: '0',
            totalOutput: '0',
        },
        ...transaction,
    });

const getOwnTarget = (n: number, address: string, amount: string) => ({
    n,
    addresses: [address],
    amount,
    isAddress: true,
    isAccountTarget: true,
});

// An address is rendered in chunks of four characters.
const getTextWithoutSpaces = (element: HTMLElement) => element.textContent?.replace(/\s/g, '');

type TransactionItemTestDeps = WithServices<SuiteSyncDep>;

type RenderTransactionItemParams = {
    isPending?: boolean;
};

const renderTransactionItem = (
    transaction: WalletAccountTransaction,
    { isPending = false }: RenderTransactionItemParams = {},
) => {
    const { services } = createTestCompositionRoot<TransactionItemTestDeps, MockSuiteState>({
        preloadedState: {
            ...mockInitialAppState,
            metadata: initialMetadataState,
            wallet: {
                ...mockInitialAppState.wallet,
                accounts: [account],
                transactions: {
                    transactions: { [account.key]: [transaction] },
                    phishing: {},
                    fetchStatusDetail: {},
                },
            },
        },
        serializableCheck: { ignoredActions: [] },
        // The label of each target row is editable, which needs Suite Sync.
        services: () => ({ suiteSync: mockSuiteSync() }),
    });

    renderWithProviders(
        { ...services, networks: { networkIcon } },
        <TransactionItem
            transaction={transaction}
            accountKey={account.key}
            network={getNetwork(btcSymbol)}
            accountType={account.accountType}
            isPending={isPending}
            index={0}
        />,
    );

    return screen.getByTestId('@wallet/transaction-item');
};

describe('TransactionItem', () => {
    it('labels a sent transaction with a verb only and names its type by the icon', () => {
        const row = renderTransactionItem(
            getTransaction({
                type: 'sent',
                amount: '5000000',
                targets: [
                    { n: 0, addresses: [EXTERNAL_ADDRESS], amount: '5000000', isAddress: true },
                ],
            }),
        );

        expect(within(row).getByTestId('@transaction-item/0/heading')).toHaveTextContent(
            new RegExp(`^${messages.TR_TX_LABEL_SENT.defaultMessage}$`),
        );
        expect(within(row).getByTestId('@transaction-icon/arrowUp')).toBeInTheDocument();
        expect(within(row).getByTestId('@transaction-icon/asset-badge')).toBeInTheDocument();
        expect(within(row).queryByTestId('@transaction-icon/pending-ring')).not.toBeInTheDocument();
    });

    it('keeps the icon of a pending transaction, rings it and labels it in the -ing form', () => {
        const row = renderTransactionItem(
            getTransaction({
                type: 'sent',
                blockHeight: undefined,
                amount: '1000000',
                targets: [
                    { n: 0, addresses: [EXTERNAL_ADDRESS], amount: '1000000', isAddress: true },
                ],
            }),
            { isPending: true },
        );

        expect(within(row).getByTestId('@wallet/transaction/pending-heading')).toHaveTextContent(
            messages.TR_TX_LABEL_SENDING.defaultMessage,
        );
        expect(within(row).getByTestId('@transaction-icon/arrowUp')).toBeInTheDocument();
        expect(within(row).getByTestId('@transaction-icon/pending-ring')).toBeInTheDocument();
    });

    it('shows every own output of a transaction sent to self with its address and its amount', () => {
        const row = renderTransactionItem(
            getTransaction({
                type: 'self',
                // The amount of a transaction sent to self is its fee.
                amount: '2000',
                fee: '2000',
                targets: [
                    getOwnTarget(0, FIRST_RECEIVE_ADDRESS, '10000000'),
                    getOwnTarget(1, SECOND_RECEIVE_ADDRESS, '5000000'),
                ],
            }),
        );
        const targets = within(row).getAllByTestId('@wallet/transaction/target-address');

        expect(within(row).getByTestId('@transaction-item/0/heading')).toHaveTextContent(
            messages.TR_TX_LABEL_SENT_TO_SELF.defaultMessage,
        );
        expect(within(row).getByTestId('@transaction-icon/arrowURightDown')).toBeInTheDocument();
        expect(targets.map(getTextWithoutSpaces)).toEqual([
            FIRST_RECEIVE_ADDRESS,
            SECOND_RECEIVE_ADDRESS,
        ]);
        // Nothing left the account but the fee, so the amount follows its address without a sign
        // and only the fee carries one.
        expect(getTextWithoutSpaces(row)).toContain(`${FIRST_RECEIVE_ADDRESS}0.1`);
        expect(getTextWithoutSpaces(row)).toContain(`${SECOND_RECEIVE_ADDRESS}0.05`);
        expect(getTextWithoutSpaces(row)).toContain(`${messages.FEE.defaultMessage}–0.00002`);
        expect(within(row).queryByTestId('@transaction-item/change-tag')).not.toBeInTheDocument();
    });

    it('tags the outputs of a transaction that only pays to the change chain', () => {
        const row = renderTransactionItem(
            getTransaction({
                type: 'self',
                amount: '2000',
                fee: '2000',
                targets: [
                    getOwnTarget(0, FIRST_CHANGE_ADDRESS, '20000000'),
                    getOwnTarget(1, SECOND_CHANGE_ADDRESS, '9998000'),
                ],
            }),
        );

        expect(within(row).getAllByTestId('@transaction-item/change-tag')).toHaveLength(2);
        expect(
            within(row)
                .getAllByTestId('@wallet/transaction/target-address')
                .map(getTextWithoutSpaces),
        ).toEqual([FIRST_CHANGE_ADDRESS, SECOND_CHANGE_ADDRESS]);
        expect(getTextWithoutSpaces(row)).toContain(
            `${FIRST_CHANGE_ADDRESS}${messages.TR_TX_CHANGE_TAG.defaultMessage}0.2`,
        );
        expect(getTextWithoutSpaces(row)).toContain(
            `${SECOND_CHANGE_ADDRESS}${messages.TR_TX_CHANGE_TAG.defaultMessage}0.09998`,
        );
    });

    it('strikes through the amount a failed transaction was meant to move', () => {
        const row = renderTransactionItem(
            getTransaction({
                type: 'failed',
                amount: '5000000',
                targets: [
                    { n: 0, addresses: [EXTERNAL_ADDRESS], amount: '5000000', isAddress: true },
                ],
            }),
        );

        expect(within(row).getByTestId('@transaction-item/0/heading')).toHaveTextContent(
            messages.TR_TX_LABEL_FAILED.defaultMessage,
        );
        expect(within(row).getByTestId('@transaction-icon/x')).toBeInTheDocument();
        expect(
            within(row).getByTestId('@transaction-item/struck-through-amount'),
        ).toHaveTextContent('0.05');
    });
});
