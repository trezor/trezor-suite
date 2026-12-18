import type { Dispatch } from '@reduxjs/toolkit';

import {
    type StakingPlatform,
    type StakingProductAdapter,
    type StakingProvider,
    type StakingProviderId,
    stakingProviderSchema,
} from '@suite-common/earn-staking-common';
import { z } from '@trezor/zod';

import type { StakingDeviceAccess } from './createStakingDeviceAccess';
import { createStakingProductRepository } from './repository/createStakingProductRepository';
import type { StakingServices } from './stakingServices';
import { stakingActions } from './state/stakingReducer';

export type StakingCompositionRootDeps = {
    platform: StakingPlatform;
    adapters: readonly StakingProductAdapter[];
    providers: readonly StakingProvider[];
    deviceAccess: StakingDeviceAccess;
    dispatch: Dispatch;
};

const parseStakingProviders = (
    providers: readonly StakingProvider[],
    adapters: readonly StakingProductAdapter[],
): readonly StakingProvider[] => {
    const providerById = new Map<StakingProviderId, StakingProvider>();

    providers.forEach(provider => {
        const result = stakingProviderSchema.safeParse(provider);

        if (!result.success) {
            throw new Error(
                `Staking provider ${provider.id} is invalid:\n${z.prettifyError(result.error)}`,
            );
        }

        if (providerById.has(result.data.id)) {
            throw new Error(`Staking provider ${result.data.id} is registered twice.`);
        }

        providerById.set(result.data.id, result.data);
    });

    adapters.forEach(({ descriptor }) => {
        if (!providerById.has(descriptor.providerId)) {
            throw new Error(
                `Staking product ${descriptor.id} names an unregistered provider ${descriptor.providerId}.`,
            );
        }
    });

    return Array.from(providerById.values());
};

export const createStakingCompositionRoot = (deps: StakingCompositionRootDeps): StakingServices => {
    const stakingProductRepository = createStakingProductRepository({ adapters: deps.adapters });
    const providers = parseStakingProviders(deps.providers, stakingProductRepository.list());

    const loadStakingProducts = () => {
        deps.dispatch(
            stakingActions.productsRegistered({
                platform: deps.platform,
                descriptors: stakingProductRepository.list().map(adapter => adapter.descriptor),
                providers,
            }),
        );
    };

    return {
        stakingProductRepository,
        loadStakingProducts,
        deviceAccess: deps.deviceAccess,
    };
};
