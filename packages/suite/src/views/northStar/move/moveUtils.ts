import { type TokenAddress } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { getSpendableAmount } from './moveChecks';
import { type MultichainAccount } from '../multichainAccounts/multichainAccountTypes';

// The address type a move arrives in, which is also the one Suite offers first for receiving.
const DESTINATION_ACCOUNT_TYPE = 'normal';

type FindMoveSourcesParams = {
    multichainAccount: MultichainAccount;
    networkAccounts: readonly Account[];
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
};

/**
 * The network accounts of a multi-chain account that could send the asset, the one holding the
 * most first. Bitcoin can sit under several address types, so there can be more than one.
 */
export const findMoveSources = ({
    multichainAccount,
    networkAccounts,
    networkSymbol,
    contractAddress,
}: FindMoveSourcesParams): Account[] =>
    networkAccounts
        .filter(
            account =>
                account.symbol === networkSymbol &&
                multichainAccount.accountKeys.includes(account.key) &&
                getSpendableAmount({ account, contractAddress }).gt(0),
        )
        .toSorted(
            (left, right) =>
                getSpendableAmount({ account: right, contractAddress }).comparedTo(
                    getSpendableAmount({ account: left, contractAddress }),
                ) ?? 0,
        );

type FindMoveDestinationParams = {
    multichainAccount: MultichainAccount;
    networkAccounts: readonly Account[];
    networkSymbol: NetworkSymbol;
};

/** The network account a move arrives in: always the network's default address type. */
export const findMoveDestination = ({
    multichainAccount,
    networkAccounts,
    networkSymbol,
}: FindMoveDestinationParams): Account | undefined =>
    networkAccounts.find(
        account =>
            account.symbol === networkSymbol &&
            account.accountType === DESTINATION_ACCOUNT_TYPE &&
            multichainAccount.allAccountKeys.includes(account.key),
    );

/**
 * Where a move is sent. A Bitcoin-like account hands out a fresh address each time; on the other
 * networks the account is its one address.
 */
export const getMoveDestinationAddress = (destination: Account): string | undefined =>
    destination.networkType === 'bitcoin' || destination.networkType === 'cardano'
        ? destination.addresses?.unused[0]?.address
        : destination.descriptor;
