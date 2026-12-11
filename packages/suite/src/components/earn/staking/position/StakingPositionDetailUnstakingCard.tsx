import { Translation } from '@suite/intl';
import {
    formatStakingAmount,
    useStakingDaysUntil,
    useStakingPeriods,
} from '@suite-common/earn-staking';
import { ZERO_STAKING_AMOUNT, hasPendingStakingOperation } from '@suite-common/earn-staking-common';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { StepList } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { StakingPositionDetailCollapsibleCard } from './StakingPositionDetailCollapsibleCard';
import { StakingPositionDetailTransactionStep } from './StakingPositionDetailTransactionStep';
import { useStakingPositionDetail } from './useStakingPositionDetail';

const TEST_ID = '@earn/staking-position/unstaking-card';

// Ethereum and Solana unstake as one amount that leaves the stake over an exit period and then
// becomes claimable. Tron lists its unfreeze batches and Lido its withdrawal requests in their own
// cards, and Cardano, which returns the stake in the unstake transaction itself, has one for that
// transaction.
export const StakingPositionDetailUnstakingCard = () => {
    const { account, descriptor, position } = useStakingPositionDetail();

    const { exitPeriodDays } = useStakingPeriods(descriptor.id);
    const daysUntilUnlock = useStakingDaysUntil(position?.unlocks[0]?.availableAt ?? null);

    const unstakingAmount = formatStakingAmount({
        amount: position?.balances.unstaking ?? ZERO_STAKING_AMOUNT,
        networkSymbol: account.symbol,
    });

    const fiatAmount = useSelector(state =>
        selectFiatFromCryptoValue(state, unstakingAmount, account.symbol),
    );

    const isEthereum = descriptor.networkType === 'ethereum';
    const isSolana = descriptor.networkType === 'solana';
    const isLido = descriptor.providerId === 'lido';

    if (
        (!isEthereum && !isSolana) ||
        isLido ||
        position === null ||
        !isPositiveBalance(unstakingAmount)
    ) {
        return null;
    }

    // A dated unlock counts down; without one the product's exit period stands in, as legacy did.
    // The step that waits for it tells the days, so the title does not repeat them.
    const daysToUnstake = daysUntilUnlock ?? exitPeriodDays;
    const exitStepTitle =
        daysToUnstake === null ? (
            <Translation
                id={
                    isEthereum
                        ? 'TR_EARN_STAKING_DETAIL_LEAVING_STAKING_POOL'
                        : 'TR_EARN_STAKING_DETAIL_STAKING_DEACTIVATION'
                }
            />
        ) : (
            <Translation
                id={
                    isEthereum
                        ? 'TR_EARN_STAKING_DETAIL_LEAVING_STAKING_POOL_DAYS'
                        : 'TR_EARN_STAKING_DETAIL_STAKING_DEACTIVATION_DAYS'
                }
                values={{ count: daysToUnstake }}
            />
        );

    const isUnstakeConfirming = hasPendingStakingOperation(position, 'unstake');

    return (
        <StakingPositionDetailCollapsibleCard
            title={<Translation id="TR_STAKE_UNSTAKING" />}
            cryptoAmount={unstakingAmount}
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
                    isConfirming={isUnstakeConfirming}
                    data-testid={`${TEST_ID}/transaction-step`}
                />

                <StepList.Item
                    state={isUnstakeConfirming ? 'default' : 'active'}
                    title={exitStepTitle}
                    data-testid={`${TEST_ID}/exit-step`}
                />

                <StepList.Item
                    state="default"
                    title={<Translation id="TR_EARN_STAKING_DETAIL_UNSTAKED_AND_READY_TO_CLAIM" />}
                    data-testid={`${TEST_ID}/claim-step`}
                />
            </StepList>
        </StakingPositionDetailCollapsibleCard>
    );
};
