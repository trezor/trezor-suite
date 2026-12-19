import { Translation } from '@suite/intl';
import { WarningIcon } from '@trezor/icons';

import { AccountExceptionLayout } from '#src/components/wallet/AccountExceptionLayout';

import { EarnRewardsErrorBanner } from '../../../common/EarnRewardsErrorBanner';

type SolanaRewardsHistoryErrorProps = {
    hasCachedPage: boolean;
    onRetry: () => void;
};

export const SolanaRewardsHistoryError = ({
    hasCachedPage,
    onRetry,
}: SolanaRewardsHistoryErrorProps) =>
    hasCachedPage ? (
        <EarnRewardsErrorBanner title="TR_EARN_REWARDS_FAILED_TO_LOAD" onRetry={onRetry} />
    ) : (
        <AccountExceptionLayout
            title={<Translation id="TR_EARN_REWARDS_FAILED_TO_LOAD" />}
            description={<Translation id="TR_EARN_REWARDS_FAILED_TO_LOAD_DESCRIPTION" />}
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
