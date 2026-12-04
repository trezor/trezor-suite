import { events, injectDesktopAnalytics } from '@suite/analytics';
import { openModal } from '@suite/modal';
import {
    getStakingPositionDetails,
    isStakingOperationAvailable,
    useStakingAccess,
} from '@suite-common/earn-staking';
import { type CardanoVote, hasPendingStakingOperation } from '@suite-common/earn-staking-common';
import { stakeActions } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';

import { useStakingPositionDetail } from '../useStakingPositionDetail';

export type CardanoVotingDelegation = {
    /** The vote the delegated DRep stands for; null without one. */
    vote: CardanoVote | null;
    isChangeAvailable: boolean;
    votingMessageContent: string | null;
    openChangeDelegateModal: () => void;
};

export const useCardanoVotingDelegation = (): CardanoVotingDelegation => {
    const { account, descriptor, position } = useStakingPositionDetail();
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    const access = useStakingAccess(descriptor.id);
    const { message: votingMessageContent } = useStakingOperationSwitch(descriptor.id, 'vote');

    const vote = getStakingPositionDetails(position, 'cardano-delegation')?.vote ?? null;

    // A pending transaction locks the change until it confirms, as the legacy dashboard does.
    const isChangeAvailable =
        position !== null &&
        isStakingOperationAvailable({ position, access, operation: 'vote' }) &&
        !hasPendingStakingOperation(position);

    const openChangeDelegateModal = () => {
        if (!isChangeAvailable) return;

        // The change-delegate form starts from the account's current DRep until the write side
        // moves onto the engine.
        dispatch(
            stakeActions.setAccountVotingDelegation({
                accountKey: account.key,
                option: { type: 'current' },
            }),
        );
        dispatch(openModal({ type: 'change-delegate', account }));

        analytics.report({
            type: events.stakingChangeDelegateEvent.name,
            payload: {
                action: 'continue',
                step: 'staking-dashboard',
                networkSymbol: account.symbol,
            },
        });
    };

    return { vote, isChangeAvailable, votingMessageContent, openChangeDelegateModal };
};
