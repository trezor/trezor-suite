import { type TokenAddress } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { type FlowKind } from '../state/northStarSlice';

export type FlowAssetOption = {
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
};

type PickFlowAccountParams = {
    kind: FlowKind;
    /** The network accounts of the chosen multi-chain account. */
    accounts: readonly Account[];
    asset: FlowAssetOption;
    accountType?: string;
};

const getAssetBalance = (account: Account, contractAddress: TokenAddress | undefined) =>
    new BigNumber(
        contractAddress === undefined
            ? account.availableBalance
            : (account.tokens?.find(token => token.contract === contractAddress)?.balance ?? '0'),
    );

/**
 * A multi-chain account can hold one asset under several address types. Sending starts from the
 * one that holds the most; receiving goes to the default type, which is what Suite offers first.
 */
export const pickFlowAccount = ({
    kind,
    accounts,
    asset,
    accountType,
}: PickFlowAccountParams): Account | undefined => {
    const candidates = accounts.filter(
        account =>
            account.symbol === asset.networkSymbol &&
            (accountType === undefined || account.accountType === accountType),
    );

    if (kind === 'receive') {
        return candidates.find(account => account.accountType === 'normal') ?? candidates[0];
    }

    return candidates.toSorted(
        (left, right) =>
            getAssetBalance(right, asset.contractAddress).comparedTo(
                getAssetBalance(left, asset.contractAddress),
            ) ?? 0,
    )[0];
};
