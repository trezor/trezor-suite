import { getEvmAccountGroupKey, isGroupableEvmAccount } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';

export const getAccountListKey = (account: Account, evmEnabled: boolean) =>
    evmEnabled && isGroupableEvmAccount(account) ? getEvmAccountGroupKey(account) : account.key;

// Keep the original account on each asset so actions always target the right network.
export const groupAccountItems = <T extends { account: Account }>(
    items: readonly T[],
    evmEnabled: boolean,
) => {
    const groups = new Map<string, [T, ...T[]]>();

    for (const item of items) {
        const key = getAccountListKey(item.account, evmEnabled);
        const group = groups.get(key);

        if (group) {
            group.push(item);
        } else {
            groups.set(key, [item]);
        }
    }

    return [...groups.values()];
};
