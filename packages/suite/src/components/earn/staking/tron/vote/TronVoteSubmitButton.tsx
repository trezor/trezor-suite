import { useWatch } from 'react-hook-form';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { useDevice } from '@suite/device';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import {
    selectStakeableStakingProductDescriptorBySymbol,
    useStakingAccess,
} from '@suite-common/earn-staking';
import { getTotalVotes, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Button, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { InfoIcon } from '@trezor/icons';

import { useEarnDeviceStatus } from '#src/hooks/earn/useEarnDeviceStatus';
import { useTronFirmwareUpgradeModal } from '#src/hooks/earn/useTronFirmwareUpgradeModal';
import { useMessageSystemStaking } from '#src/hooks/suite/useMessageSystemStaking';
import { useSelector } from '#src/hooks/suite/useSelector';

import { useTronStakeContext } from '../TronStakeContext';
import {
    getRemainingVotes,
    getVotingDelegationAnalyticsValue,
    parseVoteAllocations,
} from '../utils/voteUtils';

export const TronVoteSubmitButton = () => {
    const { account, form, actions, fees, representatives, deviceKey } = useTronStakeContext();
    const deviceStatus = useEarnDeviceStatus(deviceKey);
    const { device, isLocked } = useDevice(deviceKey);
    const { analytics } = useServices(injectDesktopAnalytics);
    const isDiscoveryRunning = useSelector(state => selectHasRunningDiscovery(state, deviceKey));
    const { isSubmitting, pendingTxid, submitAction } = actions;
    const { control } = form.methods;

    const { openFirmwareModal, firmwareModal } = useTronFirmwareUpgradeModal();

    const { isVotingDisabled, votingMessageContent } = useMessageSystemStaking(account.symbol);

    const productId = useSelector(
        state => selectStakeableStakingProductDescriptorBySymbol(state, account.symbol)?.id ?? null,
    );
    const access = useStakingAccess(productId, account.deviceState);
    const isVoteFirmwareOutdated = access.disabled.vote?.kind === 'firmware';

    const isFeeReady = fees.composedLevels?.normal?.type === 'final';

    const allocations = useWatch({ control, name: 'voteAllocations' });
    const parsedAllocations = parseVoteAllocations(allocations);
    const hasVotesToSubmit = parsedAllocations.some(({ count }) => count > 0);
    const totalVotes = getTotalVotes(account);
    const isOverAllocated = getRemainingVotes({ totalVotes, allocations }) < 0;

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

        submitAction();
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
                        isSubmitting ||
                        isDeviceLocked ||
                        !isFeeReady ||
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
