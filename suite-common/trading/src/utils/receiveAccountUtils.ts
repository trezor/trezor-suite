import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { getUnusedAddressFromAccount } from '../utils';

type GetReceiveAccountPreselectionParams = {
    receiveAssetNetworkSymbol: NetworkSymbol;
    accounts: Account[];
    sendAccount?: Account;
};

export type ReceiveAccountPreselection = {
    accountKey: AccountKey;
    address?: string;
};

export const getReceiveAccountPreselection = ({
    receiveAssetNetworkSymbol,
    accounts,
    sendAccount,
}: GetReceiveAccountPreselectionParams): ReceiveAccountPreselection | null => {
    const account = accounts?.[0];

    if (!account) {
        return null;
    }

    if (sendAccount?.symbol === receiveAssetNetworkSymbol) {
        const { address } = getUnusedAddressFromAccount(sendAccount);

        return {
            accountKey: sendAccount.key,
            address,
        };
    }

    const { address } = getUnusedAddressFromAccount(account);

    return {
        accountKey: account.key,
        address,
    };
};

type GetPreferredReceiveAccountKeyParams = {
    receiveAccounts: Account[];
    chosenAccountKey?: AccountKey;
    persistedAccountKey?: AccountKey;
    walletSelectedAccountKey?: AccountKey;
    sendAccount?: Account;
};

// TODO(native-sync): replace getReceiveAccountPreselection in suite-native-app/module-trading/src/hooks/general/form/useReceiveAccountPreselectionEffect.ts
export const getPreferredReceiveAccountKey = ({
    receiveAccounts,
    chosenAccountKey,
    persistedAccountKey,
    walletSelectedAccountKey,
    sendAccount,
}: GetPreferredReceiveAccountKeyParams): AccountKey | undefined => {
    const findReceiveAccountKey = (accountKey: AccountKey | undefined) =>
        receiveAccounts.find(account => account.key === accountKey)?.key;

    return (
        findReceiveAccountKey(chosenAccountKey) ??
        findReceiveAccountKey(persistedAccountKey ?? walletSelectedAccountKey) ??
        receiveAccounts.find(
            account => sendAccount?.symbol !== account.symbol || account.key === sendAccount.key,
        )?.key
    );
};
