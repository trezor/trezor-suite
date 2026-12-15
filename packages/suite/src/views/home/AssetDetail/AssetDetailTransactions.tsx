import { useCallback } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import {
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
    selectWalletAssetHistoryAccounts,
} from '@suite-common/assets';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { useSelector } from '#src/hooks/suite/useSelector';
import { MultiAccountTransactionList } from '#src/views/wallet/transactions/TransactionList/MultiAccountTransactionList';

type AssetDetailTransactionsProps = {
    assetKey: WalletAssetKey;
};

export const AssetDetailTransactions = ({ assetKey }: AssetDetailTransactionsProps) => {
    const { analytics } = useServices(injectDesktopAnalytics);
    const networkSymbol = useSelector(state =>
        selectListedWalletAssetNetworkSymbol(state, assetKey, selectSelectedDeviceKey(state)),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey, selectSelectedDeviceKey(state)),
    );
    const accounts = useSelector(state =>
        networkSymbol === undefined
            ? undefined
            : selectWalletAssetHistoryAccounts(
                  state,
                  networkSymbol,
                  contractAddress,
                  selectSelectedDeviceKey(state),
              ),
    );
    const reportTransactionDetailOpen = useCallback(
        (transaction: WalletAccountTransaction) =>
            analytics.report({
                type: events.assetsTransactionDetailEvent.name,
                payload: { networkSymbol: transaction.symbol },
            }),
        [analytics],
    );

    if (networkSymbol === undefined || accounts === undefined || accounts.length === 0) {
        return null;
    }

    return (
        <MultiAccountTransactionList
            key={[assetKey, ...accounts.map(account => account.key)].join('|')}
            accounts={accounts}
            symbol={networkSymbol}
            contractAddress={contractAddress}
            onTransactionDetailOpen={reportTransactionDetailOpen}
        />
    );
};
