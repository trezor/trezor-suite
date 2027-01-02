import { type MouseEvent } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { gotoThunk } from '@suite/router';
import { useFormatters } from '@suite-common/formatters';
import {
    getTradingPrefilledFromAccountData,
    toTokenCryptoId,
    tradingActions,
} from '@suite-common/trading';
import { getYieldVaultContractAddress } from '@suite-common/wallet-core';
import { getContractAddressForNetworkSymbol } from '@suite-common/wallet-utils';
import { Card, Column, Icon, Row, Table } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { ArrowDownIcon, ArrowRightIcon } from '@trezor/icons';
import { isWrappedNativeToken } from '@trezor/network-ethereum-suite-common';
import { injectDispatch } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';
import { useMessageSystemYield } from '#src/hooks/suite/useMessageSystemYield';

import { EarnYieldActionButtons } from './EarnYieldActionButtons';
import { EarnYieldApyTooltip } from './EarnYieldApyTooltip';
import { EarnYieldPotentialRewards } from './EarnYieldPotentialRewards';
import { EarnYieldYearlyRewards } from './EarnYieldYearlyRewards';
import { type YieldAccountOpportunity } from './types';
import { WrappedNativeFirmwareUpgradeModal } from '../../yield/common/WrappedNativeFirmwareUpgradeModal';
import { useStartYieldFlow } from '../../yield/common/useStartYieldFlow';
import { useOpenYieldVault } from '../../yield/hooks/useOpenYieldVault';
import { EarnAccountCell } from '../common/EarnAccountCell';
import { useYieldAccountOpportunityAnchor } from './hooks/useYieldAccountOpportunityAnchor';

type EarnYieldAccountOpportunityProps = {
    opportunity: YieldAccountOpportunity;
    isCardLayout: boolean;
};

