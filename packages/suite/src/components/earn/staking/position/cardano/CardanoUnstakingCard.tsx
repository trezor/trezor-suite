import { Translation } from '@suite/intl';
import { hasPendingStakingOperation } from '@suite-common/earn-staking-common';
import { StepList } from '@trezor/components';

import { StakingPositionDetailCollapsibleCard } from '../StakingPositionDetailCollapsibleCard';
import { StakingPositionDetailTransactionStep } from '../StakingPositionDetailTransactionStep';
import { useStakingPositionDetail } from '../useStakingPositionDetail';

const TEST_ID = '@earn/staking-position/cardano-unstaking-card';

// A Cardano unstake has no exit period: its transaction deregisters the stake key and pays the
// deposit and the rewards back at once, so the card lasts only while that transaction confirms.
export const CardanoUnstakingCard = () => {
    const { account, descriptor, position } = useStakingPositionDetail();

    if (
        descriptor.networkType !== 'cardano' ||
        position === null ||
        !hasPendingStakingOperation(position, 'unstake')
    ) {
        return null;
    }

    return (
        <StakingPositionDetailCollapsibleCard
            title={<Translation id="TR_STAKE_UNSTAKING" />}
            cryptoAmount={null}
            fiatAmount={null}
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
                    isConfirming
                    data-testid={`${TEST_ID}/transaction-step`}
                />

                <StepList.Item
                    state="default"
                    title={
                        <>
                            <Translation id="TR_EARN_RECEIVE_DEPOSIT_IN_ACCOUNT" /> (
                            <Translation id="TR_EARN_INSTANTLY" />)
                        </>
                    }
                    data-testid={`${TEST_ID}/refund-step`}
                />
            </StepList>
        </StakingPositionDetailCollapsibleCard>
    );
};
