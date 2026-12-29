import { Translation } from '@suite/intl';
import { ArrowLineDownIcon } from '@trezor/icons';
import { SOLANA_EPOCH_DAYS } from '@trezor/network-solana/constants';

import { AccountExceptionLayout } from '#src/components/wallet/AccountExceptionLayout';

export const SolanaRewardsHistoryEmpty = () => (
    <AccountExceptionLayout
        title={<Translation id="TR_EARN_NO_REWARDS" />}
        description={
            <Translation
                id="TR_EARN_STAKING_SOL_WAIT_TO_CHECK_REWARDS"
                values={{ count: SOLANA_EPOCH_DAYS }}
            />
        }
        icon={ArrowLineDownIcon}
        iconVariant="neutral"
    />
);
