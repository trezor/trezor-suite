import '@suite-common/test-utils/globalOverrides';

import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type StakingPosition,
    type StakingPositionUnlock,
} from '@suite-common/earn-staking-common';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { BigNumber } from '@trezor/utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TronUnstakingCard } from './TronUnstakingCard';
import { type MockSuiteState } from '../../../../../../../mocks/mockInitialAppState';
import {
    TRX,
    ZERO_BALANCES,
    amount,
    createEarnStakingTableState,
    mockAccount,
    mockStakedPosition,
    trxProduct,
} from '../../../../dashboard/staking/earnStakingTableTestState';
import { StakingPositionDetailProvider } from '../../useStakingPositionDetail';

const CARD = '@earn/staking-position/tron-unstaking-card';

const TRX_UNIT = 1_000_000;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const NOW_MS = 1_700_000_000_000;

const sun = (trx: number) => amount(String(trx * TRX_UNIT));

const trxAccount = mockAccount({ symbol: TRX, descriptor: 'TRX' });

const tronDetails: NonNullable<StakingPosition['details']> = {
    kind: 'tron-staking',
    frozen: { energy: amount('0'), bandwidth: amount('0') },
    delegated: { energy: amount('0'), bandwidth: amount('0') },
    votingPower: amount('0'),
    unallocatedVotingPower: amount('0'),
    rewardClaimAvailableAt: null,
};

const renderCard = (unlocks: StakingPositionUnlock[]) => {
    const unstaking = amount(BigNumber.sum(0, ...unlocks.map(unlock => unlock.amount)).toFixed(0));
    const position = mockStakedPosition(trxProduct.id, '0', {
        balances: { ...ZERO_BALANCES, unstaking },
        unlocks,
        operations: ['stake'],
        details: tronDetails,
    });

    const initialState: MockSuiteState = createEarnStakingTableState({
        accounts: [trxAccount],
        positions: { [trxAccount.key]: [position] },
    });
    const { services } = createTestCompositionRoot<object, MockSuiteState>({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({}),
    });

    return renderWithProviders(
        { ...services, staking: mockStakingServices(), networks: mockNetworksServices() },
        <StakingPositionDetailProvider account={trxAccount} descriptor={trxProduct}>
            <TronUnstakingCard />
        </StakingPositionDetailProvider>,
    );
};

describe('TronUnstakingCard', () => {
    beforeEach(() => {
        jest.useFakeTimers({ legacyFakeTimers: false, now: NOW_MS });
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('starts collapsed with the pending total', () => {
        renderCard([
            { amount: sun(50), availableAt: NOW_MS + 13 * DAY_MS - 60_000 },
            { amount: sun(100), availableAt: NOW_MS + 6 * DAY_MS + 5 * HOUR_MS },
        ]);

        expect(
            within(screen.getByTestId(`${CARD}/toggle`)).getByText(/150(\.00)? TRX/),
        ).toBeInTheDocument();
        expect(screen.queryByTestId(`${CARD}/row-0`)).not.toBeInTheDocument();
    });

    it('lists each pending unlock with the time left once expanded', async () => {
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

        renderCard([
            { amount: sun(100), availableAt: NOW_MS + 6 * DAY_MS + 5 * HOUR_MS },
            { amount: sun(50), availableAt: NOW_MS + 13 * DAY_MS - 60_000 },
        ]);

        await user.click(screen.getByTestId(`${CARD}/toggle`));

        expect(screen.getByTestId(`${CARD}/row-0/amount`)).toHaveTextContent(/100(\.00)? TRX/);
        expect(screen.getByTestId(`${CARD}/row-0/time-left`)).toHaveTextContent(/6 days/);
        expect(screen.getByTestId(`${CARD}/row-1/amount`)).toHaveTextContent(/50(\.00)? TRX/);
        expect(screen.getByTestId(`${CARD}/row-1/time-left`)).toHaveTextContent(/12 days/);
    });

    it('settles an unlock whose time has passed out of the pending list', async () => {
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

        renderCard([
            { amount: sun(10), availableAt: NOW_MS - HOUR_MS },
            { amount: sun(20), availableAt: NOW_MS + 2 * DAY_MS },
        ]);

        expect(
            within(screen.getByTestId(`${CARD}/toggle`)).getByText(/20(\.00)? TRX/),
        ).toBeInTheDocument();

        await user.click(screen.getByTestId(`${CARD}/toggle`));

        expect(screen.getByTestId(`${CARD}/row-0/amount`)).toHaveTextContent(/20(\.00)? TRX/);
        expect(screen.queryByTestId(`${CARD}/row-1`)).not.toBeInTheDocument();
    });

    it('renders nothing when the position has no pending unlock', () => {
        renderCard([]);

        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });
});
