import { useState } from 'react';

import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { selectIsRegionRestricted } from '@suite/regions';
import { selectSettingsBackRoute } from '@suite/router';
import { getTradingTypeByFlowRoute } from '@suite/trading';
import { useRefreshStakingProductInfo } from '@suite-common/earn-staking';
import { type Account } from '@suite-common/wallet-types';
import { SelectBar, Text } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useTradingAvailability } from '#src/views/wallet/trading/common/TradingAvailabilityGuard/useTradingAvailability';

import { LidoUnstakeQueue } from './LidoUnstakeQueue';
import { LidoUnstakeSwap } from './LidoUnstakeSwap';
import { useLidoTransaction } from './useLidoTransaction';

type LidoExit = 'queue' | 'swap';

type LidoUnstakeProps = {
    account: Account;
};

export const LidoUnstake = ({ account }: LidoUnstakeProps) => {
    const refreshProductInfo = useRefreshStakingProductInfo();
    const displaySymbol = <AssetSymbol networkSymbol={account.symbol} />;

    const previousRoute = useSelector(selectSettingsBackRoute);
    const isReturningFromSwap = getTradingTypeByFlowRoute(previousRoute.name) === 'exchange';
    const [exit, setExit] = useState<LidoExit>(() => (isReturningFromSwap ? 'swap' : 'queue'));
    // The queue is unmounted while the swap is viewed, so what has to outlast that view is kept
    // here: the amount entered and the transactions that follow a withdrawal to its completion.
    const [queueAmount, setQueueAmount] = useState('');
    const approval = useLidoTransaction({ account, kind: 'approve' });
    const request = useLidoTransaction({ account, kind: 'request-withdrawal' });

    // Where the swap form would show nothing, the withdrawal through Lido is the only exit, so
    // there is no choice to offer.
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const isSwapAvailable =
        useTradingAvailability('exchange') === 'available' && !isRegionRestricted;

    const isWithdrawalInProgress =
        approval.isSubmitting ||
        approval.pendingTxid !== null ||
        request.isSubmitting ||
        request.pendingTxid !== null;
    const selectedExit =
        !isSwapAvailable || isWithdrawalInProgress || request.isConfirmed ? 'queue' : exit;

    return (
        <>
            {!request.isConfirmed && (
                <Text typographyStyle="headline-md" data-testid="@staking/lido-unstake/title">
                    <Translation id="TR_STAKE_UNSTAKE" />
                </Text>
            )}

            {!request.isConfirmed && isSwapAvailable && (
                <SelectBar
                    isFullWidth
                    isDisabled={isWithdrawalInProgress}
                    selectedOption={selectedExit}
                    onChange={setExit}
                    options={[
                        {
                            label: <Translation id="TR_EARN_LIDO_UNSTAKE_QUEUE_OPTION" />,
                            value: 'queue',
                            tooltip: (
                                <Translation
                                    id="TR_EARN_LIDO_UNSTAKE_QUEUE_DESCRIPTION"
                                    values={{ displaySymbol }}
                                />
                            ),
                        },
                        {
                            label: <Translation id="TR_EARN_LIDO_UNSTAKE_SWAP_OPTION" />,
                            value: 'swap',
                            tooltip: (
                                <Translation
                                    id="TR_EARN_LIDO_UNSTAKE_SWAP_DESCRIPTION"
                                    values={{ displaySymbol }}
                                />
                            ),
                        },
                    ]}
                    data-testid="@staking/lido-unstake/exit-select"
                />
            )}

            {selectedExit === 'queue' ? (
                <LidoUnstakeQueue
                    account={account}
                    approval={approval}
                    request={request}
                    initialAmount={queueAmount}
                    onAmountChange={setQueueAmount}
                    onValueRetry={() => void refreshProductInfo({ force: true })}
                />
            ) : (
                <LidoUnstakeSwap account={account} isReturningFromSwap={isReturningFromSwap} />
            )}
        </>
    );
};
