import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { messages } from '@suite/intl';
import { type GotoThunkDeps, gotoThunk } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { mockStakingServices } from '@suite-common/earn-staking/mocks';
import { type StakingPosition } from '@suite-common/earn-staking-common';
import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';
import { Feature, type MessageSystemState } from '@suite-common/message-system';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { mock } from '@trezor/dependency-injection';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TronUnassignedVotesBanner } from './TronUnassignedVotesBanner';
import { type MockSuiteState } from '../../../../../../mocks/mockInitialAppState';
import {
    TRX,
    amount,
    createEarnStakingTableState,
    mockAccount,
    mockStakedPosition,
    products,
    trxProduct,
} from '../../../dashboard/staking/earnStakingTableTestState';
import { StakingPositionDetailProvider } from '../useStakingPositionDetail';

const BANNER = '@earn/staking-position/tron-unassigned-votes-banner';
const VOTE_BUTTON = `${BANNER}/vote-button`;

const HUNDRED_TRX = '100000000';

const trxAccount = mockAccount({ symbol: TRX, descriptor: 'TRX' });

// The shared Tron product registers no vote switch with the message system.
const trxVoteSwitchProduct = mockStakingProductDescriptor({
    ...trxProduct,
    messageSystemFeatures: { ...trxProduct.messageSystemFeatures, vote: Feature.vote.trx },
});

const positionWithUnassignedVotes = (unallocatedVotingPower: string): StakingPosition =>
    mockStakedPosition(trxVoteSwitchProduct.id, HUNDRED_TRX, {
        operations: ['stake', 'unstake', 'vote'],
        details: {
            kind: 'tron-staking',
            frozen: { energy: amount(HUNDRED_TRX), bandwidth: amount('0') },
            delegated: { energy: amount('0'), bandwidth: amount('0') },
            votingPower: amount(HUNDRED_TRX),
            unallocatedVotingPower: amount(unallocatedVotingPower),
            rewardClaimAvailableAt: null,
        },
    });

type RenderParams = {
    position: StakingPosition;
    messageSystem?: MessageSystemState;
    isDiscreetMode?: boolean;
};

const renderBanner = ({ position, messageSystem, isDiscreetMode = false }: RenderParams) => {
    const state = createEarnStakingTableState({
        accounts: [trxAccount],
        descriptors: [...products.filter(({ id }) => id !== trxProduct.id), trxVoteSwitchProduct],
        positions: { [trxAccount.key]: [position] },
        messageSystem,
    });
    const initialState: MockSuiteState = { ...state, discreetMode: { isActive: isDiscreetMode } };
    const report = mock<DesktopAnalyticsDep['analytics']['report']>();
    const { services, extra } = createTestCompositionRoot<
        { services: DesktopAnalyticsDep & GotoThunkDeps['services'] },
        MockSuiteState
    >({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({
            analytics: mockDesktopAnalytics(report),
            suiteRouterHistory: mockSuiteRouterHistory(),
        }),
    });
    const { actions, dispatch } = createMockDispatch({ getState: services.store.getState, extra });

    const { unmount } = renderWithProviders(
        {
            ...services,
            store: { ...services.store, dispatch },
            staking: mockStakingServices(),
            networks: mockNetworksServices(),
        },
        <StakingPositionDetailProvider account={trxAccount} descriptor={trxVoteSwitchProduct}>
            <TronUnassignedVotesBanner />
        </StakingPositionDetailProvider>,
    );

    return { actions, unmount };
};

describe('TronUnassignedVotesBanner', () => {
    it('masks the unused votes in discreet mode, as they tell the voting power', () => {
        const position = positionWithUnassignedVotes(HUNDRED_TRX);
        const { unmount } = renderBanner({ position });
        expect(screen.getByTestId(BANNER)).toHaveTextContent('100');
        unmount();

        renderBanner({ position, isDiscreetMode: true });
        expect(screen.getByTestId(BANNER)).not.toHaveTextContent('100');
    });

    it('holds the vote back while a vote is pending, so it is not sent twice', async () => {
        const { actions } = renderBanner({
            position: {
                ...positionWithUnassignedVotes('40000000'),
                pendingTransactions: [{ txid: 'vote-txid', operation: 'vote' }],
            },
        });

        const voteButton = screen.getByTestId(VOTE_BUTTON);
        expect(voteButton).toBeDisabled();

        await userEvent.hover(voteButton);

        expect(
            await screen.findByText(messages.TR_STAKE_CLAIM_TRANSACTION_PENDING.defaultMessage),
        ).toBeInTheDocument();
        expect(actions).not.toContainEqual(
            expect.objectContaining({ type: gotoThunk.pending.type }),
        );
    });
});
