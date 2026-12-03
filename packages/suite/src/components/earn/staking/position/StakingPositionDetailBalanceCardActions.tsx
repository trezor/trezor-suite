import { type ReactNode } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { gotoThunk } from '@suite/router';
import { useStakingAccess } from '@suite-common/earn-staking';
import {
    hasPendingStakingOperation,
    hasStakingPositionWarning,
} from '@suite-common/earn-staking-common';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';
import { useTronFirmwareUpgradeModal } from '#src/hooks/earn/useTronFirmwareUpgradeModal';

import { StakingPositionDetailBuyButton } from './StakingPositionDetailBuyButton';
import { StakingPositionDetailStakeButton } from './StakingPositionDetailStakeButton';
import { StakingPositionDetailUnstakeButton } from './StakingPositionDetailUnstakeButton';
import { CardanoChangeProviderButton } from './cardano/CardanoChangeProviderButton';
import { CardanoProviderNotice } from './cardano/CardanoProviderNotice';
import { useCardanoProviderUpdate } from './cardano/useCardanoProviderUpdate';
import { getStakingPositionOperationState } from './getStakingPositionOperationState';
import { useStakingPositionDetail } from './useStakingPositionDetail';
import { useStakingPositionStake } from './useStakingPositionStake';
import { EarnPositionBalanceCardActions } from '../../common/position/EarnPositionBalanceCardActions';

export const StakingPositionDetailBalanceCardActions = () => {
    const { account, descriptor, position } = useStakingPositionDetail();
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    const access = useStakingAccess(descriptor.id);
    const { message: unstakeMessageContent } = useStakingOperationSwitch(descriptor.id, 'unstake');
    const { openFirmwareModal, firmwareModal } = useTronFirmwareUpgradeModal();

    const {
        hasStaked,
        isStakeDisabled,
        stakeTooltipContent,
        onStakeClick,
        isBuyOffered,
        onBuyClick,
    } = useStakingPositionStake({ openFirmwareModal });

    const isCardano = descriptor.networkType === 'cardano';
    const providerUpdate = useCardanoProviderUpdate();
    const isTron = descriptor.networkType === 'tron';

    const unstake = getStakingPositionOperationState({ position, access, operation: 'unstake' });
    const unstakeAvailability = unstake.availability;
    const isUnstakeDisabled = !hasStaked || unstake.isDisabled;

    const onUnstakeClick = () => {
        if (isUnstakeDisabled) return;

        if (unstake.isFirmwareOutdated) {
            openFirmwareModal('TR_EARN_TRON_UNSTAKE_TITLE');

            return;
        }

        if (isTron) {
            dispatch(
                gotoThunk({
                    routeName: 'earn-tron-unstake',
                    params: {
                        symbol: account.symbol,
                        accountIndex: account.index,
                        accountType: account.accountType,
                    },
                }),
            );
        } else {
            dispatch(openModal({ type: 'unstake', accountKey: account.key }));
        }

        analytics.report({
            type: events.stakingUnstakeEvent.name,
            payload: {
                action: 'continue',
                step: 'staking-dashboard',
                networkSymbol: account.symbol,
            },
        });
    };

    // A disabled unstake says why: the switch, nothing staked, the missing DRep, or the transaction
    // that withholds it.
    const getUnstakeTooltipContent = (): ReactNode => {
        if (unstakeAvailability === 'withheld') {
            return unstakeMessageContent;
        }

        if (!hasStaked) {
            return <Translation id="TR_EARN_STAKING_DETAIL_NOTHING_TO_UNSTAKE" />;
        }

        if (position === null || unstakeAvailability !== 'unavailable') {
            return null;
        }

        if (hasStakingPositionWarning(position, 'missing-drep')) {
            return <Translation id="TR_STAKE_DREP_DELEGATION_REQUIRED" />;
        }

        if (hasPendingStakingOperation(position)) {
            return <Translation id="TR_STAKE_CLAIM_TRANSACTION_PENDING" />;
        }

        return null;
    };

    const unstakeTooltipContent = getUnstakeTooltipContent();

    if (isCardano) {
        // A delegation that should move to the offered provider changes it in place of a stake,
        // with the notice that tells why above the buttons.
        if (providerUpdate.kind !== null) {
            return (
                <>
                    {firmwareModal}

                    <CardanoProviderNotice />

                    <EarnPositionBalanceCardActions>
                        <CardanoChangeProviderButton />

                        <StakingPositionDetailUnstakeButton
                            isDisabled={isUnstakeDisabled}
                            tooltipContent={unstakeTooltipContent}
                            onClick={onUnstakeClick}
                            width="100%"
                        />
                    </EarnPositionBalanceCardActions>
                </>
            );
        }

        return (
            <>
                {firmwareModal}

                {position === null && isBuyOffered && (
                    <StakingPositionDetailBuyButton onClick={onBuyClick} />
                )}

                {position === null && !isBuyOffered && (
                    <StakingPositionDetailStakeButton
                        hasStaked={hasStaked}
                        isDisabled={isStakeDisabled}
                        tooltipContent={stakeTooltipContent}
                        onClick={onStakeClick}
                    />
                )}

                {position !== null && (
                    <StakingPositionDetailUnstakeButton
                        isDisabled={isUnstakeDisabled}
                        tooltipContent={unstakeTooltipContent}
                        onClick={onUnstakeClick}
                    />
                )}
            </>
        );
    }

    return (
        <>
            {firmwareModal}

            <EarnPositionBalanceCardActions>
                {isBuyOffered ? (
                    <StakingPositionDetailBuyButton onClick={onBuyClick} width="100%" />
                ) : (
                    <StakingPositionDetailStakeButton
                        hasStaked={hasStaked}
                        isDisabled={isStakeDisabled}
                        tooltipContent={stakeTooltipContent}
                        onClick={onStakeClick}
                        width="100%"
                    />
                )}

                <StakingPositionDetailUnstakeButton
                    isDisabled={isUnstakeDisabled}
                    tooltipContent={unstakeTooltipContent}
                    onClick={onUnstakeClick}
                    width="100%"
                />
            </EarnPositionBalanceCardActions>
        </>
    );
};
