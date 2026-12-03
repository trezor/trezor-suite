import { type PayloadAction, type Reducer, createSlice } from '@reduxjs/toolkit';

import type {
    StakingPlatform,
    StakingProductDescriptor,
    StakingProductId,
    StakingProvider,
} from '@suite-common/earn-staking-common';

export type StakingProductsState = Partial<Record<StakingProductId, StakingProductDescriptor>>;

type ProductsRegisteredPayload = {
    platform: StakingPlatform;
    descriptors: readonly StakingProductDescriptor[];
    providers: readonly StakingProvider[];
};

export const stakingProductsInitialState: StakingProductsState = {};

const stakingProductsSlice = createSlice({
    name: '@suite-common/earn-staking/staking/products',
    initialState: stakingProductsInitialState,
    reducers: {
        productsRegistered(
            _state: StakingProductsState,
            { payload }: PayloadAction<ProductsRegisteredPayload>,
        ): StakingProductsState {
            const products: StakingProductsState = {};

            payload.descriptors.forEach(descriptor => {
                products[descriptor.id] = descriptor;
            });

            return products;
        },
    },
});

export const stakingProductsActions = stakingProductsSlice.actions;

export const stakingProductsReducer: Reducer<StakingProductsState> = stakingProductsSlice.reducer;
