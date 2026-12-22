import { type MouseEvent } from 'react';

import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { estimateEarnRewards } from '@suite-common/earn';
import { formatStakingAmount, selectStakingProductDescriptor } from '@suite-common/earn-staking';
import { hasUnvaluedLiquidStakingBalance } from '@suite-common/earn-staking-common';
import { useFormatters } from '@suite-common/formatters';
import { getTradingPrefilledFromAccountData, tradingActions } from '@suite-common/trading';
import { getLidoWithdrawalNftIds } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { Button, Card, Column, Icon, Paragraph, Row, Table, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { ArrowDownIcon, ArrowRightIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';
import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';
import { useSelector } from '#src/hooks/suite/useSelector';

import { EarnStakingCurrentRewards } from './EarnStakingCurrentRewards';
import { EarnStakingPotentialRewards } from './EarnStakingPotentialRewards';
import { EarnStakingRateTooltip } from './EarnStakingRateTooltip';
import { getEarnStakingPotentialRewards } from './getEarnStakingPotentialRewards';
import { getLidoEarnRowStatus } from './getLidoEarnRowStatus';
import { useLidoStaking } from '../../staking/lido/useLidoStaking';
import { useNavigateToLidoRoute } from '../../staking/lido/useNavigateToLidoRoute';
import { EarnAccountCell } from '../common/EarnAccountCell';
import { EarnBuyButton } from '../common/EarnBuyButton';

type EarnLidoAccountRowProps = {
    account: Account;
    isCardLayout: boolean;
};

/** An account's Lido staking, with the same columns as the rows of the other staking products. */
export const EarnLidoAccountRow = ({ account, isCardLayout }: EarnLidoAccountRowProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { CryptoAmountFormatter } = useFormatters();
    const { isBelowMobile } = useLayoutSize();
    const navigateToLidoRoute = useNavigateToLidoRoute(account);
    const { productId, position, wstETHBalance, rate } = useLidoStaking(account);
    const descriptor = useSelector(state => selectStakingProductDescriptor(state, productId));
    const limits = descriptor?.limits ?? null;
    const stakeSwitch = useStakingOperationSwitch(productId, 'stake');
    const claimSwitch = useStakingOperationSwitch(productId, 'withdraw');

    const stakedBalance =
        position === null
            ? '0'
            : formatStakingAmount({
                  amount: position.balances.staked,
                  networkSymbol: account.symbol,
              });
    // Told by the wstETH held, so the stake stays reachable while its value cannot be read.
    const hasStake = isPositiveBalance(wstETHBalance);
    // The withdrawals come with the position, which reads the queue only for an account that
    // holds a withdrawal NFT. Such an account keeps its row while that read has not answered, or
    // its withdrawals could not be reached.
    const status = getLidoEarnRowStatus({
        hasStake,
        canStake:
            limits !== null &&
            new BigNumber(account.availableBalance).gte(limits.minStakeAmountForDashboard),
        hasSpendableBalance: isPositiveBalance(account.availableBalance),
        hasPendingWithdrawal:
            isPositiveBalance(position?.balances.unstaking ?? '0') ||
            getLidoWithdrawalNftIds(account).length > 0,
        hasClaimableWithdrawal: isPositiveBalance(position?.balances.withdrawable ?? '0'),
    });

    // An account with nothing staked, nothing to stake and no withdrawal has no row, as in the
    // rest of the table.
    if (status === 'hidden') {
        return null;
    }

    const formatCryptoAmount = (amount: string) =>
        CryptoAmountFormatter.format(amount, {
            symbol: account.symbol,
            isBalance: true,
            withSymbol: false,
            formatStyle: 'compact-balance',
        });

    const currentRewards = estimateEarnRewards({ amount: stakedBalance, rate });
    const potentialRewards = getEarnStakingPotentialRewards({
        currentRewards,
        availableBalance: account.availableBalance,
        limits,
        rate,
        networkSymbol: account.symbol,
    });

    const navigateToStake = (event: MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();

        if (!stakeSwitch.isDisabled) {
            navigateToLidoRoute('earn-lido-stake');
        }
    };

    const navigateToClaim = (event: MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();

        if (!claimSwitch.isDisabled) {
            navigateToLidoRoute('earn-lido-claim');
        }
    };

    const navigateToTradingBuy = (event: MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();
        dispatch(
            tradingActions.setTradingFromPrefilledAccount(
                getTradingPrefilledFromAccountData(account),
            ),
        );
        dispatch(gotoThunk({ routeName: 'wallet-trading-buy' }));
    };

    const rowTestId = `@earn/dashboard/lido-row/${account.symbol}/${account.index}`;

    const accountCell = (
        <EarnAccountCell
            account={account}
            subtitle={<Translation id="TR_EARN_LIDO_ROW_SUBTITLE" />}
        />
    );
    const rateTooltip = (
        <EarnStakingRateTooltip
            networkSymbol={account.symbol}
            rateKind={descriptor?.rateKind ?? 'apy'}
            rate={rate}
        />
    );
    const currentRewardsColumn = (
        <EarnStakingCurrentRewards
            symbol={account.symbol}
            rewards={currentRewards}
            apy={rate}
            isStakingActive={hasStake}
            formattedStakingBalance={formatCryptoAmount(stakedBalance)}
        />
    );
    const potentialRewardsColumn = (
        <EarnStakingPotentialRewards
            symbol={account.symbol}
            rewards={potentialRewards}
            apy={rate}
            isCardanoNetworkType={false}
            formattedAccountBalance={formatCryptoAmount(account.formattedBalance)}
        />
    );
    const stakeButton = (
        <Tooltip content={stakeSwitch.message}>
            <Button
                intent="brand"
                size="small"
                isDisabled={stakeSwitch.isDisabled}
                onClick={navigateToStake}
                data-testid="@earn/dashboard/lido-stake-button"
            >
                <Translation
                    id={
                        hasStake
                            ? 'TR_EARN_STAKING_DASHBOARD_STAKE_MORE'
                            : 'TR_EARN_STAKING_DASHBOARD_STAKE_NOW'
                    }
                />
            </Button>
        </Tooltip>
    );
    const claimButton = (
        <Tooltip content={claimSwitch.message}>
            <Button
                intent="brand"
                size="small"
                isDisabled={claimSwitch.isDisabled}
                onClick={navigateToClaim}
                data-testid="@earn/dashboard/lido-claim-button"
            >
                <Translation id="TR_EARN_STAKING_DASHBOARD_CLAIM_FUNDS" />
            </Button>
        </Tooltip>
    );
    const buyButton = (
        <EarnBuyButton onClick={navigateToTradingBuy} data-testid="@earn/dashboard/buy-button" />
    );
    const actionButtonByStatus = {
        stake: stakeButton,
        unstaking: null,
        claim: claimButton,
        'fund-claim': buyButton,
    };
    const actionButton = actionButtonByStatus[status];

    // A row with nothing staked and nothing to stake says where its withdrawal stands instead of
    // showing rewards.
    const noteByStatus = {
        stake: null,
        unstaking: <Translation id="TR_EARN_LIDO_UNSTAKING_TITLE" />,
        claim: null,
        'fund-claim': (
            <Translation
                id="TR_EARN_LIDO_ROW_CLAIM_NEEDS_FEE"
                values={{ displaySymbol: <AssetSymbol networkSymbol={account.symbol} /> }}
            />
        ),
    };
    const isValueUnavailable =
        hasStake && (position === null || hasUnvaluedLiquidStakingBalance(position));
    const noteText =
        noteByStatus[status] ??
        (isValueUnavailable ? <Translation id="TR_EARN_LIDO_VALUE_UNKNOWN" /> : null);
    const rowNote =
        noteText === null ? null : (
            <Paragraph
                typographyStyle="body-sm"
                intent="neutral"
                priority="secondary"
                data-testid={
                    isValueUnavailable && !noteByStatus[status]
                        ? '@earn/dashboard/lido-value-unknown'
                        : '@earn/dashboard/lido-withdrawal-note'
                }
            >
                {noteText}
            </Paragraph>
        );

    if (isCardLayout) {
        return (
            <Card
                paddingType="small"
                onClick={() => navigateToLidoRoute('earn-staking-position')}
                data-testid={rowTestId}
            >
                <Column gap={12} width="100%">
                    <Row justifyContent="space-between" alignItems="flex-start">
                        {accountCell}
                        {rateTooltip}
                    </Row>

                    {rowNote}

                    {rowNote === null &&
                        (isBelowMobile ? (
                            <Column gap={4}>
                                {currentRewardsColumn}
                                {rate !== null && (
                                    <Icon
                                        as={ArrowDownIcon}
                                        intent="neutral"
                                        priority="secondary"
                                        size={20}
                                    />
                                )}
                                {potentialRewardsColumn}
                            </Column>
                        ) : (
                            <Row alignItems="center">
                                <Column flex="2">{currentRewardsColumn}</Column>
                                <Column flex="1">
                                    {rate !== null && (
                                        <Icon
                                            as={ArrowRightIcon}
                                            intent="neutral"
                                            priority="secondary"
                                            size={20}
                                        />
                                    )}
                                </Column>
                                <Column flex="2">{potentialRewardsColumn}</Column>
                            </Row>
                        ))}

                    <Row justifyContent="flex-end">{actionButton}</Row>
                </Column>
            </Card>
        );
    }

    return (
        <Table.Row
            onClick={() => navigateToLidoRoute('earn-staking-position')}
            data-testid={rowTestId}
        >
            <Table.Cell>{accountCell}</Table.Cell>
            <Table.Cell>{rateTooltip}</Table.Cell>
            {rowNote === null ? (
                <>
                    <Table.Cell>
                        <Row width="100%" alignItems="center" justifyContent="space-between">
                            {currentRewardsColumn}
                            {rate !== null && (
                                <Icon
                                    as={ArrowRightIcon}
                                    intent="neutral"
                                    priority="secondary"
                                    size={20}
                                />
                            )}
                        </Row>
                    </Table.Cell>
                    <Table.Cell>{potentialRewardsColumn}</Table.Cell>
                </>
            ) : (
                <Table.Cell colSpan={2}>{rowNote}</Table.Cell>
            )}
            <Table.Cell align="end">{actionButton}</Table.Cell>
        </Table.Row>
    );
};
