import { Translation } from '@suite/intl';
import { useStakingActivationDays } from '@suite-common/earn';
import { formatStakingAmount, useStakingPeriods } from '@suite-common/earn-staking';
import { ZERO_STAKING_AMOUNT, hasPendingStakingOperation } from '@suite-common/earn-staking-common';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { StepList } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { StakingPositionDetailCollapsibleCard } from './StakingPositionDetailCollapsibleCard';
import { StakingPositionDetailTransactionStep } from './StakingPositionDetailTransactionStep';
import { useStakingPositionDetail } from './useStakingPositionDetail';

const TEST_ID = '@earn/staking-position/pending-card';

// An Ethereum deposit waits in the validators queue and a Solana stake account warms up for an
// epoch before either earns. Tron freezes at once, so it shows the card only while a first freeze
// confirms and nothing is staked yet; the chain reports the stake before the transaction
// confirms, and from then on the balance says it all. A Lido stake returns its token within the
// transaction, so it only confirms. Cardano has an activation card of its own.
export const StakingPositionDetailPendingCard = () => {
    const { account, descriptor, position } = useStakingPositionDetail();

    const { entryPeriodDays } = useStakingPeriods(descriptor.id);
    const daysUntilActivation = useStakingActivationDays(account.key, descriptor.id);

    const pendingAmount = formatStakingAmount({
        amount: position?.balances.pending ?? ZERO_STAKING_AMOUNT,
        networkSymbol: account.symbol,
    });

    const fiatAmount = useSelector(state =>
        selectFiatFromCryptoValue(state, pendingAmount, account.symbol),
    );

    const isEthereum = descriptor.networkType === 'ethereum';
    const isSolana = descriptor.networkType === 'solana';
    const isTron = descriptor.networkType === 'tron';
    const isLido = descriptor.providerId === 'lido';

    if ((!isEthereum && !isSolana && !isTron) || position === null) {
        return null;
    }

    // A stake is not in the pending balance until its transaction is confirmed, so the card already
    // shows for the confirming transaction, without an amount.
    const hasPendingAmount = isPositiveBalance(pendingAmount);
    const isStakeConfirming = hasPendingStakingOperation(position, 'stake');

    const isFirstTronFreezeConfirming =
        isStakeConfirming && !isPositiveBalance(position.balances.staked);

    if ((!hasPendingAmount && !isStakeConfirming) || (isTron && !isFirstTronFreezeConfirming)) {
        return null;
    }

    // A dated activation counts down; without one the product's entry period stands in, as legacy did.
    const daysToActivate = daysUntilActivation ?? entryPeriodDays;

    const entryStepTitle =
        daysToActivate === null ? (
            <Translation
                id={isEthereum ? 'TR_EARN_STAKING_DETAIL_ENTRY_PERIOD' : 'TR_EARN_WARM_UP_PERIOD'}
            />
        ) : (
            <Translation
                id={
                    isEthereum
                        ? 'TR_EARN_STAKING_DETAIL_ENTRY_PERIOD_DAYS'
                        : 'TR_EARN_STAKING_DETAIL_STAKING_ACTIVATION_DAYS'
                }
                values={{ count: daysToActivate }}
            />
        );

    return (
        <StakingPositionDetailCollapsibleCard
            title={<Translation id="TR_EARN_STAKING_DETAIL_TOTAL_STAKE_PENDING" />}
            cryptoAmount={hasPendingAmount ? pendingAmount : null}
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

                {!isTron && !isLido && (
                    <StepList.Item
                        state={isStakeConfirming ? 'default' : 'active'}
                        title={entryStepTitle}
                        data-testid={`${TEST_ID}/entry-step`}
                    />
                )}

                <StepList.Item
                    state="default"
                    title={
                        <Translation
                            id={
                                isTron
                                    ? 'TR_EARN_TRON_STAKED'
                                    : 'TR_EARN_STAKING_DETAIL_STAKED_AND_RECEIVING_REWARDS'
                            }
                        />
                    }
                    data-testid={`${TEST_ID}/earning-step`}
                />
            </StepList>
        </StakingPositionDetailCollapsibleCard>
    );
};
