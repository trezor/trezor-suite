import '@suite-common/test-utils/globalOverrides';

import { act, renderHook } from '@testing-library/react';

import {
    type EthereumInstantFill,
    type StakingPosition,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';

import { useAnnouncedInstantFill } from './useAnnouncedInstantFill';
import {
    ethProduct,
    mockStakedPosition,
} from '../../../dashboard/staking/earnStakingTableTestState';

const ONE_ETH = '1000000000000000000';

const stakeFill: EthereumInstantFill = {
    txid: '0xstake',
    operation: 'stake',
    amount: stakingAmountSchema.parse('1'),
};

const position = (overrides: Partial<StakingPosition> = {}) =>
    mockStakedPosition(ethProduct.id, ONE_ETH, {
        details: { kind: 'ethereum-pooled', instantFills: [] },
        ...overrides,
    });

const pendingStake = position({ pendingTransactions: [{ txid: '0xstake', operation: 'stake' }] });
const filledStake = position({ details: { kind: 'ethereum-pooled', instantFills: [stakeFill] } });

describe('useAnnouncedInstantFill', () => {
    it('announces the fill of a transaction the position held as pending', () => {
        const { result, rerender } = renderHook(useAnnouncedInstantFill, {
            initialProps: pendingStake,
        });

        expect(result.current.fill).toBeNull();

        rerender(filledStake);

        expect(result.current.fill).toEqual(stakeFill);
    });

    it('tells nothing of a fill the page opens on', () => {
        const { result } = renderHook(useAnnouncedInstantFill, { initialProps: filledStake });

        expect(result.current.fill).toBeNull();
    });

    it('tells nothing of a fill of a transaction it never saw pending', () => {
        const { result, rerender } = renderHook(useAnnouncedInstantFill, {
            initialProps: position(),
        });

        rerender(filledStake);

        expect(result.current.fill).toBeNull();
    });

    it('stays dismissed until another transaction mines', () => {
        const { result, rerender } = renderHook(useAnnouncedInstantFill, {
            initialProps: pendingStake,
        });

        rerender(filledStake);
        act(() => result.current.dismiss());

        expect(result.current.fill).toBeNull();

        rerender(position({ ...filledStake, unlocks: [] }));

        expect(result.current.fill).toBeNull();
    });

    it('tells nothing without a position', () => {
        const { result, rerender } = renderHook(useAnnouncedInstantFill, {
            initialProps: null as StakingPosition | null,
        });

        rerender(filledStake);

        expect(result.current.fill).toBeNull();
    });
});
