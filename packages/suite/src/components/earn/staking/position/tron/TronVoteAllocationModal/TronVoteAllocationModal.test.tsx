import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { messages } from '@suite/intl';
import { type StakingPositionTransaction } from '@suite-common/earn-staking-common';
import { type VersionArray } from '@trezor/utils';

import { TronVoteAllocationModal } from './TronVoteAllocationModal';
import {
    TRON_DETAILS,
    ZERO_BALANCES,
    amount,
    createStakingTestState,
    mockPosition,
    renderStakingTestComponent,
    trxAccount,
    trxProduct,
} from '../../../stakingTestState';
import { StakingPositionDetailProvider } from '../../useStakingPositionDetail';

const DIALOG = '@modal/tron-vote-allocation';
const VOTE_BUTTON = '@modal/tron-vote-allocation/vote-button';
const CHANGE_VOTES_BUTTON = '@modal/tron-vote-allocation/change-votes-button';

const firmwarePromptHeading = () =>
    screen.queryByText(messages.TR_TURN_ON_SECURE_SYNC_FW_UPDATE_MODAL_HEADING.defaultMessage);

type RenderParams = {
    firmware?: VersionArray;
    pendingTransactions?: StakingPositionTransaction[];
};

// 40 of 100 votes go to one representative, so the dialog offers both to vote and to change votes.
const renderDialog = ({ firmware, pendingTransactions = [] }: RenderParams = {}) => {
    const onClose = jest.fn();

    renderStakingTestComponent(
        <StakingPositionDetailProvider account={trxAccount} descriptor={trxProduct}>
            <TronVoteAllocationModal onClose={onClose} />
        </StakingPositionDetailProvider>,
        {
            state: createStakingTestState({
                accounts: [trxAccount],
                positions: {
                    [trxAccount.key]: [
                        mockPosition(trxProduct.id, {
                            balances: { ...ZERO_BALANCES, staked: amount('100000000') },
                            operations: ['stake', 'unstake', 'vote'],
                            targets: [
                                {
                                    address: 'representative',
                                    providerId: trxProduct.providerId,
                                    amount: amount('40000000'),
                                },
                            ],
                            pendingTransactions,
                            details: {
                                ...TRON_DETAILS,
                                votingPower: amount('100000000'),
                                unallocatedVotingPower: amount('60000000'),
                            },
                        }),
                    ],
                },
                firmware,
            }),
        },
    );

    return { onClose };
};

describe('TronVoteAllocationModal', () => {
    it('closes on Escape', async () => {
        const { onClose } = renderDialog();

        await userEvent.keyboard('{Escape}');

        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('stays open while Escape closes the firmware prompt it opened', async () => {
        const { onClose } = renderDialog({ firmware: [2, 12, 1] });

        await userEvent.click(screen.getByTestId(VOTE_BUTTON));
        expect(firmwarePromptHeading()).toBeInTheDocument();

        await userEvent.keyboard('{Escape}');

        expect(firmwarePromptHeading()).not.toBeInTheDocument();
        expect(screen.getByTestId(DIALOG)).toBeInTheDocument();
        expect(onClose).not.toHaveBeenCalled();
    });

    it('holds both votes back while a vote is pending, so it is not sent twice', async () => {
        renderDialog({ pendingTransactions: [{ txid: 'vote-txid', operation: 'vote' }] });

        expect(screen.getByTestId(VOTE_BUTTON)).toBeDisabled();
        expect(screen.getByTestId(CHANGE_VOTES_BUTTON)).toBeDisabled();

        await userEvent.hover(screen.getByTestId(VOTE_BUTTON));

        expect(
            await screen.findByText(messages.TR_STAKE_CLAIM_TRANSACTION_PENDING.defaultMessage),
        ).toBeInTheDocument();
    });

    it('offers both votes while no vote is pending', () => {
        renderDialog();

        expect(screen.getByTestId(VOTE_BUTTON)).toBeEnabled();
        expect(screen.getByTestId(CHANGE_VOTES_BUTTON)).toBeEnabled();
    });
});
