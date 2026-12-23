import { type ReactNode } from 'react';

import { type SelectedAccountState, selectFullSelectedAccount } from '@suite/account';
import {
    isGroupableEvmAccount,
    selectAccountTransactionsWithNulls,
    selectIsAccountTransactionListShown,
    selectIsEvmAccountEnabled,
} from '@suite-common/wallet-core';
import { Column } from '@trezor/components';
import { isSolanaTxHistoryLimited } from '@trezor/network-solana-suite-common';
import {
    AccountEmpty,
    AccountOverviewBalance,
    AccountUtxos,
    CoinjoinAccountDiscoveryProgress,
    EvmAccountOverview,
    NoTransactions,
    SingleAccountTransactionList,
    SolanaLimitedHistoryBanner,
    TradeBox,
    TransactionSummary,
    TronResources,
    WalletLayout,
    isNetworkWithGraphFeature,
    useSelector,
} from '@trezor/suite';

interface LayoutProps {
    selectedAccount: SelectedAccountState;
    children?: ReactNode;
}

const Layout = ({ selectedAccount, children }: LayoutProps) => (
    <WalletLayout title="TR_NAV_TRANSACTIONS" account={selectedAccount}>
        {children}
    </WalletLayout>
);

type TransactionsPageTopProps = {
    selectedAccount: Extract<SelectedAccountState, { status: 'loaded' }>;
};

/** The top of the page as it was: the balance, the graph where the network has one, the trade box. */
const TransactionsPageTop = ({ selectedAccount }: TransactionsPageTopProps) => {
    const { account } = selectedAccount;

    if (isNetworkWithGraphFeature(account.symbol, account.backendType)) {
        return (
            <>
                <Column gap={20}>
                    <AccountOverviewBalance selectedAccount={selectedAccount} />
                    <TransactionSummary account={account} />
                </Column>
                <TradeBox account={account} />
            </>
        );
    }

    return (
        <Column gap={20}>
            <AccountOverviewBalance selectedAccount={selectedAccount} />
            <TradeBox account={account} />
        </Column>
    );
};

type TransactionsPageProps = {
    /**
     * Takes the place of the balance, the graph and the trade box at the top of the page: the
     * asset-first overview. A Privacy account keeps the overview it had either way.
     */
    topSection?: ReactNode;
};

export const TransactionsPage = ({ topSection }: TransactionsPageProps) => {
    const evmEnabled = useSelector(selectIsEvmAccountEnabled);
    const selectedAccount = useSelector(selectFullSelectedAccount);
    const accountKey = selectedAccount.account?.key || null;
    const accountTransactions = useSelector(state =>
        selectAccountTransactionsWithNulls(state, accountKey),
    );
    const isTransactionListShown = useSelector(state =>
        selectIsAccountTransactionListShown(state, accountKey),
    );

    if (selectedAccount.status !== 'loaded') {
        return <Layout selectedAccount={selectedAccount} />;
    }

    const { account } = selectedAccount;
    const utxos = <AccountUtxos accountKey={account.key} />;

    if (evmEnabled && isGroupableEvmAccount(account)) {
        return (
            <Layout selectedAccount={selectedAccount}>
                <EvmAccountOverview key={account.key} accountKey={account.key} />
            </Layout>
        );
    }

    if (account.backendType === 'coinjoin') {
        const isLoading = account.status === 'out-of-sync' && !!account.syncing;
        const isEmpty = !accountTransactions.length;

        if (isLoading) {
            return (
                <Layout selectedAccount={selectedAccount}>
                    <CoinjoinAccountDiscoveryProgress />
                </Layout>
            );
        }

        // Privacy accounts keep mixing in the Coinjoin tab and support neither trading nor graphs.
        return (
            <Layout selectedAccount={selectedAccount}>
                <Column gap={20}>
                    <AccountOverviewBalance selectedAccount={selectedAccount} />
                    {isEmpty && <AccountEmpty account={account} />}
                </Column>
                {utxos}
                {!isEmpty && (
                    <SingleAccountTransactionList account={account} symbol={account.symbol} />
                )}
            </Layout>
        );
    }

    if (isTransactionListShown) {
        return (
            <Layout selectedAccount={selectedAccount}>
                <TronResources account={account} />
                {topSection ?? <TransactionsPageTop selectedAccount={selectedAccount} />}
                {utxos}
                {account.networkType === 'solana' &&
                    isSolanaTxHistoryLimited(account.history.total) && (
                        <SolanaLimitedHistoryBanner />
                    )}
                <SingleAccountTransactionList account={account} symbol={account.symbol} />
            </Layout>
        );
    }

    const emptyState = account.empty ? (
        <AccountEmpty account={account} />
    ) : (
        <NoTransactions account={account} />
    );

    if (topSection !== undefined) {
        return (
            <Layout selectedAccount={selectedAccount}>
                {topSection}
                {utxos}
                {emptyState}
            </Layout>
        );
    }

    return (
        <Layout selectedAccount={selectedAccount}>
            <Column gap={20}>
                <AccountOverviewBalance selectedAccount={selectedAccount} />
                {emptyState}
            </Column>
            <TradeBox account={account} />
            {utxos}
        </Layout>
    );
};
