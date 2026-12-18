import { Translation } from '@suite/intl';
import { formatStakingAmount, useStakingPeriods } from '@suite-common/earn-staking';
import { ZERO_STAKING_AMOUNT, getStakingEarningAmount } from '@suite-common/earn-staking-common';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { StepList, Text } from '@trezor/components';
import { ClockIcon } from '@trezor/icons';

import { useSelector } from '#src/hooks/suite/useSelector';

import {
    useCardanoActivationStatus,
    useCardanoFirstRewardDays,
} from './useCardanoActivationStatus';
import { StakingPositionDetailCollapsibleCard } from '../StakingPositionDetailCollapsibleCard';
import { StakingPositionDetailTransactionStep } from '../StakingPositionDetailTransactionStep';
import { useStakingPositionDetail } from '../useStakingPositionDetail';

const TEST_ID = '@earn/staking-position/cardano-pending-card';

type DaysAfterDelegationProps = {
    minDays: number;
    maxDays: number;
};

const DaysAfterDelegation = ({ minDays, maxDays }: DaysAfterDelegationProps) => (
    <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
        <Translation
            id="TR_EARN_STAKING_DETAIL_USUALLY_DAYS_AFTER_DELEGATION"
            values={{ minDays, maxDays }}
        />
    </Text>
);

// A Cardano delegation covers the whole balance. It activates one to two epochs after its
// transaction and pays its first reward two epochs later, so the card follows it to that reward:
// the step it waits on has a clock, a step still to come a hollow dot.
export const CardanoPendingCard = () => {
    const { account, descriptor, position } = useStakingPositionDetail();

    const activationStatus = useCardanoActivationStatus();
    const firstRewardDays = useCardanoFirstRewardDays();
    // The activation runs from one reward period to the entry period; until the product info is
    // cached, the steps name no days.
    const { entryPeriodDays, rewardPeriodDays } = useStakingPeriods(descriptor.id);

    const pendingAmount = formatStakingAmount({
        amount:
            position === null ? ZERO_STAKING_AMOUNT : getStakingEarningAmount(position.balances),
        networkSymbol: account.symbol,
    });

    const fiatAmount = useSelector(state =>
        selectFiatFromCryptoValue(state, pendingAmount, account.symbol),
    );

    if (activationStatus === null) {
        return null;
    }

    const isStakeConfirming = activationStatus === 'confirming';
    const isAwaitingFirstReward = activationStatus === 'awaiting-first-reward';

    return (
        <StakingPositionDetailCollapsibleCard
            title={
                <Translation
                    id={
                        isAwaitingFirstReward
                            ? 'TR_EARN_STAKING_DETAIL_AWAITING_FIRST_REWARD'
                            : 'TR_EARN_STAKING_DETAIL_DELEGATION_ACTIVATING'
                    }
                />
            }
            cryptoAmount={isPositiveBalance(pendingAmount) ? pendingAmount : null}
            fiatAmount={fiatAmount}
            symbol={account.symbol}
            data-testid={TEST_ID}
        >
            <StepList
                gap={16}
                bulletSize="small"
                lineWidth={1}
                margin={{ horizontal: 20, vertical: 16 }}
                data-testid={`${TEST_ID}/steps`}
            >
                <StakingPositionDetailTransactionStep
                    isConfirming={isStakeConfirming}
                    data-testid={`${TEST_ID}/transaction-step`}
                />

                {isAwaitingFirstReward ? (
                    <StepList.Item
                        state="done"
                        title={<Translation id="TR_EARN_STAKING_DETAIL_STAKE_ACTIVATED" />}
                        data-testid={`${TEST_ID}/activation-step`}
                    />
                ) : (
                    <StepList.Item
                        state={isStakeConfirming ? 'pending' : 'default'}
                        icon={isStakeConfirming ? undefined : ClockIcon}
                        title={<Translation id="TR_EARN_STAKING_DETAIL_ACTIVATING_STAKE" />}
                        data-testid={`${TEST_ID}/activation-step`}
                    >
                        {entryPeriodDays !== null && rewardPeriodDays !== null && (
                            <DaysAfterDelegation
                                minDays={rewardPeriodDays}
                                maxDays={entryPeriodDays}
                            />
                        )}
                    </StepList.Item>
                )}

                <StepList.Item
                    state={isAwaitingFirstReward ? 'default' : 'pending'}
                    icon={isAwaitingFirstReward ? ClockIcon : undefined}
                    title={<Translation id="TR_EARN_STAKING_DETAIL_FIRST_REWARD" />}
                    data-testid={`${TEST_ID}/earning-step`}
                >
                    {firstRewardDays !== null && <DaysAfterDelegation {...firstRewardDays} />}
                </StepList.Item>
            </StepList>
        </StakingPositionDetailCollapsibleCard>
    );
};
