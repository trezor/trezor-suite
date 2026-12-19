import { getNetworkOptional } from '@suite-common/wallet-config';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { NETWORK } from '@trezor/connect-common';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { isArrayMember, typedObjectKeys } from '@trezor/utils';

export const evmAccountTypes = typedObjectKeys(NETWORK.EVM_PATHS);
export type EvmAccountType = keyof typeof NETWORK.EVM_PATHS;
export type EvmAccountTarget = { accountType: EvmAccountType; index: number };

export const isEvmAccountType = (type: string): type is EvmAccountType =>
    isArrayMember(type, evmAccountTypes);

export const isEvmAccountNetwork = (symbol: NetworkSymbol) => {
    const network = getNetworkOptional(symbol);

    return (
        network?.networkType === 'ethereum' &&
        !network.testnet &&
        network.bip43Path === NETWORK.STANDARD_EVM_PATH
    );
};

export const isGroupableEvmAccount = (
    account: Pick<Account, 'symbol' | 'accountType' | 'visible' | 'failed' | 'imported'>,
) =>
    account.visible &&
    !account.failed &&
    !account.imported &&
    isEvmAccountType(account.accountType) &&
    isEvmAccountNetwork(account.symbol);

// The same index can identify different addresses. This key is local to the account list.
export const getEvmAccountGroupKey = (account: Account) =>
    `${account.deviceState}:${account.accountType}:${account.path}:${account.descriptor.toLowerCase()}`;

export const indexEvmAccounts = (accounts: readonly Account[]) => {
    const groups = new Map<string, Account[]>();
    const byAccountKey = new Map<AccountKey, Account[]>();

    for (const account of accounts) {
        if (!isGroupableEvmAccount(account)) continue;

        const key = getEvmAccountGroupKey(account);
        const members = groups.get(key) ?? [];
        // Ethereum leads the group: its label, icon and order represent the whole address.
        if (account.symbol === 'eth') members.unshift(account);
        else members.push(account);
        groups.set(key, members);
        byAccountKey.set(account.key, members);
    }

    return byAccountKey;
};
