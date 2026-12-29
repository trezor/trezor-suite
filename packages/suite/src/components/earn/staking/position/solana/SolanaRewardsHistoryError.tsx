import { Translation } from '@suite/intl';
import { WarningIcon } from '@trezor/icons';

import { AccountExceptionLayout } from '#src/components/wallet/AccountExceptionLayout';

type SolanaRewardsHistoryErrorProps = {
    onRetry: () => void;
};

// Shown when the staking API fails before the first page of rewards is known; a later failure
// keeps the cached page instead.
export const SolanaRewardsHistoryError = ({ onRetry }: SolanaRewardsHistoryErrorProps) => (
    <AccountExceptionLayout
        title={<Translation id="TR_EARN_STAKING_SOL_REWARDS_FAILED_TO_LOAD" />}
        description={<Translation id="TR_EARN_STAKING_SOL_REWARDS_FAILED_TO_LOAD_DESCRIPTION" />}
        icon={WarningIcon}
        iconVariant="critical"
        data-testid="@staking/rewards-error"
        actions={[
            {
                key: 'retry',
                'data-testid': '@staking/rewards-error/retry',
                intent: 'neutral',
                priority: 'secondary',
                onClick: onRetry,
                children: <Translation id="TR_TRY_AGAIN" />,
            },
        ]}
    />
);
