import { type StakingProductDescriptor } from '@suite-common/earn-staking-common';

export const ETHEREUM_LIDO_LIQUID_PRODUCT_MESSAGE_SYSTEM_FEATURES: StakingProductDescriptor['messageSystemFeatures'] =
    {
        stake: 'earn.lido.stake',
        unstake: 'earn.lido.unstake',
        withdraw: 'earn.lido.claim',
    };