export const EarnYieldAccountOpportunity = ({
    opportunity,
    isCardLayout,
}: EarnYieldAccountOpportunityProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const { CryptoAmountFormatter } = useFormatters();
    const { isBelowMobile } = useLayoutSize();
    const { startDeposit, startWithdraw, firmwareModal } = useStartYieldFlow('earn-dashboard');

    const { setAnchorElement, shouldHighlight } = useYieldAccountOpportunityAnchor(opportunity);

    const vaultContractAddress = getYieldVaultContractAddress(opportunity.vault);
    const navigateToYieldVault = useOpenYieldVault({
        from: 'earn-dashboard',
        account: opportunity.account,
        vaultId: opportunity.vault.id,
        vaultAddress: vaultContractAddress,
    });
    const depositMessageSystem = useMessageSystemYield('deposit', { vaultContractAddress });
    const withdrawMessageSystem = useMessageSystemYield('withdraw', { vaultContractAddress });

    const hasDepositedBalance = opportunity.hasVaultPosition;
    const hasDisplayableDepositedAmount = new BigNumber(opportunity.depositedAmount).gt(0);
    const hasAdditionalDepositAmount = new BigNumber(opportunity.additionalDepositAmount).gt(0);
    const { hasRewardsData } = opportunity;
    const hasApy = opportunity.apyPercentage !== null && opportunity.apyPercentage > 0;
    const yearlyRewards = hasDisplayableDepositedAmount
        ? new BigNumber(opportunity.depositedAmount)
              .times(opportunity.vault.rewardRate.total)
              .toString()
        : '0';
    const potentialRewards = hasRewardsData
        ? new BigNumber(opportunity.depositedAmount)
              .plus(opportunity.additionalDepositAmount)
              .times(opportunity.vault.rewardRate.total)
              .toString()
        : '0';
    const hasPotentialRewards = new BigNumber(potentialRewards).gt(0);
    const hasMaximumDeposited = hasDepositedBalance && !hasAdditionalDepositAmount;
    const shouldSpanRewardsCells = !hasApy && !hasPotentialRewards && !hasMaximumDeposited;
    const compactAmountFormatterContext = {
        symbol: opportunity.depositedSymbol,
        withSymbol: false,
        isBalance: true,
        formatStyle: 'compact-balance',
        tokenDecimals: opportunity.depositedDecimals,
    } as const;
    const formattedDepositedAmount = CryptoAmountFormatter.format(
        opportunity.depositedAmount,
        compactAmountFormatterContext,
    );
    const formattedAdditionalDepositAmount = CryptoAmountFormatter.format(
        opportunity.additionalDepositAmount,
        compactAmountFormatterContext,
    );

    const navigateToTradingBuy = (event: MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();

        const networkSymbol = opportunity.account?.symbol ?? opportunity.networkSymbol;
        const accountIndex = opportunity.account?.index ?? 0;
        const accountType = opportunity.account?.accountType ?? 'normal';
        // A wrapped-native (WETH) vault deposit spends the native asset (wrapped on the way in),
        // so prefill a native buy rather than the wrapped ERC-20, which on-ramps don't sell.
        const tokenAddress = isWrappedNativeToken(networkSymbol, opportunity.vault.token.address)
            ? undefined
            : opportunity.vault.token.address;

        if (opportunity.account) {
            const tokenCryptoId = tokenAddress
                ? toTokenCryptoId(
                      networkSymbol,
                      getContractAddressForNetworkSymbol(networkSymbol, tokenAddress),
                  )
                : undefined;

            dispatch(
                tradingActions.setTradingFromPrefilledAccount(
                    getTradingPrefilledFromAccountData(opportunity.account, tokenCryptoId),
                ),
            );
        }

        analytics.report({
            type: events.tradeNavigateEvent.name,
            payload: {
                action: 'navigate',
                type: 'buy',
                from: 'earn-dashboard',
                networkSymbol,
                contractAddress: tokenAddress ?? undefined,
            },
        });

        dispatch(
            gotoThunk({
                routeName: 'wallet-trading-buy',
                params: {
                    symbol: networkSymbol,
                    accountIndex,
                    accountType,
                },
            }),
        );
    };

    const openYieldDepositFlow = (event: MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();

        const { account, vault } = opportunity;

        if (account) {
            startDeposit({ account, vault });
        }
    };

    const navigateToYieldWithdraw = (event: MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();

        const { account, vault } = opportunity;

        if (account) {
            startWithdraw({ account, vault });
        }
    };

    const isDepositDisabled = depositMessageSystem.isDisabled;
    const isWithdrawDisabled = withdrawMessageSystem.isDisabled;
    const isDepositNowDisabled = !opportunity.vault.status.enter || isDepositDisabled;
    const isDepositMoreDisabled =
        !opportunity.vault.status.enter || !hasAdditionalDepositAmount || isDepositDisabled;

    const yearlyRewardsProps = {
        symbol: opportunity.depositedSymbol,
        rewards: yearlyRewards,
        apy: opportunity.apyPercentage,
        tokenDecimals: opportunity.depositedDecimals,
        hasDisplayableDepositedAmount,
        formattedDepositedAmount,
        displaySymbol: opportunity.depositedSymbol,
    } as const;

    const potentialRewardsProps = {
        hasMaximumDeposited,
        hasPotentialRewards,
        symbol: opportunity.depositedSymbol,
        rewards: potentialRewards,
        apy: opportunity.apyPercentage,
        tokenDecimals: opportunity.depositedDecimals,
        formattedAdditionalDepositAmount,
        displaySymbol: opportunity.depositedSymbol,
    } as const;

    const actionButtonsProps = {
        hasDepositedBalance,
        hasAdditionalDepositAmount,
        isDepositMoreDisabled,
        isDepositDisabled,
        isDepositNowDisabled,
        isWithdrawDisabled,
        depositMessageContent: depositMessageSystem.content,
        withdrawMessageContent: withdrawMessageSystem.content,
        onDepositMore: openYieldDepositFlow,
        onWithdraw: navigateToYieldWithdraw,
        onDepositNow: openYieldDepositFlow,
        onBuy: navigateToTradingBuy,
    } as const;

    const accountCell = (
        <EarnAccountCell
            account={opportunity.account}
            symbol={opportunity.networkSymbol}
            iconToken={opportunity.vault.token}
            showAssetNetworkIcon
            subtitle={opportunity.vault.outputToken?.name ?? ''}
            tokenBalance={{
                value: opportunity.additionalDepositAmount,
                symbol: opportunity.depositedSymbol,
                contractAddress: opportunity.depositedContractAddress,
                decimals: opportunity.depositedDecimals,
            }}
        />
    );

    const apyCell = (
        <EarnYieldApyTooltip
            vault={opportunity.vault}
            apyPercentage={opportunity.apyPercentage}
            networkSymbol={opportunity.networkSymbol}
        />
    );

    if (isCardLayout) {
        return (
            <>
                <WrappedNativeFirmwareUpgradeModal firmwareModal={firmwareModal} />
                <Card
                    paddingType="small"
                    onClick={navigateToYieldVault}
                    data-testid={`@earn/dashboard/row/${opportunity.vault.id}`}
                >
                    <Column gap={12} width="100%">
                        <Row justifyContent="space-between" alignItems="flex-start">
                            {accountCell}
                            {apyCell}
                        </Row>

                        {hasRewardsData &&
                            (isBelowMobile ? (
                                <Column gap={4}>
                                    <EarnYieldYearlyRewards {...yearlyRewardsProps} />

                                    {!shouldSpanRewardsCells && (
                                        <>
                                            {hasApy && (
                                                <Icon
                                                    as={ArrowDownIcon}
                                                    intent="neutral"
                                                    priority="secondary"
                                                    size={20}
                                                />
                                            )}
                                            <EarnYieldPotentialRewards {...potentialRewardsProps} />
                                        </>
                                    )}
                                </Column>
                            ) : (
                                <Row alignItems="center">
                                    <Column flex="2">
                                        <EarnYieldYearlyRewards {...yearlyRewardsProps} />
                                    </Column>

                                    {!shouldSpanRewardsCells && (
                                        <>
                                            {hasApy && (
                                                <Column flex="1" alignItems="center">
                                                    <Icon
                                                        as={ArrowRightIcon}
                                                        intent="neutral"
                                                        priority="secondary"
                                                        size={20}
                                                    />
                                                </Column>
                                            )}
                                            <Column flex="2">
                                                <EarnYieldPotentialRewards
                                                    {...potentialRewardsProps}
                                                />
                                            </Column>
                                        </>
                                    )}
                                </Row>
                            ))}

                        <Row gap={8}>
                            <EarnYieldActionButtons {...actionButtonsProps} />
                        </Row>
                    </Column>
                </Card>
            </>
        );
    }

    return (
        <>
            <WrappedNativeFirmwareUpgradeModal firmwareModal={firmwareModal} />
            <Table.Row
                ref={setAnchorElement}
                onClick={navigateToYieldVault}
                isHighlighted={shouldHighlight}
                data-testid={`@earn/dashboard/row/${opportunity.vault.id}`}
            >
                <Table.Cell>{accountCell}</Table.Cell>

                <Table.Cell>{apyCell}</Table.Cell>

                {hasRewardsData ? (
                    <>
                        <Table.Cell colSpan={shouldSpanRewardsCells ? 2 : undefined}>
                            <Row width="100%" alignItems="center" justifyContent="space-between">
                                <EarnYieldYearlyRewards {...yearlyRewardsProps} />

                                {hasApy && (
                                    <Icon
                                        as={ArrowRightIcon}
                                        intent="neutral"
                                        priority="secondary"
                                        size={20}
                                    />
                                )}
                            </Row>
                        </Table.Cell>

                        {!shouldSpanRewardsCells && (
                            <Table.Cell>
                                <EarnYieldPotentialRewards {...potentialRewardsProps} />
                            </Table.Cell>
                        )}
                    </>
                ) : (
                    <Table.Cell colSpan={2} />
                )}

                <Table.Cell align="end">
                    <Row justifyContent="flex-end" gap={8}>
                        <EarnYieldActionButtons {...actionButtonsProps} />
                    </Row>
                </Table.Cell>
            </Table.Row>
        </>
    );
};
