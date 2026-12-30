import { useWatch } from 'react-hook-form';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { useDevice } from '@suite/device';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import {
    selectStakeableStakingProductDescriptorBySymbol,
    useStakingAccess,
} from '@suite-common/earn-staking';
import { TRON_MAX_VOTED_REPRESENTATIVES } from '@suite-common/earn-staking-common';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Button, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { InfoIcon } from '@trezor/icons';

import { useEarnDeviceStatus } from '#src/hooks/earn/useEarnDeviceStatus';
import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';
import { useTronFirmwareUpgradeModal } from '#src/hooks/earn/useTronFirmwareUpgradeModal';
import { useSelector } from '#src/hooks/suite/useSelector';

import { useTronStakeContext } from '../TronStakeContext';
import {
    getRemainingVotes,
    getTotalVotes,
    getVotingDelegationAnalyticsValue,
    hasTooManyRepresentatives,
    parseVoteAllocations,
} from '../utils/voteUtils';

export const TronVoteSubmitButton = () => {
    const deviceStatus = useEarnDeviceStatus();
    const { device, isLocked } = useDevice();
    const { analytics } = useServices(injectDesktopAnalytics);
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);
    const { account, form, actions, representatives } = useTronStakeContext();
    const { canSubmit, isSubmitting, pendingTxid, submitAction } = actions;
    const { control } = form.methods;

    const { openFirmwareModal, firmwareModal } = useTronFirmwareUpgradeModal();

    const { isDisabled: isVotingDisabled, message: votingMessageContent } =
        useStakingOperationSwitch(actions.productId, 'vote');

    const productId = useSelector(
        state => selectStakeableStakingProductDescriptorBySymbol(state, account.symbol)?.id ?? null,
    );
    const access = useStakingAccess(productId);
    const isVoteFirmwareOutdated = access.disabled.vote?.kind === 'firmware';

    const allocations = useWatch({ control, name: 'voteAllocations' });
    const parsedAllocations = parseVoteAllocations(allocations);
    const hasVotesToSubmit = parsedAllocations.some(({ count }) => count > 0);
    const totalVotes = getTotalVotes(account);
    const isOverAllocated = getRemainingVotes({ totalVotes, allocations }) < 0;
    const isOverRepresentativeLimit = hasTooManyRepresentatives(parsedAllocations);

    const getAllocationTooltipContent = () => {
        if (!hasVotesToSubmit) {
            return <Translation id="TR_EARN_TRON_ASSIGN_AT_LEAST_ONE_VOTE" />;
        }

        if (isOverAllocated) {
            return (
                <Translation
                    id="TR_EARN_TRON_VOTES_EXCEED_TOTAL"
                    values={{ total: <HiddenPlaceholder value={totalVotes} /> }}
                />
            );
        }

        if (isOverRepresentativeLimit) {
            return (
                <Translation
                    id="TR_EARN_TRON_TOO_MANY_REPRESENTATIVES"
                    values={{ count: TRON_MAX_VOTED_REPRESENTATIVES }}
                />
            );
        }

        return undefined;
    };

    const tooltipContent = isVotingDisabled
        ? votingMessageContent
        : (getAllocationTooltipContent() ?? votingMessageContent);

    const isDeviceLocked = !!device?.connected && !!device?.available && isLocked();

    const handleClick = () => {
        if (isVotingDisabled) {
            return;
        }

        if (isVoteFirmwareOutdated) {
            openFirmwareModal('TR_EARN_TRON_VOTE');

            return;
        }

        analytics.report({
            type: events.stakingUpdateProviderEvent.name,
            payload: {
                action: 'continue',
                deviceStatus,
                step: 'stake-form-modal',
                networkSymbol: account.symbol,
                votingDelegation: getVotingDelegationAnalyticsValue(
                    parsedAllocations,
                    representatives.data,
                ),
            },
        });

        void submitAction();
    };

    return (
        <>
            {firmwareModal}

            <Tooltip content={tooltipContent}>
                <Button
                    iconLeft={tooltipContent ? InfoIcon : undefined}
                    size="large"
                    width="100%"
                    onClick={handleClick}
                    data-testid="@staking/tron-vote/continue-button"
                    isDisabled={
                        isVotingDisabled ||
                        !hasVotesToSubmit ||
                        isOverAllocated ||
                        isOverRepresentativeLimit ||
                        isSubmitting ||
                        isDeviceLocked ||
                        !canSubmit ||
                        !!pendingTxid
                    }
                    isLoading={isSubmitting || isDiscoveryRunning}
                >
                    <Translation id="TR_CONTINUE" />
                </Button>
            </Tooltip>
        </>
    );
};
