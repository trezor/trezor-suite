import { type Reducer, createReducer } from '@reduxjs/toolkit';

import type { StakingProvider, StakingProviderId } from '@suite-common/earn-staking-common';

import { stakingProductsActions } from './stakingProductsReducer';

export type StakingProvidersState = Partial<Record<StakingProviderId, StakingProvider>>;

export const stakingProvidersInitialState: StakingProvidersState = {};

export const stakingProvidersReducer: Reducer<StakingProvidersState> =
    createReducer<StakingProvidersState>(stakingProvidersInitialState, builder => {
        builder.addCase(
            stakingProductsActions.productsRegistered,
            (_state: StakingProvidersState, { payload }): StakingProvidersState => {
                const providers: StakingProvidersState = {};

                payload.providers.forEach(provider => {
                    providers[provider.id] = provider;
                });

                return providers;
            },
        );
    });
