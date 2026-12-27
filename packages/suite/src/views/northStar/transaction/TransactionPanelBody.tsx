import { useState } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { TransactionTokenMetadataProvider } from '@suite-common/token';
import { type Network, getTxExplorerUrl } from '@suite-common/wallet-config';
import { type ExplorerState, selectExplorer } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { Tabs } from '@trezor/components';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { useTransactionDisplay } from '#src/hooks/wallet/useTransactionDisplay';

import { TransactionNetworkDetails } from './TransactionNetworkDetails';
import { TransactionOverview } from './TransactionOverview';
import { TransactionPanelActions } from './TransactionPanelActions';
import { TransactionPanelAlert } from './TransactionPanelAlert';
import { TransactionPanelAmounts } from './TransactionPanelAmounts';
import { TransactionPanelHeader } from './TransactionPanelHeader';
import { getNetworkDetailRows } from './transactionNetworkDetails';

type TransactionPanelBodyProps = {
    transaction: WalletAccountTransaction;
    account: Account;
    network: Network;
    canSpeedUp: boolean;
    canCancel: boolean;
};

type TabId = 'overview' | 'network';

/** A transaction, top to bottom: what happened, its status, amounts, warnings, rows, actions. */
export const TransactionPanelBody = ({
    transaction,
    account,
    network,
    canSpeedUp,
    canCancel,
}: TransactionPanelBodyProps) => {
    const explorer = useSelector((state: ExplorerState) => selectExplorer(state, network.symbol));
    // The panel is keyed by the transaction, so each newly opened one starts on the overview.
    const [tab, setTab] = useState<TabId>('overview');
    const display = useTransactionDisplay({ transaction, accountKey: account.key });

    const networkDetailRows = getNetworkDetailRows({
        transaction,
        networkType: network.networkType,
    });
    const hasNetworkDetails = networkDetailRows.length > 0;

    return (
        <TransactionTokenMetadataProvider transaction={transaction}>
            <TransactionPanelHeader
                transaction={transaction}
                display={display}
                accountKey={account.key}
            />
            <TransactionPanelAmounts display={display} />
            <TransactionPanelAlert transaction={transaction} display={display} />
            {hasNetworkDetails && (
                <Tabs activeItemId={tab} size="small">
                    <Tabs.Item
                        id="overview"
                        onClick={() => setTab('overview')}
                        data-testid="@north-star/transaction/tab/overview"
                    >
                        <Translation id="TR_NS_TX_OVERVIEW" />
                    </Tabs.Item>
                    <Tabs.Item
                        id="network"
                        onClick={() => setTab('network')}
                        data-testid="@north-star/transaction/tab/network"
                    >
                        <Translation id="TR_NS_TX_NETWORK_DETAILS" />
                    </Tabs.Item>
                </Tabs>
            )}
            {tab === 'network' && hasNetworkDetails ? (
                <TransactionNetworkDetails rows={networkDetailRows} />
            ) : (
                <TransactionOverview
                    transaction={transaction}
                    display={display}
                    account={account}
                    network={network}
                />
            )}
            <TransactionPanelActions
                transaction={transaction}
                display={display}
                explorerUrl={getTxExplorerUrl(explorer, transaction.txid)}
                canSpeedUp={canSpeedUp}
                canCancel={canCancel}
            />
        </TransactionTokenMetadataProvider>
    );
};
