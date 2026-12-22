import { Translation } from '@suite/intl';
import { useStakingProductInfo } from '@suite-common/earn-staking';
import { getNetwork } from '@suite-common/wallet-config';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { Table } from '@trezor/components';
import { BigNumber } from '@trezor/utils';

import { CountdownTimer } from '#src/components/suite/CountdownTimer';
import { useSelector } from '#src/hooks/suite/useSelector';

import { LidoWithdrawalRequestRow } from '../../lido/LidoWithdrawalRequestRow';
import { useLidoWithdrawalRequests } from '../../lido/useLidoWithdrawalRequests';
import { StakingPositionDetailCollapsibleCard } from '../StakingPositionDetailCollapsibleCard';
import { useStakingPositionDetail } from '../useStakingPositionDetail';

const DAY_IN_MS = 24 * 60 * 60 * 1000;

// Lido unstakes by withdrawal requests, each a NFT of the account that the queue finalizes on its
// own, so the card lists them. The time a request takes is the estimate of the queue.
export const LidoUnstakingCard = () => {
    const { account, descriptor } = useStakingPositionDetail();
    const { symbol } = account;

    const { pendingRequests } = useLidoWithdrawalRequests(account);
    const { productInfo } = useStakingProductInfo(descriptor.id);
    const withdrawalDays = productInfo?.exitPeriodDays ?? null;

    const { decimals } = getNetwork(symbol);
    const amount = pendingRequests
        .reduce((total, request) => total.plus(request.amountOfStETH), new BigNumber(0))
        .shiftedBy(-decimals)
        .toFixed();
    const fiatAmount = useSelector(state => selectFiatFromCryptoValue(state, amount, symbol));

    if (pendingRequests.length === 0) return null;

    return (
        <StakingPositionDetailCollapsibleCard
            title={<Translation id="TR_STAKE_UNSTAKING" />}
            cryptoAmount={amount}
            fiatAmount={fiatAmount}
            symbol={symbol}
            data-testid="@earn/staking-position/lido-unstaking-card"
        >
            <Table typographyStyle="body-sm">
                <Table.Body>
                    {pendingRequests.map(({ id, amountOfStETH, requestedAt }) => (
                        <LidoWithdrawalRequestRow
                            key={id}
                            id={id}
                            amount={new BigNumber(amountOfStETH).shiftedBy(-decimals).toFixed()}
                            symbol={symbol}
                        >
                            {withdrawalDays === null ? (
                                <Translation id="TR_EARN_LIDO_STEP_IN_QUEUE" />
                            ) : (
                                <CountdownTimer
                                    deadline={requestedAt + withdrawalDays * DAY_IN_MS}
                                    message="TR_EARN_UNSTAKING_READY_IN"
                                    pastDeadlineMessage="TR_EARN_LIDO_STEP_IN_QUEUE"
                                    minUnit="hour"
                                    minUnitValue={1}
                                    unitDisplay="long"
                                    isApproximate
                                />
                            )}
                        </LidoWithdrawalRequestRow>
                    ))}
                </Table.Body>
            </Table>
        </StakingPositionDetailCollapsibleCard>
    );
};
