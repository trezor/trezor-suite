/**
 * @jest-environment jsdom
 */
import { type PropsWithChildren } from 'react';

import { combineReducers } from '@reduxjs/toolkit';

import type { StakingProductAdapter, StakingProductId } from '@suite-common/earn-staking-common';
import {
    mockStakingProductAdapter,
    mockStakingProductDescriptor,
    mockStakingProductInfo,
} from '@suite-common/earn-staking-common/mocks';
import {
    type QueryClientDep,
    QueryClientProvider,
    commonQueryKeys,
} from '@suite-common/react-query';
import {
    act,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
    waitFor,
} from '@suite-common/test-utils';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useStakingProductInfo } from './useStakingProductInfo';
import {
    mockStakingProductRepository,
    mockStakingQueryClient,
    mockStakingServices,
    mockStakingState,
} from '../../mocks';
import type { StakingDep } from '../stakingServices';
import { getStakingProductInfoQueryOptions } from '../state/stakingProductInfoQuery';
import { type StakingRootState, stakingReducer } from '../state/stakingReducer';

type HookDeps = { services: StakingDep & QueryClientDep };

const eth = mockStakingProductDescriptor();
const sol = mockStakingProductDescriptor({ networkSymbol: asNetworkSymbol('sol'), type: 'native' });
const ethInfo = mockStakingProductInfo({ rate: 3.08 });

const renderStakingProductInfo = (
    productId: StakingProductId | null,
    queryClient = mockStakingQueryClient({ productInfo: { [eth.id]: ethInfo } }),
    services = mockStakingServices(),
) => {
    const root = createTestCompositionRoot<HookDeps, StakingRootState>({
        reducer: { earn: combineReducers({ staking: stakingReducer }) },
        preloadedState: { earn: { staking: mockStakingState({ descriptors: [eth, sol] }) } },
        services: () => ({ staking: services, queryClient }),
    });
    const wrapper = ({ children }: PropsWithChildren) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const rendered = renderHookWithStoreProvider(() => useStakingProductInfo(productId), {
        services: root.services,
        wrapper,
    });

    return { ...rendered, queryClient, services };
};

describe('useStakingProductInfo', () => {
    it('reads the cached product info', () => {
        const { result } = renderStakingProductInfo(eth.id);

        expect(result.current).toEqual({ productInfo: ethInfo, isPending: false, isError: false });
    });

    it('is pending without cached info and never fetches', () => {
        const { result, queryClient, services } = renderStakingProductInfo(sol.id);

        expect(result.current).toEqual({ productInfo: null, isPending: true, isError: false });
        expect(queryClient.getQueryState(commonQueryKeys.stakingProductInfo(sol.id))).toMatchObject(
            {
                status: 'pending',
                fetchStatus: 'idle',
            },
        );
        expect(services.stakingProductRepository.get).not.toHaveBeenCalled();
    });

    it('lets an in-flight refresh retry when a staking view mounts', async () => {
        const queryClient = mockStakingQueryClient();
        const fetchProductInfo = mock<StakingProductAdapter['fetchProductInfo']>()
            .mockRejectedValueOnce(new Error('offline'))
            .mockResolvedValue(ethInfo);
        const adapter = mockStakingProductAdapter({ descriptor: eth, fetchProductInfo });
        const stakingProductRepository = mockStakingProductRepository({ get: () => adapter });
        const refresh = queryClient.query({
            ...getStakingProductInfoQueryOptions({ stakingProductRepository, productId: eth.id }),
            retry: 1,
            retryDelay: 0,
        });

        const { result } = renderStakingProductInfo(
            eth.id,
            queryClient,
            mockStakingServices({ stakingProductRepository }),
        );
        await act(async () => {
            await refresh;
        });

        expect(fetchProductInfo).toHaveBeenCalledTimes(2);
        await waitFor(() => {
            expect(result.current).toEqual({
                productInfo: ethInfo,
                isPending: false,
                isError: false,
            });
        });
    });

    it('tells a failed fetch from one still pending', async () => {
        const { result, queryClient } = renderStakingProductInfo(sol.id);

        await act(() =>
            queryClient.prefetchQuery({
                queryKey: commonQueryKeys.stakingProductInfo(sol.id),
                queryFn: () => Promise.reject(new Error('offline')),
                retry: false,
            }),
        );

        await waitFor(() => {
            expect(result.current).toEqual({ productInfo: null, isPending: false, isError: true });
        });
    });

    it('stays idle without a product even when another product is cached', () => {
        const { result, queryClient, services } = renderStakingProductInfo(null);

        expect(result.current).toEqual({ productInfo: null, isPending: false, isError: false });
        expect(queryClient.isFetching()).toBe(0);
        expect(services.stakingProductRepository.get).not.toHaveBeenCalled();
    });

    it('follows the cache when the refresh writes new info', async () => {
        const { result, queryClient } = renderStakingProductInfo(eth.id);
        const refreshed = mockStakingProductInfo({ rate: 3.2 });

        act(() => {
            queryClient.setQueryData(commonQueryKeys.stakingProductInfo(eth.id), refreshed);
        });

        await waitFor(() => {
            expect(result.current).toEqual({
                productInfo: refreshed,
                isPending: false,
                isError: false,
            });
        });
    });
});
