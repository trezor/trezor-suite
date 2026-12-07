import { A } from '@mobily/ts-belt';

import { type AccountWithSuiteSyncLabel } from '@suite-common/suite-sync';
import { type TokenAddress } from '@suite-common/tokens';
import { type AccountType, getNetwork } from '@suite-common/wallet-config';
import { getFormattedAccountType } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import {
    findToken,
    hasAccountOrTokenSpendableBalance,
    isStellarContractToken,
} from '@suite-common/wallet-utils';
import { orderedAccountTypes } from '@suite-native/config';
import { type NetworkSymbol } from '@trezor/network-module-types';

const accountTypeToSectionHeader: Readonly<Partial<Record<AccountType, string>>> = {
    normal: 'default',
    taproot: 'Taproot',
    segwit: 'Legacy Segwit',
    legacy: 'Legacy',
    ledger: 'Ledger',
    root: 'Root',
};

/**
 * Returns true if account label, network name, account type or account included token contains filter value as a substring.
 */
export const isFilterValueMatchingAccount = (
    account: AccountWithSuiteSyncLabel,
    filterValue: string,
) => {
    const lowerCaseFilterValue = filterValue?.trim().toLowerCase();

    const isMatchingLabel = (account.label ?? '').toLowerCase().includes(lowerCaseFilterValue);

    if (isMatchingLabel) return true;

    const accountNetwork = getNetwork(account.symbol);
    const isMatchingNetworkName = accountNetwork.name.toLowerCase().includes(lowerCaseFilterValue);

    if (isMatchingNetworkName) return true;

    const isBitcoinNetworkType = getNetwork(account.symbol).networkType === 'bitcoin';
    const lowercasedSectionHeader = accountTypeToSectionHeader[account.accountType]?.toLowerCase();

    const lowerCasedAccountType = getFormattedAccountType(
        account.networkType,
        account.accountType,
    )?.toLowerCase();

    const isMatchingAccountType =
        (lowercasedSectionHeader?.includes(filterValue) ||
            (isBitcoinNetworkType && lowerCasedAccountType?.includes(filterValue))) ??
        false;

    if (isMatchingAccountType) return true;

    const isMatchingTokenName =
        account.tokens?.some(token => token.name?.toLowerCase().includes(lowerCaseFilterValue)) ??
        false;

    return isMatchingTokenName;
};

/**
 * Filter accounts by labels, network names and included token names.
 */
export const filterAccountsByLabelAndNetworkNames = (
    accounts: readonly AccountWithSuiteSyncLabel[],
    filterValue: string,
) => {
    if (!filterValue) return accounts;

    return A.filter(accounts, account => isFilterValueMatchingAccount(account, filterValue));
};

export const filterAccountsByNetworkSymbols = (
    accounts: readonly AccountWithSuiteSyncLabel[],
    networkSymbols: NetworkSymbol[],
): readonly AccountWithSuiteSyncLabel[] => {
    if (networkSymbols.length === 0) return accounts;

    return A.filter(accounts, account => networkSymbols.includes(account.symbol));
};

type HasAccountOrTokenMobileSpendableBalanceParams = {
    account: Account | null | undefined;
    tokenContract?: TokenAddress;
};

const hasAccountOrTokenMobileSpendableBalance = ({
    account,
    tokenContract,
}: HasAccountOrTokenMobileSpendableBalanceParams): boolean => {
    if (!hasAccountOrTokenSpendableBalance({ account, tokenContract })) return false;
    if (tokenContract === undefined) return true;

    const token = findToken(account?.tokens, tokenContract);

    return token !== undefined && !isStellarContractToken(token);
};

export const filterSendAvailableAccounts = <T extends Account>(
    accounts: readonly T[],
    tokenContract?: TokenAddress,
) =>
    A.filter(accounts, account =>
        hasAccountOrTokenMobileSpendableBalance({ account, tokenContract }),
    );

export const sortAccountsByNetworksAndAccountTypes = <T extends Account>(
    accounts: readonly T[],
    supportedNetworks: readonly NetworkSymbol[],
) =>
    A.sort(accounts, (a, b) => {
        const aOrder = supportedNetworks.indexOf(a.symbol) ?? Number.MAX_SAFE_INTEGER;
        const bOrder = supportedNetworks.indexOf(b.symbol) ?? Number.MAX_SAFE_INTEGER;

        if (aOrder === bOrder) {
            const aAccountTypeOrder =
                orderedAccountTypes.indexOf(a.accountType) ?? Number.MAX_SAFE_INTEGER;
            const bAccountTypeOrder =
                orderedAccountTypes.indexOf(b.accountType) ?? Number.MAX_SAFE_INTEGER;

            return aAccountTypeOrder - bAccountTypeOrder;
        }

        return aOrder - bOrder;
    });
