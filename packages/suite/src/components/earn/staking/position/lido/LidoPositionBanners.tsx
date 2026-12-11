import { Translation } from '@suite/intl';
import { refreshStakingProductInfoThunk } from '@suite-common/earn-staking';
import { hasUnvaluedLiquidStakingBalance } from '@suite-common/earn-staking-common';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { LidoWithdrawalQueueNotice } from '../../lido/LidoWithdrawalQueueNotice';
import { useLidoWithdrawalQueueState } from '../../lido/useLidoWithdrawalQueueState';
import { useLidoWithdrawalRequests } from '../../lido/useLidoWithdrawalRequests';
import { useStakingPositionDetail } from '../useStakingPositionDetail';

// What the page could not read of the Lido position, what its wstETH is worth or its withdrawals,
// and what holds back the requests that wait in the queue.
export const LidoPositionBanners = () => {
    const { dispatch } = useServices(injectDispatch);
    const { account, position } = useStakingPositionDetail();

    const {
        pendingRequests,
        isError: hasWithdrawalsError,
        refetch: refetchWithdrawals,
    } = useLidoWithdrawalRequests(account);
    const queueState = useLidoWithdrawalQueueState(account);

    const isStakeValueMissing = position !== null && hasUnvaluedLiquidStakingBalance(position);

    return (
        <>
            {isStakeValueMissing && (
                <Banner
                    intent="warning"
                    description={<Translation id="TR_EARN_LIDO_VALUE_UNKNOWN" />}
                    rightContent={
                        <Banner.Button
                            onClick={() =>
                                dispatch(refreshStakingProductInfoThunk({ force: true }))
                            }
                        >
                            <Translation id="TR_TRY_AGAIN" />
                        </Banner.Button>
                    }
                />
            )}

            {pendingRequests.length > 0 && <LidoWithdrawalQueueNotice queueState={queueState} />}

            {/* Shown with the withdrawals of an earlier read, which a failed refresh keeps. */}
            {hasWithdrawalsError && (
                <Banner
                    intent="warning"
                    data-testid="@earn/staking-position/lido-withdrawals-unknown"
                    description={<Translation id="TR_EARN_LIDO_WITHDRAWALS_UNKNOWN" />}
                    rightContent={
                        <Banner.Button onClick={refetchWithdrawals}>
                            <Translation id="TR_TRY_AGAIN" />
                        </Banner.Button>
                    }
                />
            )}
        </>
    );
};
