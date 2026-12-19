import {
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
} from '@suite-common/earn-staking-common';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { networkConfigBySymbol } from '@trezor/network-solana-suite-common';
import { getOwnValue } from '@trezor/utils';

export const getSolanaDisplaySymbol = (networkSymbol: NetworkSymbol): string => {
    const network = getOwnValue(networkConfigBySymbol, networkSymbol);

    if (network === undefined) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.unsupportedNetwork);
    }

    return network.displaySymbol;
};
