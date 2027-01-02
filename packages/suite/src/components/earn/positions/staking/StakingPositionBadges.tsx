import { Translation } from '@suite/intl';
import { selectIsRegionRestricted } from '@suite/regions';
import { getStakingPositionDetails, getStakingPositionNotice } from '@suite-common/earn-staking';
import {
    type StakingPosition,
    type StakingProductDescriptor,
    type StakingRateKind,
    getStakingEarningAmount,
} from '@suite-common/earn-staking-common';
import { type AccountKey } from '@suite-common/wallet-types';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { Badge } from '@trezor/components';
import { InfoIcon, WarningIcon } from '@trezor/icons';
import { BigNumber } from '@trezor/utils';

import { EarnRateBadge } from '#src/components/earn/positions/EarnRateBadge';
import { DiscreetTranslation } from '#src/components/suite/DiscreetTranslation';
import { useFormatApy } from '#src/hooks/earn/useFormatApy';
import { useSelector } from '#src/hooks/suite/useSelector';

type StakingPositionBadgesProps = {
    accountKey: AccountKey;
    position: StakingPosition;
    descriptor: StakingProductDescriptor;
    rate?: number | null;
    rateKind?: StakingRateKind;
};

export const StakingPositionBadges = ({
    accountKey,
    position,
    descriptor,
    rate,
    rateKind,
}: StakingPositionBadgesProps) => {
    const formatApyValue = useFormatApy();
    const isRegionRestricted = useSelector(selectIsRegionRestricted);

    const { balances } = position;

    // The badges describe the position they are given, not the account's first counted one.
    const notice = getStakingPositionNotice({ accountKey, position, descriptor });
    const tronStaking = getStakingPositionDetails(position, 'tron-staking');

    const rateBadge =
        rate !== undefined && rateKind !== undefined ? (
            <EarnRateBadge rateKind={rateKind} rate={rate} />
        ) : null;

    const isEarning = isPositiveBalance(getStakingEarningAmount(balances));

    if (!isEarning && isPositiveBalance(balances.withdrawable)) {
        return (
            <Badge size="small" intent="brand">
                <Translation id="TR_EARN_READY_TO_WITHDRAW" />
            </Badge>
        );
    }

    if (!isEarning && isPositiveBalance(balances.unstaking)) {
        return (
            <Badge size="small" intent="info">
                <Translation id="TR_STAKE_UNSTAKING" />
            </Badge>
        );
    }

    if (isRegionRestricted) return null;

    if (notice?.kind === 'outdated-provider') {
        return (
            <Badge size="small" intent="warning" iconLeft={WarningIcon}>
                <Translation id="TR_STAKING_REWARDS_REDUCED" />
            </Badge>
        );
    }

    if (notice?.kind === 'no-stake-pool') {
        return (
            <Badge size="small" intent="info" iconLeft={InfoIcon}>
                <Translation id="TR_STAKING_REWARDS_REDUCED" />
            </Badge>
        );
    }

    if (notice?.kind === 'external-provider') {
        return (
            <Badge size="small" intent="info" iconLeft={InfoIcon}>
                <Translation id="TR_STAKING_EXTERNAL_POOL" />
            </Badge>
        );
    }

    if (notice?.kind === 'votes-left') {
        const hasAssignedVotes =
            tronStaking !== null &&
            new BigNumber(tronStaking.votingPower).gt(tronStaking.unallocatedVotingPower);

        if (!hasAssignedVotes) {
            return (
                <Badge size="small" intent="warning" iconLeft={WarningIcon}>
                    <Translation id="TR_EARN_TRON_NO_VOTES_BADGE" />
                </Badge>
            );
        }

        return (
            <>
                {typeof rate === 'number' ? (
                    <Badge size="small" intent="brand">
                        <Translation
                            id="TR_EARN_TRON_APR_ON_ASSIGNED_VOTES_BADGE"
                            values={{ apr: formatApyValue(rate) }}
                        />
                    </Badge>
                ) : (
                    rateBadge
                )}

                <Badge size="small" intent="info" iconLeft={InfoIcon}>
                    <DiscreetTranslation
                        id="TR_EARN_TRON_VOTES_LEFT_BADGE"
                        values={{ count: notice.count }}
                    />
                </Badge>
            </>
        );
    }

    return rateBadge;
};
