import {
    type FirmwareVersion,
    type StakingOperation,
    type StakingProductDescriptor,
    getStakingProductId,
    stakingProductDescriptorSchema,
} from '@suite-common/earn-staking-common';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { type PartialRecord } from '@trezor/type-utils';

import {
    TRON_RESOURCE_OPTION_KEY,
    TRON_STAKING_MIN_FIRMWARE,
    TRON_VOTES_OPTION_KEY,
} from './constants';
import { TRON_NATIVE_PRODUCT_LIMITS } from './limits';
import { curatedProvider } from '../../../providers/curated';

export type CreateTronNativeProductDescriptorParams = {
    networkSymbol: NetworkSymbol;
    messageSystemFeatures: StakingProductDescriptor['messageSystemFeatures'];
};

export const createTronNativeProductDescriptor = ({
    networkSymbol,
    messageSystemFeatures,
}: CreateTronNativeProductDescriptorParams): StakingProductDescriptor => {
    const product = {
        name: 'Tron Native Staking',
        networkSymbol,
        networkType: 'tron',
        asset: { kind: 'native' },
        providerId: curatedProvider.id,
        type: 'native',
    } as const;

    const operations: StakingOperation[] = ['stake', 'unstake', 'withdraw', 'claim', 'vote'];

    const minFirmware = operations.reduce<PartialRecord<StakingOperation, FirmwareVersion>>(
        (record, operation) => {
            record[operation] = TRON_STAKING_MIN_FIRMWARE;

            return record;
        },
        {},
    );

    return stakingProductDescriptorSchema.parse({
        id: getStakingProductId(product),
        ...product,
        operations,
        exclusivity: 'none',
        rateKind: 'apr',
        rewardsKind: 'claimable',
        limits: TRON_NATIVE_PRODUCT_LIMITS,
        options: [
            { key: TRON_RESOURCE_OPTION_KEY, kind: 'choice' },
            { key: TRON_VOTES_OPTION_KEY, kind: 'allocation' },
        ],
        consentKey: `staking:${curatedProvider.id}`,
        platforms: {
            desktop: { access: 'manage' },
            mobile: { access: 'read-only' },
        },
        messageSystemFeatures,
        minFirmware,
        transactionFlows: {},
        isCountedInAccountTotals: true,
    });
};
