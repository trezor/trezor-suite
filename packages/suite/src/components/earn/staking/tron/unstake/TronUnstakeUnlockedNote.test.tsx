import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { type StakingPosition } from '@suite-common/earn-staking-common';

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

import { TronUnstakeUnlockedNote } from './TronUnstakeUnlockedNote';
import { useTronStakeContext } from '../TronStakeContext';

jest.mock('../TronStakeContext', () => ({ useTronStakeContext: jest.fn() }));

const NOW_MS = 1_700_000_000_000;
const HOUR_MS = 60 * 60 * 1000;
const NOTE = '@staking/tron-unstake/unlocked-note';

const stakedPosition = (overrides: Partial<StakingPosition> = {}): StakingPosition =>
    mockPosition(trxProduct.id, {
        balances: { ...ZERO_BALANCES, staked: amount('1000000000') },
        operations: ['stake', 'unstake', 'vote'],
        details: TRON_DETAILS,
        ...overrides,
    });

const renderNote = (position: StakingPosition) =>
    renderStakingTestComponent(<TronUnstakeUnlockedNote />, {
        state: createStakingTestState({
            accounts: [trxAccount],
            positions: { [trxAccount.key]: [position] },
        }),
    });

describe('TronUnstakeUnlockedNote', () => {
    beforeEach(() => {
        jest.useFakeTimers({ legacyFakeTimers: false });
        jest.setSystemTime(NOW_MS);
        jest.mocked(useTronStakeContext).mockReturnValue({
            account: trxAccount,
        } as unknown as ReturnType<typeof useTronStakeContext>);
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('says how much an unstake returns of what has finished unlocking', () => {
        renderNote(
            stakedPosition({
                balances: {
                    ...ZERO_BALANCES,
                    staked: amount('1000000000'),
                    withdrawable: amount('300000000'),
                },
            }),
        );

        expect(screen.getByTestId(NOTE)).toHaveTextContent(
            'Unstaking also returns 300 TRX that has finished unlocking to your balance.',
        );
    });

    it('counts an amount whose unlock has passed since the position was synced', () => {
        renderNote(
            stakedPosition({
                balances: {
                    ...ZERO_BALANCES,
                    staked: amount('1000000000'),
                    unstaking: amount('50000000'),
                },
                unlocks: [{ amount: amount('50000000'), availableAt: NOW_MS - HOUR_MS }],
            }),
        );

        expect(screen.getByTestId(NOTE)).toHaveTextContent('50 TRX');
    });

    it('says nothing while nothing has finished unlocking', () => {
        renderNote(
            stakedPosition({
                balances: {
                    ...ZERO_BALANCES,
                    staked: amount('1000000000'),
                    unstaking: amount('50000000'),
                },
                unlocks: [{ amount: amount('50000000'), availableAt: NOW_MS + HOUR_MS }],
            }),
        );

        expect(screen.queryByTestId(NOTE)).not.toBeInTheDocument();
    });
});
