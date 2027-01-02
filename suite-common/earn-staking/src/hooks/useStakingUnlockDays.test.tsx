/**
 * @jest-environment jsdom
 */
import { type PropsWithChildren } from 'react';

import { combineReducers } from '@reduxjs/toolkit';

import {
    mockStakingPosition,
    mockStakingProductDescriptor,
    mockStakingProductInfo,
} from '@suite-common/earn-staking-common/mocks';
import { type QueryClientDep, QueryClientProvider } from '@suite-common/react-query';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';

import { useStakingUnlockDays } from './useStakingUnlockDays';
import { mockStakingQueryClient, mockStakingServices, mockStakingState } from '../../mocks';
import type { StakingDep } from '../stakingServices';
import { type StakingRootState, stakingReducer } from '../state/stakingReducer';

type HookDeps = { services: StakingDep & QueryClientDep };

const NOW = 1_800_000_000_000;
const DAY_MS = 24 * 60 * 60 * 1000;

const eth = mockStakingProductDescriptor();

const renderUnlockDays = (availableAt: number | null) => {
    const queryClient = mockStakingQueryClient({
        productInfo: { [eth.id]: mockStakingProductInfo({ exitPeriodDays: 5 }) },
    });
    const { services } = createTestCompositionRoot<HookDeps, StakingRootState>({
        reducer: { earn: combineReducers({ staking: stakingReducer }) },
        preloadedState: { earn: { staking: mockStakingState({ descriptors: [eth] }) } },
        services: () => ({ staking: mockStakingServices(), queryClient }),
    });
    const wrapper = ({ children }: PropsWithChildren) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const position = mockStakingPosition({
        unlocks: mockStakingPosition().unlocks.map(unlock => ({ ...unlock, availableAt })),
    });

    return renderHookWithStoreProvider(() => useStakingUnlockDays(eth.id, position), {
        services,
        wrapper,
    });
};

describe('useStakingUnlockDays', () => {
    beforeEach(() => {
        jest.useFakeTimers({ now: NOW });
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('counts down to a dated unlock', () => {
        expect(renderUnlockDays(NOW + DAY_MS).result.current).toBe(1);
    });

    it('shows the exit period for an unlock without a date', () => {
        expect(renderUnlockDays(null).result.current).toBe(5);
    });
});
