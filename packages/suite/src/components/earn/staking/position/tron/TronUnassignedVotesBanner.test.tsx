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
    messageSystemWithStakeOff,
    mockAccount,
    mockStakedPosition,
    products,
    trxProduct,
} from '../../../dashboard/staking/earnStakingTableTestState';
import { StakingPositionDetailProvider } from '../useStakingPositionDetail';

const BANNER = '@earn/staking-position/tron-unassigned-votes-banner';
const VOTE_BUTTON = '@earn/staking-position/tron-unassigned-votes-banner/vote-button';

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
};

const renderBanner = ({ position, messageSystem }: RenderParams) => {
    const initialState: MockSuiteState = createEarnStakingTableState({
        accounts: [trxAccount],
        descriptors: [...products.filter(({ id }) => id !== trxProduct.id), trxVoteSwitchProduct],
        positions: { [trxAccount.key]: [position] },
        messageSystem,
    });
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

    renderWithProviders(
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

    return { actions };
};

describe('TronUnassignedVotesBanner', () => {
    it('sends the votes left to assign to the vote page', async () => {
        const { actions } = renderBanner({ position: positionWithUnassignedVotes('40000000') });

        const voteButton = screen.getByTestId(VOTE_BUTTON);
        expect(voteButton).toBeEnabled();

        await userEvent.click(voteButton);

        expect(actions).toContainEqual(
            expect.objectContaining({
                type: gotoThunk.pending.type,
                meta: expect.objectContaining({
                    arg: expect.objectContaining({ routeName: 'earn-tron-vote' }),
                }),
            }),
        );
    });

    it('turns the vote off with its reason while voting is switched off remotely', async () => {
        renderBanner({
            position: positionWithUnassignedVotes('40000000'),
            messageSystem: messageSystemWithStakeOff(Feature.vote.trx),
        });

        const voteButton = screen.getByTestId(VOTE_BUTTON);
        expect(voteButton).toBeDisabled();

        await userEvent.hover(voteButton);

        expect(await screen.findByText('Staking is off')).toBeInTheDocument();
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

    it('tells of the votes left without a vote button where the position offers no vote', () => {
        renderBanner({
            position: {
                ...positionWithUnassignedVotes('40000000'),
                operations: ['stake', 'unstake'],
            },
        });

        expect(screen.getByTestId(BANNER)).toBeInTheDocument();
        expect(screen.queryByTestId(VOTE_BUTTON)).not.toBeInTheDocument();
    });

    it('renders nothing once every vote is assigned', () => {
        renderBanner({ position: positionWithUnassignedVotes('0') });

        expect(screen.queryByTestId(BANNER)).not.toBeInTheDocument();
    });
});
