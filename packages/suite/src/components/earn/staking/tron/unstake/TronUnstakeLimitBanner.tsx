import { Banner } from '@trezor/components';

import { CountdownTimer } from '#src/components/suite/CountdownTimer';
import { useTronUnstakeLimit } from '#src/hooks/earn/useTronUnstakeLimit';

import { useTronStakeContext } from '../TronStakeContext';

export const TronUnstakeLimitBanner = () => {
    const { account, actions } = useTronStakeContext();

    const nextUnstakeAt = useTronUnstakeLimit({
        accountKey: account.key,
        productId: actions.productId,
    });

    if (nextUnstakeAt === null) {
        return null;
    }

    return (
        <Banner
            intent="warning"
            data-testid="@staking/tron-unstake/limit-banner"
            description={
                <CountdownTimer
                    deadline={nextUnstakeAt}
                    message="TR_EARN_TRON_UNSTAKE_LIMIT_REACHED"
                    minUnit="hour"
                    minUnitValue={1}
                    unitDisplay="long"
                    isApproximate
                />
            }
        />
    );
};
