import { type TokenAddress } from '@suite-common/tokens';
import { getNetworkType } from '@suite-common/wallet-config';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { isSolanaTxHistoryLimited } from '@trezor/network-solana-suite-common';

import {
    type AssetDetailState,
    selectWalletAssetHistoryAccounts,
} from './assetDetailAccountKeysSelectors';

/** Whether the backend returns only part of the history listed in the asset detail. */
export const selectIsWalletAssetHistoryLimited = (
    state: AssetDetailState,
    networkSymbol: NetworkSymbol,
    tokenContract?: TokenAddress,
) => {
    switch (getNetworkType(networkSymbol)) {
        case 'stellar':
            return true;
        case 'solana':
            return selectWalletAssetHistoryAccounts(state, networkSymbol, tokenContract).some(
                account => isSolanaTxHistoryLimited(account.history.total),
            );
        default:
            return false;
    }
};
