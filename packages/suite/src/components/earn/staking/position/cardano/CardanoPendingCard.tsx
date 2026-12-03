import { Translation } from '@suite/intl';
import { formatStakingAmount } from '@suite-common/earn-staking';
import { ZERO_STAKING_AMOUNT, getStakingEarningAmount } from '@suite-common/earn-staking-common';
import {
    CARDANO_ACTIVATION_PERIOD_MAX_DAYS,
    CARDANO_ACTIVATION_PERIOD_MIN_DAYS,
} from '@suite-common/wallet-constants';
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
    const { account, position } = useStakingPositionDetail();

    const activationStatus = useCardanoActivationStatus();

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
                            <Translation id="TR_STAKE_ACTIVATION_PERIOD" /> (
                            <Translation
                                id="TR_EARN_APPROXIMATE_DAYS_RANGE"
                                values={{
                                    minDays: CARDANO_ACTIVATION_PERIOD_MIN_DAYS,
                                    maxDays: CARDANO_ACTIVATION_PERIOD_MAX_DAYS,
                                }}
                            />
                            )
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
