import {
    type StakingProductDescriptor,
    getStakingProductId,
    stakingProductDescriptorSchema,
} from '@suite-common/earn-staking-common';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { createEthereumLidoLiquidProductLimits } from './limits';
import { ETHEREUM_LIDO_LIQUID_PRODUCT_MESSAGE_SYSTEM_FEATURES } from './messageSystemFeatures';
import { lidoProvider } from '../../../providers/lido';

export type CreateEthereumLidoLiquidProductDescriptorParams = {
    networkSymbol: NetworkSymbol;
};

export const createEthereumLidoLiquidProductDescriptor = ({
    networkSymbol,
}: CreateEthereumLidoLiquidProductDescriptorParams): StakingProductDescriptor => {
    const product = {
        name: 'Lido Liquid Staking',
        networkSymbol,
        networkType: 'ethereum',
        asset: { kind: 'native' },
        providerId: lidoProvider.id,
        type: 'liquid',
    } as const;

    return stakingProductDescriptorSchema.parse({
        id: getStakingProductId(product),
        ...product,
        operations: ['stake', 'unstake', 'withdraw'],
        exclusivity: 'none',
        rateKind: 'apy',
        // WstETH gains value against ETH; the chain reports no reward amount.
        rewardsKind: 'expected',
        limits: createEthereumLidoLiquidProductLimits(),
        options: [],
        consentKey: 'staking:lido',
        platforms: {
            desktop: { access: 'manage' },
            mobile: { access: 'hidden' },
        },
        messageSystemFeatures: ETHEREUM_LIDO_LIQUID_PRODUCT_MESSAGE_SYSTEM_FEATURES,
        minFirmware: {},
        transactionFlows: { withdraw: 'claim' },
        // The account already counts wstETH among its tokens, and the screens of an account read
        // its one counted position, which is the Everstake pool's.
        isCountedInAccountTotals: false,
    });
};
