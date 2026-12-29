import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { type StakingPosition, TRON_MAX_PENDING_UNSTAKES } from '@suite-common/earn-staking-common';

import {
    TRON_DETAILS,
    ZERO_BALANCES,
    amount,
    createStakingTestState,
    mockPosition,
    renderStakingTestComponent,
    trxAccount,
    trxProduct,
} from '#src/components/earn/staking/stakingTestState';

import { TronUnstakeLimitBanner } from './TronUnstakeLimitBanner';
import { useTronStakeContext } from '../TronStakeContext';

jest.mock('../TronStakeContext', () => ({ useTronStakeContext: jest.fn() }));

const NOW_MS = 1_700_000_000_000;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const BANNER = '@staking/tron-unstake/limit-banner';

// Unstakes one day apart, the earliest unlocking at the given time.
const unstakingPosition = (count: number, firstUnlockAt: number): StakingPosition =>
    mockPosition(trxProduct.id, {
        balances: { ...ZERO_BALANCES, staked: amount('1000000000') },
        operations: ['stake', 'unstake', 'vote'],
        details: TRON_DETAILS,
        unlocks: Array.from({ length: count }, (_, index) => ({
            amount: amount('1000000'),
            availableAt: firstUnlockAt + index * DAY_MS,
        })),
    });

const renderBanner = (position: StakingPosition) =>
    renderStakingTestComponent(<TronUnstakeLimitBanner />, {
        state: createStakingTestState({
            accounts: [trxAccount],
            positions: { [trxAccount.key]: [position] },
        }),
    });

describe('TronUnstakeLimitBanner', () => {
    beforeEach(() => {
        jest.useFakeTimers({ legacyFakeTimers: false });
        jest.setSystemTime(NOW_MS);
        jest.mocked(useTronStakeContext).mockReturnValue({
            account: trxAccount,
            actions: { productId: trxProduct.id },
        } as unknown as ReturnType<typeof useTronStakeContext>);
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('says when the next unstake is possible once the most the chain holds are unlocking', () => {
        renderBanner(unstakingPosition(TRON_MAX_PENDING_UNSTAKES, NOW_MS + 5 * HOUR_MS));

        expect(screen.getByTestId(BANNER)).toHaveTextContent('You can unstake again in ~ 5 hours.');
    });

    it('says nothing while another unstake fits', () => {
        renderBanner(unstakingPosition(TRON_MAX_PENDING_UNSTAKES - 1, NOW_MS + 5 * HOUR_MS));

        expect(screen.queryByTestId(BANNER)).not.toBeInTheDocument();
    });

    it('does not count an unstake whose unlock has passed since the position was synced', () => {
        renderBanner(unstakingPosition(TRON_MAX_PENDING_UNSTAKES, NOW_MS - HOUR_MS));

        expect(screen.queryByTestId(BANNER)).not.toBeInTheDocument();
    });
});
