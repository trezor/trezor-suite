/**
 * @jest-environment jsdom
 */
import { combineReducers } from '@reduxjs/toolkit';

import type {
    StakingAmountBounds,
    StakingProductAdapter,
    StakingProductDescriptor,
} from '@suite-common/earn-staking-common';
import {
    mockStakingPosition,
    mockStakingProductAdapter,
    mockStakingProductDescriptor,
} from '@suite-common/earn-staking-common/mocks';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import type { AccountsRootState } from '@suite-common/wallet-core';
import type { Account } from '@suite-common/wallet-types';
import { mockAccountKey, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type UseStakingAmountBoundsParams,
    useStakingAmountBounds,
} from './useStakingAmountBounds';
import { mockStakingProductRepository, mockStakingServices, mockStakingState } from '../../mocks';
import type { StakingDep } from '../stakingServices';
import { type StakingRootState, stakingReducer } from '../state/stakingReducer';

type HookDeps = { services: StakingDep };
type HookState = StakingRootState & AccountsRootState;

const eth = mockStakingProductDescriptor();
const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const position = mockStakingPosition();
const bounds: StakingAmountBounds = {
    min: eth.limits.minStakeAmount,
    max: eth.limits.maxStakeAmount,
};

type RenderBoundsParams = Partial<UseStakingAmountBoundsParams> & {
    descriptors?: StakingProductDescriptor[];
};

const renderBounds = ({ descriptors = [eth], ...params }: RenderBoundsParams = {}) => {
    const getAmountBounds = mock<StakingProductAdapter['getAmountBounds']>(() => bounds);
    const adapter = mockStakingProductAdapter({ descriptor: eth, getAmountBounds });
    const get = mock(() => adapter);
    const { services } = createTestCompositionRoot<HookDeps, HookState>({
        reducer: {
            earn: combineReducers({ staking: stakingReducer }),
            wallet: combineReducers({ accounts: (state: Account[] = [account]) => state }),
        },
        preloadedState: {
            earn: {
                staking: mockStakingState({
                    descriptors,
                    positions: { [account.key]: [position] },
                }),
            },
        },
        services: () => ({
            staking: mockStakingServices({
                stakingProductRepository: mockStakingProductRepository({ get }),
            }),
        }),
    });
    const rendered = renderHookWithStoreProvider(
        () =>
            useStakingAmountBounds({
                accountKey: account.key,
                productId: eth.id,
                operation: 'stake',
                ...params,
            }),
        { services },
    );

    return { ...rendered, getAmountBounds, get };
};

describe('useStakingAmountBounds', () => {
    it('reads the bounds of the product for the account and its position', () => {
        const { result, getAmountBounds } = renderBounds();

        expect(result.current).toBe(bounds);
        expect(getAmountBounds).toHaveBeenCalledWith({
            account,
            position,
            operation: 'stake',
            options: {},
        });
    });

    it('passes the operation and its options to the product', () => {
        const { getAmountBounds } = renderBounds({
            operation: 'unstake',
            options: { resource: 'energy' },
        });

        expect(getAmountBounds).toHaveBeenCalledWith(
            expect.objectContaining({ operation: 'unstake', options: { resource: 'energy' } }),
        );
    });

    it('has no bounds without a product or an account', () => {
        const withoutProduct = renderBounds({ productId: null });
        const withoutAccount = renderBounds({
            accountKey: mockAccountKey({ symbol: asNetworkSymbol('sol') }),
        });

        expect(withoutProduct.result.current).toBeNull();
        expect(withoutAccount.result.current).toBeNull();
        expect(withoutProduct.getAmountBounds).not.toHaveBeenCalled();
        expect(withoutAccount.getAmountBounds).not.toHaveBeenCalled();
    });

    it('has no bounds for an operation the product does not offer', () => {
        const { result, getAmountBounds } = renderBounds({ operation: 'vote' });

        expect(result.current).toBeNull();
        expect(getAmountBounds).not.toHaveBeenCalled();
    });

    it('has no bounds for a product that is not registered', () => {
        const { result, get } = renderBounds({
            productId: mockStakingProductDescriptor({ networkSymbol: asNetworkSymbol('sol') }).id,
        });

        expect(result.current).toBeNull();
        expect(get).not.toHaveBeenCalled();
    });

    it('has no bounds for a product of another network than the account', () => {
        const thod = mockStakingProductDescriptor({ networkSymbol: asNetworkSymbol('thod') });
        const { result, get } = renderBounds({ productId: thod.id, descriptors: [eth, thod] });

        expect(result.current).toBeNull();
        expect(get).not.toHaveBeenCalled();
    });
});
