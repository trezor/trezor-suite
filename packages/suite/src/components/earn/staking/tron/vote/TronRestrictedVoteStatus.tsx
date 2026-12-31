import { Translation } from '@suite/intl';
import { Banner, Spinner } from '@trezor/components';

import { EarnRegionNotice } from '#src/components/earn/common/EarnRegionNotice';

import { useTronStakeContext } from '../TronStakeContext';
import { TronStakePendingTransaction } from '../TronStakePendingTransaction';

export const TronRestrictedVoteStatus = () => {
    const { actions } = useTronStakeContext();

    if (actions.pendingTxid) return <TronStakePendingTransaction />;
    if (actions.isSubmitting) return <Spinner />;

    return (
        <>
            {actions.error && (
                <Banner
                    intent="warning"
                    description={<Translation id="TR_FAILED_TRANSACTION" />}
                    data-testid="@staking/tron-vote/submit-error"
                />
            )}
            <EarnRegionNotice />
        </>
    );
};
