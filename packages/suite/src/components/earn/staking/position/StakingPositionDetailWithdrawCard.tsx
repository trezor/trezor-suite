import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { gotoThunk } from '@suite/router';
import {
    TRON_UNLOCKS_REFRESH_INTERVAL_MS,
    formatStakingAmount,
    settleTronUnlocks,
    useStakingAccess,
} from '@suite-common/earn-staking';
import {
    type StakingAmount,
    type StakingPosition,
    ZERO_STAKING_AMOUNT,
    hasPendingStakingOperation,
} from '@suite-common/earn-staking-common';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { Button, Card, Row, Text, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { useNow } from '@trezor/react-utils';
import { injectDispatch } from '@trezor/redux-utils';

import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';
import { useTronFirmwareUpgradeModal } from '#src/hooks/earn/useTronFirmwareUpgradeModal';
import { useSelector } from '#src/hooks/suite/useSelector';

import { StakingPositionAmount } from './StakingPositionAmount';
import { getStakingPositionOperationState } from './getStakingPositionOperationState';
import { useStakingPositionDetail } from './useStakingPositionDetail';
import { useNavigateToLidoRoute } from '../lido/useNavigateToLidoRoute';

type GetWithdrawableAmountParams = {
    position: StakingPosition | null;
    isTron: boolean;
    nowMs: number;
};

// A Tron unlock matures by time alone, so the card settles it at the current minute; every other
// network reports the withdrawable amount with the account.
const getWithdrawableAmount = ({
    position,
    isTron,
    nowMs,
}: GetWithdrawableAmountParams): StakingAmount => {
    if (position === null) {
        return ZERO_STAKING_AMOUNT;
    }

    return isTron
        ? settleTronUnlocks({ position, nowMs }).withdrawable
        : position.balances.withdrawable;
};

export const StakingPositionDetailWithdrawCard = () => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    const { account, descriptor, position } = useStakingPositionDetail();

    // Tron withdraws its unfrozen TRX and Lido claims its withdrawals on their own pages; the
    // other products claim the unstaked principal in the claim modal.
    const isTron = descriptor.networkType === 'tron';
    const isLido = descriptor.providerId === 'lido';
    const navigateToLidoRoute = useNavigateToLidoRoute(account);

    const access = useStakingAccess(descriptor.id);

    const { message: withdrawMessageContent } = useStakingOperationSwitch(
        descriptor.id,
        'withdraw',
    );

    const { openFirmwareModal, firmwareModal } = useTronFirmwareUpgradeModal();

    const nowMs = useNow(isTron ? TRON_UNLOCKS_REFRESH_INTERVAL_MS : null);

    const withdrawableAmount = formatStakingAmount({
        amount: getWithdrawableAmount({ position, isTron, nowMs }),
        networkSymbol: account.symbol,
    });

    const fiatAmount = useSelector(state =>
        selectFiatFromCryptoValue(state, withdrawableAmount, account.symbol),
    );

    if (
        position === null ||
        !descriptor.operations.includes('withdraw') ||
        !isPositiveBalance(withdrawableAmount)
    ) {
        return null;
    }

    const isWithdrawPending = hasPendingStakingOperation(position, 'withdraw');
    const withdraw = getStakingPositionOperationState({ position, access, operation: 'withdraw' });
    const isWithdrawDisabled = withdraw.isDisabled || isWithdrawPending;

    const onWithdrawClick = () => {
        if (isWithdrawDisabled) return;

        if (withdraw.isFirmwareOutdated) {
            openFirmwareModal(isTron ? 'TR_EARN_TRON_WITHDRAW_TITLE' : 'TR_STAKE_CLAIM');

            return;
        }

        if (isLido) {
            navigateToLidoRoute('earn-lido-claim');

            return;
        }

        if (isTron) {
            dispatch(
                gotoThunk({
                    routeName: 'earn-tron-withdraw',
                    params: {
                        symbol: account.symbol,
                        accountIndex: account.index,
                        accountType: account.accountType,
                    },
                }),
            );

            analytics.report({
                type: events.stakingUnstakeEvent.name,
                payload: {
                    action: 'continue',
                    step: 'staking-position',
                    networkSymbol: account.symbol,
                },
            });

            return;
        }

        dispatch(openModal({ type: 'claim', account }));

        analytics.report({
            type: events.stakingClaimEvent.name,
            payload: {
                action: 'continue',
                step: 'staking-position',
                networkSymbol: account.symbol,
            },
        });
    };

    const getTooltipContent = () => {
        if (withdraw.availability === 'withheld') {
            return withdrawMessageContent;
        }

        if (isWithdrawPending) {
            return <Translation id="TR_STAKE_CLAIM_TRANSACTION_PENDING" />;
        }

        return null;
    };

    const tooltipContent = getTooltipContent();

    return (
        <>
            {firmwareModal}

            <Card paddingType="none" data-testid="@earn/staking-position/withdraw-card">
                <Row
                    justifyContent="space-between"
                    alignItems="center"
                    height={56}
                    padding={{ horizontal: 20, vertical: 12 }}
                >
                    <Text typographyStyle="body-sm-strong">
                        <Translation
                            id={
                                isTron
                                    ? 'TR_EARN_STAKING_DETAIL_UNSTAKED_AND_READY_TO_WITHDRAW'
                                    : 'TR_EARN_STAKING_DETAIL_UNSTAKED_AND_READY_TO_CLAIM'
                            }
                        />
                    </Text>

                    <Row alignItems="center" gap={16}>
                        <StakingPositionAmount
                            data-testid="@earn/staking-position/withdraw-card/amount"
                            cryptoAmount={withdrawableAmount}
                            fiatAmount={fiatAmount}
                            symbol={account.symbol}
                        />

                        <Tooltip content={tooltipContent}>
                            <Button
                                intent="neutral"
                                priority="secondary"
                                size="small"
                                onClick={onWithdrawClick}
                                isDisabled={isWithdrawDisabled}
                                data-testid="@earn/staking-position/withdraw-card/button"
                            >
                                <Translation
                                    id={isTron ? 'TR_EARN_TRON_WITHDRAW_TITLE' : 'TR_STAKE_CLAIM'}
                                />
                            </Button>
                        </Tooltip>
                    </Row>
                </Row>
            </Card>
        </>
    );
};
