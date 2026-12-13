import { StakingAdapterError } from '@suite-common/earn-staking-common';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getEvmNetwork } from './network';
import { EVM_KIT_ERROR_CODES } from './types';

describe('getEvmNetwork', () => {
    it('reads the chain id and the display symbol of an Ethereum network', () => {
        expect(getEvmNetwork(asNetworkSymbol('eth'))).toEqual({ chainId: 1, displaySymbol: 'ETH' });
        expect(getEvmNetwork(asNetworkSymbol('thod'))).toEqual({
            chainId: 560_048,
            displaySymbol: 'tETH',
        });
    });

    it('refuses a network the EVM kit does not serve', () => {
        expect(() => getEvmNetwork(asNetworkSymbol('sol'))).toThrow(
            new StakingAdapterError(EVM_KIT_ERROR_CODES.unsupportedNetwork),
        );
    });
});
