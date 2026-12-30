import { type ReactNode } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { gotoThunk } from '@suite/router';
import { formatStakingAmount, useStakingAccess } from '@suite-common/earn-staking';
import { type StakingPosition, ZERO_STAKING_AMOUNT } from '@suite-common/earn-staking-common';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { Button, Card, Row, TOOLTIP_DELAY_NONE, Text, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';

import { CountdownTimer } from '#src/components/suite/CountdownTimer';
import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';
import { useTronFirmwareUpgradeModal } from '#src/hooks/earn/useTronFirmwareUpgradeModal';
import { useTronRewardsClaimCoolDown } from '#src/hooks/earn/useTronRewardsClaimCoolDown';
import { useSelector } from '#src/hooks/suite/useSelector';

import { StakingPositionAmount } from './StakingPositionAmount';
import {
    type StakingClaimBlockedReason,
    getStakingClaimBlockedReason,
} from './getStakingClaimBlockedReason';
import { getStakingPositionOperationState } from './getStakingPositionOperationState';
import { useStakingPositionDetail } from './useStakingPositionDetail';

// Only Tron claims on a cooldown, whose end the position reports with its details.
const getRewardClaimAvailableAt = (position: StakingPosition | null): number | null =>
    position?.details?.kind === 'tron-staking' ? position.details.rewardClaimAvailableAt : null;

export const StakingPositionDetailClaimCard = () => {
    const { account, descriptor, position } = useStakingPositionDetail();

    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    // Tron claims its voting rewards on its own page; Cardano withdraws its rewards in the claim
    // modal.
    const isTron = descriptor.networkType === 'tron';

    const access = useStakingAccess(descriptor.id);
    const { message: claimMessageContent } = useStakingOperationSwitch(descriptor.id, 'claim');
    const { openFirmwareModal, firmwareModal } = useTronFirmwareUpgradeModal();

    const { isClaimOnCooldown, claimCooldownEndsAt, minClaimMinutes } = useTronRewardsClaimCoolDown(
        getRewardClaimAvailableAt(position),
    );

    const rewardsAmount = formatStakingAmount({
        amount: position?.balances.rewards ?? ZERO_STAKING_AMOUNT,
        networkSymbol: account.symbol,
    });

    const fiatAmount = useSelector(state =>
        selectFiatFromCryptoValue(state, rewardsAmount, account.symbol),
    );

    if (
        position === null ||
        !descriptor.operations.includes('claim') ||
        !isPositiveBalance(rewardsAmount)
    ) {
        return null;
    }

    const claim = getStakingPositionOperationState({ position, access, operation: 'claim' });

    const claimBlockedReason = getStakingClaimBlockedReason({
        position,
        access,
        isClaimOnCooldown,
    });
    const isClaimDisabled = claimBlockedReason !== null;

    const labelTranslationId = isTron
        ? 'TR_EARN_TRON_VOTING_REWARDS'
        : 'TR_EARN_STAKING_DETAIL_STAKING_REWARDS';

    const onClaimClick = () => {
        if (isClaimDisabled) return;

        if (claim.isFirmwareOutdated) {
            openFirmwareModal(isTron ? 'TR_EARN_TRON_CLAIM_TITLE' : 'TR_EARN_CLAIM_REWARDS');

            return;
        }

        if (isTron) {
            dispatch(
                gotoThunk({
                    routeName: 'earn-tron-claim',
                    params: {
                        symbol: account.symbol,
                        accountIndex: account.index,
                        accountType: account.accountType,
                    },
                }),
            );
        } else {
            dispatch(openModal({ type: 'claim', account }));
        }

        analytics.report({
            type: events.stakingClaimEvent.name,
            payload: {
                action: 'continue',
                step: 'staking-position',
                networkSymbol: account.symbol,
            },
        });
    };

    const getClaimTooltipContent = (
        reason: Exclude<StakingClaimBlockedReason, 'cooldown'> | null,
    ): ReactNode => {
        switch (reason) {
            case 'switched-off':
                return claimMessageContent;
            case 'missing-drep':
                return <Translation id="TR_STAKE_DREP_DELEGATION_REQUIRED" />;
            case 'transaction-pending':
                return <Translation id="TR_STAKE_CLAIM_TRANSACTION_PENDING" />;
            case 'not-offered':
            case null:
                return null;
            default:
                return exhaustive(reason);
        }
    };

    const claimButtonTooltipProps =
        claimBlockedReason === 'cooldown'
            ? ({
                  tooltipMaxWidth: 220,
                  content: claimCooldownEndsAt !== null && (
                      <CountdownTimer
                          deadline={claimCooldownEndsAt}
                          message="TR_EARN_TRON_CLAIM_COOLDOWN"
                          minUnit="minute"
                          minUnitValue={minClaimMinutes}
                          unitDisplay="narrow"
                      />
                  ),
                  placement: 'top',
                  cursor: 'not-allowed',
                  delayShow: TOOLTIP_DELAY_NONE,
              } as const)
            : ({ content: getClaimTooltipContent(claimBlockedReason) } as const);

    return (
        <>
            {firmwareModal}

            <Card paddingType="none" data-testid="@earn/staking-position/claim-card">
                <Row
                    justifyContent="space-between"
                    alignItems="center"
                    height={56}
                    padding={{ horizontal: 20, vertical: 12 }}
                >
                    <Text typographyStyle="body-sm-strong">
                        <Translation id={labelTranslationId} />
                    </Text>

                    <Row alignItems="center" gap={16}>
                        <StakingPositionAmount
                            data-testid="@earn/staking-position/claim-card/amount"
                            cryptoAmount={rewardsAmount}
                            fiatAmount={fiatAmount}
                            symbol={account.symbol}
                        />

                        <Tooltip {...claimButtonTooltipProps}>
                            <Button
                                intent="neutral"
                                priority="secondary"
                                size="small"
                                onClick={onClaimClick}
                                isDisabled={isClaimDisabled}
                                data-testid="@earn/staking-position/claim-card/button"
                            >
                                <Translation id="TR_STAKE_CLAIM" />
                            </Button>
                        </Tooltip>
                    </Row>
                </Row>
            </Card>
        </>
    );
};
