import { Translation } from '@suite/intl';
import { formatStakingAmount, useStakingPeriods } from '@suite-common/earn-staking';
import { ZERO_STAKING_AMOUNT, getStakingEarningAmount } from '@suite-common/earn-staking-common';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { StepList } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { useCardanoActivationStatus } from './useCardanoActivationStatus';
import { StakingPositionDetailCollapsibleCard } from '../StakingPositionDetailCollapsibleCard';
import { StakingPositionDetailTransactionStep } from '../StakingPositionDetailTransactionStep';
import { useStakingPositionDetail } from '../useStakingPositionDetail';

const TEST_ID = '@earn/staking-position/cardano-pending-card';

// A Cardano delegation covers the whole balance and earns one to two epochs after its
// transaction, so the whole stake waits through the activation.
export const CardanoPendingCard = () => {
    const { account, descriptor, position } = useStakingPositionDetail();

    const activationStatus = useCardanoActivationStatus();
    // The activation runs from one reward period to the entry period, so the range names both;
    // until the product info is cached, the step names no days.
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

    const days =
        entryPeriodDays === null || rewardPeriodDays === null ? null : (
            <Translation
                id="TR_EARN_APPROXIMATE_DAYS_RANGE"
                values={{ minDays: rewardPeriodDays, maxDays: entryPeriodDays }}
            />
        );

    return (
        <StakingPositionDetailCollapsibleCard
            title={<Translation id="TR_EARN_STAKING_DETAIL_TOTAL_STAKE_PENDING" />}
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

                <StepList.Item
                    state={isStakeConfirming ? 'default' : 'active'}
                    title={
                        <>
                            <Translation id="TR_STAKE_ACTIVATION_PERIOD" />
                            {days !== null && <> ({days})</>}
                        </>
                    }
                    data-testid={`${TEST_ID}/activation-step`}
                />

                <StepList.Item
                    state="default"
                    title={<Translation id="TR_EARN_STAKING_DETAIL_STAKED_AND_RECEIVING_REWARDS" />}
                    data-testid={`${TEST_ID}/earning-step`}
                />
            </StepList>
        </StakingPositionDetailCollapsibleCard>
    );
};
