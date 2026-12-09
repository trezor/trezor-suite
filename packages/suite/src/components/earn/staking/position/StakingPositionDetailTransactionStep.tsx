import { Translation } from '@suite/intl';
import { StepList } from '@trezor/components';

type StakingPositionDetailTransactionStepProps = {
    isConfirming: boolean;
    'data-testid'?: string;
};

// The first step of every staking timeline: the transaction that starts it, which spins until it
// is confirmed.
export const StakingPositionDetailTransactionStep = ({
    isConfirming,
    'data-testid': dataTestId,
}: StakingPositionDetailTransactionStepProps) => (
    <StepList.Item
        state={isConfirming ? 'active' : 'done'}
        isLoading={isConfirming}
        title={<Translation id={isConfirming ? 'TR_TX_CONFIRMING' : 'TR_TX_CONFIRMED'} />}
        data-testid={dataTestId}
    />
);
