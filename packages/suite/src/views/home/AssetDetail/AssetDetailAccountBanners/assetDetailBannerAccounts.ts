import { type TokenAddress } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { findToken, tryGetAccountIdentity } from '@suite-common/wallet-utils';
import { BigNumber } from '@trezor/utils';

const isPositive = (amount: string | undefined) => new BigNumber(amount ?? '0').gt(0);

/** Whether the account holds some of the asset: the coin itself, or the token of `contractAddress`. */
export const isAccountHoldingAsset = (account: Account, contractAddress?: TokenAddress) =>
    contractAddress === undefined
        ? isPositive(account.balance)
        : isPositive(findToken(account.tokens, contractAddress)?.balance);

/**
 * One account per backend connection the accounts are loaded through. Accounts without an identity
 * share the network's connection, so a dead backend is reported once, not once per account.
 */
export const getAccountsByBackendConnection = (accounts: readonly Account[]): Account[] => {
    const seen = new Set<string | undefined>();

    return accounts.filter(account => {
        const identity = tryGetAccountIdentity(account);

        if (seen.has(identity)) return false;
        seen.add(identity);

        return true;
    });
};
