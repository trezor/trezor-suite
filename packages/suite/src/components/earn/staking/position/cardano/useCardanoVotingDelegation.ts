import { events, injectDesktopAnalytics } from '@suite/analytics';
import { openModal } from '@suite/modal';
import {
    getStakingPositionDetails,
    isStakingOperationAvailable,
    useStakingAccess,
} from '@suite-common/earn-staking';
import { hasPendingStakingOperation } from '@suite-common/earn-staking-common';
import {
    type VotingDelegationOption,
    getCardanoDrepId,
    getCardanoVotingOption,
    stakeActions,
} from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';

import { useStakingPositionDetail } from '../useStakingPositionDetail';

export type CardanoVotingDelegation = {
    /** The account's DRep as the backend reports it; undefined without one. */
    votingOption: VotingDelegationOption | undefined;
    isChangeAvailable: boolean;
    votingMessageContent: string | null;
    openChangeDelegateModal: () => void;
};

export const useCardanoVotingDelegation = (): CardanoVotingDelegation => {
    const { account, descriptor, position } = useStakingPositionDetail();
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    const access = useStakingAccess(descriptor.id);
    const { message: votingMessageContent } = useStakingOperationSwitch(descriptor.id, 'vote');

    // The position carries the DRep as the backend reports it, and its canonical id tells the option.
    const drep = getStakingPositionDetails(position, 'cardano-delegation')?.drep ?? null;

    const votingOption = getCardanoVotingOption(
        drep === null ? null : getCardanoDrepId({ drepId: drep.id, hasScript: drep.hasScript }),
    );

    // A pending transaction locks the change until it confirms, as the legacy dashboard does.
    const isChangeAvailable =
        position !== null &&
        isStakingOperationAvailable({ position, access, operation: 'vote' }) &&
        !hasPendingStakingOperation(position);

    const openChangeDelegateModal = () => {
        if (!isChangeAvailable) return;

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

    return { votingOption, isChangeAvailable, votingMessageContent, openChangeDelegateModal };
};
