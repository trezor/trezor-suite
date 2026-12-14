import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import {
    formatStakingAmount,
    getStakingPositionDetails,
    useStakingAccess,
} from '@suite-common/earn-staking';
import { hasPendingStakingOperation } from '@suite-common/earn-staking-common';
import { Banner, Button, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { WarningIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { DiscreetTranslation } from '#src/components/suite/DiscreetTranslation';
import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';
import { useTronFirmwareUpgradeModal } from '#src/hooks/earn/useTronFirmwareUpgradeModal';

import { getStakingPositionOperationState } from '../getStakingPositionOperationState';
import { useStakingPositionDetail } from '../useStakingPositionDetail';

export const TronUnassignedVotesBanner = () => {
    const { account, descriptor, position } = useStakingPositionDetail();
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    const tronStakingDetails = getStakingPositionDetails(position, 'tron-staking');

    const access = useStakingAccess(descriptor.id, account.deviceState);
    const { message: voteMessageContent } = useStakingOperationSwitch(descriptor.id, 'vote');
    const { openFirmwareModal, firmwareModal } = useTronFirmwareUpgradeModal();

    // The votes stay unassigned until a vote confirms and the account syncs, so a pending vote
    // holds the button back rather than invite a second one. A vote the platform does not offer
    // leaves the banner without a button, as the legacy dashboard left out its vote button.
    const vote = getStakingPositionOperationState({ position, access, operation: 'vote' });
    const isVoteOffered = vote.availability !== 'unavailable';
    const isVotePending = position !== null && hasPendingStakingOperation(position, 'vote');
    const isVoteDisabled = vote.isDisabled || isVotePending;

    const onVoteClick = () => {
        if (isVoteDisabled) return;

        if (vote.isFirmwareOutdated) {
            openFirmwareModal('TR_EARN_TRON_VOTE');

            return;
        }

        dispatch(
            gotoThunk({
                routeName: 'earn-tron-vote',
                params: {
                    symbol: account.symbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                },
            }),
        );

        analytics.report({
            type: events.stakingUpdateProviderEvent.name,
            payload: {
                action: 'continue',
                step: 'staking-position',
                networkSymbol: account.symbol,
            },
        });
    };

    if (tronStakingDetails === null) {
        return null;
    }

    const unassignedVotesCount = formatStakingAmount({
        amount: tronStakingDetails.unallocatedVotingPower,
        networkSymbol: descriptor.networkSymbol,
    });

    const hasUnassignedVotes = new BigNumber(unassignedVotesCount).gt(0);

    const voteTooltipContent =
        voteMessageContent ??
        (isVotePending ? <Translation id="TR_STAKE_CLAIM_TRANSACTION_PENDING" /> : null);

    if (!hasUnassignedVotes) {
        return null;
    }

    return (
        <>
            {firmwareModal}

            <Banner
                intent="warning"
                icon={WarningIcon}
                data-testid="@earn/staking-position/tron-unassigned-votes-banner"
                description={
                    <DiscreetTranslation
                        id="TR_EARN_STAKING_DETAIL_TRON_UNASSIGNED_VOTES_BANNER"
                        values={{ count: unassignedVotesCount }}
                    />
                }
                rightContent={
                    isVoteOffered && (
                        <Tooltip content={voteTooltipContent}>
                            <Button
                                intent="warning"
                                size="small"
                                onClick={onVoteClick}
                                isDisabled={isVoteDisabled}
                                data-testid="@earn/staking-position/tron-unassigned-votes-banner/vote-button"
                            >
                                <Translation id="TR_EARN_STAKING_DETAIL_TRON_UNASSIGNED_VOTES_BANNER_VOTE" />
                            </Button>
                        </Tooltip>
                    )
                }
            />
        </>
    );
};
