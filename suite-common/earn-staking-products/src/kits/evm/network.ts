import { StakingAdapterError } from '@suite-common/earn-staking-common';
import { networkConfigBySymbol } from '@trezor/network-ethereum-suite-common';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { getOwnValue } from '@trezor/utils';

import { EVM_KIT_ERROR_CODES } from './types';

export type EvmNetwork = {
    chainId: number;
    displaySymbol: string;
};

export const getEvmNetwork = (networkSymbol: NetworkSymbol): EvmNetwork => {
    const network = getOwnValue(networkConfigBySymbol, networkSymbol);

    if (network === undefined) {
        throw new StakingAdapterError(EVM_KIT_ERROR_CODES.unsupportedNetwork);
    }

    const { chainId, displaySymbol } = network;

    return { chainId, displaySymbol };
};
