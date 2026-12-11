import { Translation } from '@suite/intl';
import { type LidoWithdrawalQueueState } from '@suite-common/wallet-core';
import { Banner } from '@trezor/components';

type LidoWithdrawalQueueNoticeProps = {
    queueState: LidoWithdrawalQueueState | null;
};

/** Says that Lido has paused its withdrawal queue, or slowed it down in bunker mode. */
export const LidoWithdrawalQueueNotice = ({ queueState }: LidoWithdrawalQueueNoticeProps) => {
    if (queueState?.isPaused) {
        return (
            <Banner
                intent="warning"
                data-testid="@staking/lido/withdrawals-paused"
                description={<Translation id="TR_EARN_LIDO_WITHDRAWALS_PAUSED" />}
            />
        );
    }

    if (queueState?.isBunkerModeActive) {
        return (
            <Banner
                intent="warning"
                data-testid="@staking/lido/bunker-mode"
                description={<Translation id="TR_EARN_LIDO_WITHDRAWALS_BUNKER_MODE" />}
            />
        );
    }

    return null;
};
