import { type MouseEvent } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { FirmwareUpgradeNeededModal } from '@suite/firmware-upgrade';
import { useTranslation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { gotoThunk } from '@suite/router';
import { events as sharedEvents } from '@suite-common/analytics';
import { selectSelectedDevice } from '@suite-common/device';
import { useFormatters } from '@suite-common/formatters';
import { EarnFlow, EarnProvider } from '@suite-common/suite-types/src/staking';
import {
    getTradingPrefilledFromAccountData,
    toTokenCryptoId,
    tradingActions,
} from '@suite-common/trading';
import {
    getYieldVaultContractAddress,
    isYieldDepositAvailable,
    isYieldSupported,
} from '@suite-common/wallet-core';
import { getContractAddressForNetworkSymbol } from '@suite-common/wallet-utils';
import { Card, Column, Icon, Row, Table, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { ArrowDownIcon, ArrowRightIcon } from '@trezor/icons';
import { isWrappedNativeToken } from '@trezor/network-ethereum-suite-common';
import { injectDispatch } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { useFirmwareUpgradeModal } from '#src/hooks/suite/useFirmwareUpgradeModal';
import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';
import { useMessageSystemYield } from '#src/hooks/suite/useMessageSystemYield';
import { useSelector } from '#src/hooks/suite/useSelector';

import { EarnYieldActionButtons } from './EarnYieldActionButtons';
import { EarnYieldApyTooltip } from './EarnYieldApyTooltip';
import { EarnYieldPotentialRewards } from './EarnYieldPotentialRewards';
import { EarnYieldYearlyRewards } from './EarnYieldYearlyRewards';
import { type YieldAccountOpportunity } from './types';
import { getEarnRouteParams } from '../../utils/getEarnRouteParams';
import { useOpenYieldVault } from '../../yield/hooks/useOpenYieldVault';
import { useReportYieldNavigation } from '../../yield/hooks/useReportYieldNavigation';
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
    const reportYieldNavigation = useReportYieldNavigation();
    const { CryptoAmountFormatter } = useFormatters();
    const { translationString } = useTranslation();
    const { isBelowMobile } = useLayoutSize();
    const selectedDevice = useSelector(selectSelectedDevice);
    const isFirmwareOutdated = !isYieldSupported(selectedDevice, {
        vaultToken: {
            networkSymbol: opportunity.networkSymbol,
            contractAddress: opportunity.vault.token.address,
        },
    });
    const { isFirmwareModalOpen, openFirmwareModal, closeFirmwareModal, updateFirmware } =
        useFirmwareUpgradeModal();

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

    const isDepositPaused = !isYieldDepositAvailable(opportunity.vault);
    const isDepositDisabled = depositMessageSystem.isDisabled || isDepositPaused;
    const hasDepositedBalance = opportunity.hasVaultPosition;
    const hasDisplayableDepositedAmount = new BigNumber(opportunity.depositedAmount).gt(0);
    const hasAdditionalDepositAmount = new BigNumber(opportunity.additionalDepositAmount).gt(0);
    const hasRewardsData =
        opportunity.hasRewardsData && (!isDepositDisabled || hasDepositedBalance);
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
    const shouldSpanRewardsCells =
        isDepositDisabled || (!hasApy && !hasPotentialRewards && !hasMaximumDeposited);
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

    const yieldContext = {
        id: opportunity.vault.id,
        vaultAddress: vaultContractAddress ?? undefined,
        tokenContractAddress: opportunity.vault.token.address ?? undefined,
    };

    const openYieldDepositFlow = (event: MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();

        if (!opportunity.account) {
            return;
        }

        if (isFirmwareOutdated) {
            analytics.report({
                type: sharedEvents.yieldDepositEvent.name,
                payload: {
                    action: 'continue',
                    type: 'firmware-upgrade-needed-modal',
                    networkSymbol: opportunity.account.symbol,
                    vaultId: opportunity.vault.id,
                },
            });
            openFirmwareModal();

            return;
        }

        reportYieldNavigation({
            action: 'continue',
            from: 'earn-dashboard',
            to: 'deposit-in-a-nutshell-modal',
            networkSymbol: opportunity.account.symbol,
            vaultId: opportunity.vault.id,
        });

        dispatch(
            openModal({
                type: 'earn-in-a-nutshell',
                flow: EarnFlow.Yield,
                provider: EarnProvider.Morpho,
                account: opportunity.account,
                analyticsStep: 'earn-dashboard',
                yieldContext,
            }),
        );
    };

    const navigateToYieldWithdraw = (event: MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();

        if (!opportunity.account || !vaultContractAddress) {
            return;
        }

        if (isFirmwareOutdated) {
            analytics.report({
                type: sharedEvents.yieldWithdrawEvent.name,
                payload: {
                    action: 'continue',
                    type: 'firmware-upgrade-needed-modal',
                    networkSymbol: opportunity.account.symbol,
                    vaultId: opportunity.vault.id,
                },
            });
            openFirmwareModal();

            return;
        }

        reportYieldNavigation({
            action: 'continue',
            from: 'earn-dashboard',
            to: 'withdraw-form',
            networkSymbol: opportunity.account.symbol,
            vaultId: opportunity.vault.id,
        });

        dispatch(
            gotoThunk({
                routeName: 'earn-yield-withdraw',
                params: getEarnRouteParams({
                    account: opportunity.account,
                    vaultAddress: vaultContractAddress,
                }),
            }),
        );
    };

    const firmwareModal = isFirmwareModalOpen && (
        <FirmwareUpgradeNeededModal
            onClose={closeFirmwareModal}
            onUpdate={updateFirmware}
            featureName={translationString('TR_EARN_DEFI_YIELD')}
        />
    );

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
        isDepositDisabled,
        isWithdrawDisabled: withdrawMessageSystem.isDisabled,
        depositMessageContent:
            isDepositPaused && !depositMessageSystem.isDisabled
                ? translationString('TR_EARN_YIELD_DEPOSITS_PAUSED')
                : depositMessageSystem.content,
        withdrawMessageContent: withdrawMessageSystem.content,
        onDepositMore: openYieldDepositFlow,
        onWithdraw: navigateToYieldWithdraw,
        onDepositNow: openYieldDepositFlow,
        onBuy: navigateToTradingBuy,
    } as const;

    const pausedNotice = !hasRewardsData && isDepositPaused && (
        <Text intent="neutral" priority="secondary">
            {actionButtonsProps.depositMessageContent}
        </Text>
    );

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

    const apyCell = (!isDepositDisabled || hasDepositedBalance) && (
        <EarnYieldApyTooltip
            vault={opportunity.vault}
            apyPercentage={opportunity.apyPercentage}
            networkSymbol={opportunity.networkSymbol}
        />
    );

    if (isCardLayout) {
        return (
            <>
                {firmwareModal}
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

                        {pausedNotice}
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
            {firmwareModal}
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

                                {hasApy && !shouldSpanRewardsCells && (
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
                    <Table.Cell colSpan={2}>{pausedNotice}</Table.Cell>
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
