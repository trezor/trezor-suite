import { type TokenAddress } from '@suite-common/tokens';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import {
    type MultichainAccount,
    type MultichainAsset,
} from '../multichainAccounts/multichainAccountTypes';

const ZERO = new BigNumber(0);

export type AssetHolder = {
    account: MultichainAccount;
    asset: MultichainAsset;
};

type FindAssetHoldersParams = {
    multichainAccounts: readonly MultichainAccount[];
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
};

const isSameContract = (left: string | undefined, right: string | undefined) =>
    (left ?? '').toLowerCase() === (right ?? '').toLowerCase();

/** Every account that lists the asset, in the order of the accounts. */
export const findAssetHolders = ({
    multichainAccounts,
    networkSymbol,
    contractAddress,
}: FindAssetHoldersParams): AssetHolder[] =>
    multichainAccounts.flatMap(account => {
        const asset = account.assets.find(
            candidate =>
                candidate.networkSymbol === networkSymbol &&
                isSameContract(candidate.contractAddress, contractAddress),
        );

        return asset === undefined ? [] : [{ account, asset }];
    });

export type AssetBalance = {
    amount: BigNumber;
    fiatValue: BigNumber | undefined;
};

/** The asset's balance over several accounts. Fiat is known only if every part of it is. */
export const sumAssetHolders = (holders: readonly AssetHolder[]): AssetBalance => ({
    amount: holders.reduce((total, { asset }) => total.plus(asset.amount), ZERO),
    fiatValue: holders.some(({ asset }) => asset.fiatValue === undefined)
        ? undefined
        : holders.reduce((total, { asset }) => total.plus(asset.fiatValue ?? ZERO), ZERO),
});

type GetAccountTypeBalanceParams = {
    accounts: readonly Account[];
    accountKeys: readonly AccountKey[];
    accountType: string;
};

/** What one Bitcoin address type holds, out of the network accounts behind an asset row. */
export const getAccountTypeBalance = ({
    accounts,
    accountKeys,
    accountType,
}: GetAccountTypeBalanceParams) =>
    accounts
        .filter(account => accountKeys.includes(account.key) && account.accountType === accountType)
        .reduce((total, account) => total.plus(account.formattedBalance), ZERO);
