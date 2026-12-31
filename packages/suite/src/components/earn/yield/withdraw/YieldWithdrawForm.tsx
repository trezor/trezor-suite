import { useEffect, useRef } from 'react';

import { FormattedCryptoAmount } from '@suite/amount';
import { injectDesktopAnalytics } from '@suite/analytics';
import { AssetSymbol } from '@suite/assets';
import { useIsFeeRefetchDisabled } from '@suite/fees';
import { Translation } from '@suite/intl';
import { events } from '@suite-common/analytics';
import { getNetwork } from '@suite-common/wallet-config';
import {
    getYieldFlowStepSequence,
    getYieldVaultContractAddress,
    getYieldWithdrawInputToken,
    splitYieldPendingTransaction,
    useFetchFees,
} from '@suite-common/wallet-core';
import { getApyBreakdown } from '@suite-common/wallet-utils';
import { Banner, Column, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';

import { useEarnDeviceStatus } from '#src/hooks/earn/useEarnDeviceStatus';
import { useMessageSystemWrappedNative } from '#src/hooks/suite/useMessageSystemWrappedNative';
import { useMessageSystemYield } from '#src/hooks/suite/useMessageSystemYield';
import { useIsAssetFirstHome } from '#src/views/home/useIsAssetFirstHome';

import { useYieldWithdrawContext } from './useYieldWithdrawContext';
import { YieldActionStep } from '../common/YieldActionStep';
import { YieldActionStepWarning } from '../common/YieldActionStepWarning';
import { YieldDisabledBanner } from '../common/YieldDisabledBanner';
import { YieldFlowCompleteWithdraw } from '../common/YieldFlowCompleteWithdraw';
import { YieldFlowStepList } from '../common/YieldFlowStepList';
import { YieldUnwrapStep } from '../common/YieldUnwrapStep';

export const YieldWithdrawForm = () => {
    const deviceStatus = useEarnDeviceStatus();
    const { analytics } = useServices(injectDesktopAnalytics);
    const isAssetFirstHome = useIsAssetFirstHome();

    const {
        account,
        vault,
        token,
        receiptToken,
        depositedAmount,
        depositedSharesAmount,
        withdrawalLimit,
        errorMessage,
        pendingTransaction,
        amountIssues,
        isSubmittingAction,
        operation,
        completedInput,
        completedOutput,
        selectMaxWithdraw,
        isMaxWithdrawInfoVisible,
        toggleWithdrawOperation,
        submitAction,
        submitUnwrap,
        skipUnwrap,
        openPendingTransaction,
        fiatToggle,
        setMaxAmount,
        flow,
    } = useYieldWithdrawContext();

    const isRefetchDisabled = useIsFeeRefetchDisabled();
    useFetchFees({ networkSymbol: account.symbol, isRefetchDisabled });

    const {
        isDisabled: isUnwrapDisabled,
        content: unwrapDisabledContent,
        variant: unwrapDisabledVariant,
    } = useMessageSystemWrappedNative('unwrap');

    const {
        isDisabled,
        content: disabledContent,
        variant: disabledVariant,
    } = useMessageSystemYield('withdraw', {
        vaultContractAddress: getYieldVaultContractAddress(vault),
    });

    const { actionPendingTransaction: withdrawPendingTransaction } = splitYieldPendingTransaction(
        pendingTransaction,
        'withdraw',
    );
    const unwrapPendingTransaction =
        pendingTransaction?.type === 'unwrap' ? pendingTransaction : undefined;
    const isWithdrawUnavailable = withdrawalLimit.type === 'unavailable';
    const isSharesInput = operation === 'redeem';
    const withdrawInputUnit = isSharesInput ? 'shares' : 'asset';
    const inputTokenSymbol = getYieldWithdrawInputToken({
        flowData: { account, vault, token, receiptToken },
        operation,
    }).symbol;
    const otherUnitTokenSymbol = isSharesInput ? token.symbol : receiptToken.symbol;
    const isAmountTooHigh = amountIssues.includes('amount-too-high');
    const isAmountInvalidDecimals = amountIssues.includes('amount-invalid-decimals');
    const hasBlockingAmountIssue = amountIssues.length > 0;

    const withdrawActionToken = operation === 'redeem' ? receiptToken : token;
    // Approximate fiat value shown under the amount input, from the token's own rate.
    const actionApproxFiat = {
        symbol: withdrawActionToken.networkSymbol,
        tokenContractAddress: withdrawActionToken.contractAddress,
    };
    const unwrapApproxFiat = {
        symbol: token.networkSymbol,
        tokenContractAddress: token.contractAddress,
    };
    const sequence = getYieldFlowStepSequence({
        flowType: 'withdraw',
        isWrappedNativeVault: flow.isWrappedNativeVault,
    });

    const shouldCheckWithdrawAmount = !isAmountInvalidDecimals && !withdrawPendingTransaction;
    const shouldCheckUnwrapAmount = !isAmountInvalidDecimals && !unwrapPendingTransaction;

    const handleOnWithdraw = () => {
        if (isDisabled || isWithdrawUnavailable || hasBlockingAmountIssue) return;

        const apyBreakdown = getApyBreakdown(vault.rewardRate?.components);
        analytics.report({
            type: events.yieldWithdrawEvent.name,
            payload: {
                type: 'withdraw',
                operation,
                action: 'continue',
                deviceStatus,
                networkSymbol: token.networkSymbol,
                vaultId: vault.id,
                wrappedNative: flow.isWrappedNativeVault,
                ...(apyBreakdown && { apyBreakdown }),
            },
        });

        submitAction();
    };

    const handleOnUnwrap = () => {
        analytics.report({
            type: events.yieldWithdrawEvent.name,
            payload: {
                type: 'unwrap',
                operation,
                action: 'continue',
                deviceStatus,
                networkSymbol: token.networkSymbol,
                vaultId: vault.id,
            },
        });

        submitUnwrap();
    };

    const handleOnSkipUnwrap = () => {
        analytics.report({
            type: events.yieldWithdrawEvent.name,
            payload: {
                type: 'unwrap',
                operation,
                action: 'skip',
                networkSymbol: token.networkSymbol,
                vaultId: vault.id,
            },
        });

        skipUnwrap();
    };

    const handleToggleWithdrawInputUnit = () => {
        const nextUnit = withdrawInputUnit === 'shares' ? 'asset' : 'shares';

        analytics.report({
            type: events.yieldInteractionEvent.name,
            payload: {
                element: 'withdraw-unit-toggle',
                value: nextUnit,
                networkSymbol: token.networkSymbol,
                vaultId: vault.id,
            },
        });

        toggleWithdrawOperation();
    };

    // Fire once per form mount when the user first hits the insufficient-funds banner
    // (no actionable button on this banner, so impression is the only signal available).
    const hasFiredInsufficientFundsRef = useRef(false);
    const showsInsufficientFunds =
        shouldCheckWithdrawAmount && withdrawalLimit.type === 'unlimited' && isAmountTooHigh;

    useEffect(() => {
        if (!showsInsufficientFunds || hasFiredInsufficientFundsRef.current) {
            return;
        }
        hasFiredInsufficientFundsRef.current = true;

        analytics.report({
            type: events.yieldInteractionEvent.name,
            payload: {
                element: 'insufficient-funds-banner',
                networkSymbol: token.networkSymbol,
                vaultId: vault.id,
            },
        });
    }, [showsInsufficientFunds, analytics, token.networkSymbol, vault.id]);

    const handleMaxClick = () => {
        analytics.report({
            type: events.yieldInteractionEvent.name,
            payload: {
                element: 'withdraw-max',
                value: withdrawInputUnit,
                networkSymbol: token.networkSymbol,
                vaultId: vault.id,
            },
        });

        selectMaxWithdraw();
    };

    const getWithdrawWarning = () => {
        if (
            !withdrawPendingTransaction &&
            !isSubmittingAction &&
            withdrawalLimit.type !== 'unlimited'
        ) {
            return (
                <Banner
                    intent="info"
                    data-testid="@yield/form/withdrawal-limit"
                    description={
                        withdrawalLimit.type === 'partial' ? (
                            <Translation
                                id="TR_EARN_YIELD_WITHDRAWAL_LIMIT"
                                values={{
                                    amount: (
                                        <FormattedCryptoAmount
                                            value={withdrawalLimit.amount}
                                            networkSymbol={token.symbol}
                                            tokenDecimals={token.decimals}
                                        />
                                    ),
                                }}
                            />
                        ) : (
                            <Translation id="TR_EARN_YIELD_WITHDRAWALS_PAUSED" />
                        )
                    }
                />
            );
        }

        if (showsInsufficientFunds) {
            return <YieldActionStepWarning isInsufficientFunds />;
        }

        if (isMaxWithdrawInfoVisible) {
            return (
                <Banner
                    intent="info"
                    data-testid="@yield/form/max-withdraw-info"
                    description={
                        <Translation
                            id="TR_EARN_YIELD_MAX_WITHDRAW_INFO"
                            values={{ receiptTokenSymbol: receiptToken.symbol }}
                        />
                    }
                />
            );
        }

        return undefined;
    };

    return (
        <Column width="100%" alignItems="center">
            <Column gap={24} width="100%" maxWidth={500}>
                {flow.currentStep !== 'complete' && (
                    <>
                        <Text typographyStyle="headline-md">
                            <Translation id="TR_EARN_YIELD_WITHDRAW_TITLE" />
                        </Text>

                        {isDisabled && (
                            <YieldDisabledBanner
                                type="withdraw"
                                content={disabledContent}
                                variant={disabledVariant}
                            />
                        )}

                        {errorMessage && (
                            <Banner
                                intent="warning"
                                description={<Translation id={errorMessage} />}
                            />
                        )}
                    </>
                )}

                <YieldFlowStepList
                    sequence={sequence}
                    currentStep={flow.currentStep}
                    hasStepList={sequence.includes('unwrap')}
                    steps={{
                        action: {
                            title: <Translation id="TR_EARN_YIELD_WITHDRAW_ASSETS" />,
                            content: () => (
                                <YieldActionStep
                                    flowType="withdraw"
                                    token={withdrawActionToken}
                                    approxFiat={actionApproxFiat}
                                    summaryValue={
                                        <FormattedCryptoAmount
                                            value={
                                                isSharesInput
                                                    ? depositedSharesAmount
                                                    : depositedAmount
                                            }
                                            networkSymbol={inputTokenSymbol}
                                        />
                                    }
                                    warning={getWithdrawWarning()}
                                    isDisabled={
                                        isDisabled ||
                                        isWithdrawUnavailable ||
                                        hasBlockingAmountIssue ||
                                        isSubmittingAction ||
                                        !!withdrawPendingTransaction
                                    }
                                    isPending={isSubmittingAction}
                                    pendingTransaction={withdrawPendingTransaction}
                                    unitToggle={
                                        // The unit is part of the transaction being signed.
                                        !isDisabled && !isWithdrawUnavailable && !isSubmittingAction
                                            ? {
                                                  otherTokenSymbol: otherUnitTokenSymbol,
                                                  onClick: handleToggleWithdrawInputUnit,
                                              }
                                            : undefined
                                    }
                                    onMaxClick={isWithdrawUnavailable ? undefined : handleMaxClick}
                                    onSubmit={handleOnWithdraw}
                                    onPendingTxClick={openPendingTransaction}
                                />
                            ),
                        },
                        unwrap: {
                            title: (
                                <Translation
                                    id="TR_EARN_YIELD_UNWRAP_TITLE"
                                    values={{
                                        tokenSymbol: token.symbol,
                                        nativeSymbol: (
                                            <AssetSymbol networkSymbol={account.symbol} />
                                        ),
                                    }}
                                />
                            ),
                            description: isAssetFirstHome ? (
                                <Translation
                                    id="TR_EARN_YIELD_UNWRAP_ASSET_DETAIL_DESCRIPTION"
                                    values={{ tokenSymbol: token.symbol }}
                                />
                            ) : (
                                <Translation
                                    id="TR_EARN_YIELD_UNWRAP_DESCRIPTION"
                                    values={{
                                        tokenSymbol: token.symbol,
                                        networkName: getNetwork(account.symbol).name,
                                    }}
                                />
                            ),
                            // Unwrapping may be disabled remotely; skipping it stays available so the
                            // user can finish the flow and keep the wrapped token. The yield withdraw
                            // kill-switch does not apply here: the withdrawal has already happened, and
                            // gating this step would strand a resumable session before `complete`.
                            content: () => (
                                <Column gap={16}>
                                    {isUnwrapDisabled && (
                                        <YieldDisabledBanner
                                            type="unwrap"
                                            content={unwrapDisabledContent}
                                            variant={unwrapDisabledVariant}
                                        />
                                    )}
                                    <YieldUnwrapStep
                                        tokenSymbol={token.symbol}
                                        tokenDecimals={token.decimals}
                                        tokenBalance={token.balance}
                                        approxFiat={unwrapApproxFiat}
                                        fiatToggle={fiatToggle}
                                        onMaxClick={() => setMaxAmount(token.balance)}
                                        isSubmitting={isSubmittingAction}
                                        isSubmitDisabled={
                                            isUnwrapDisabled || hasBlockingAmountIssue
                                        }
                                        warning={
                                            shouldCheckUnwrapAmount && isAmountTooHigh ? (
                                                <YieldActionStepWarning isInsufficientFunds />
                                            ) : undefined
                                        }
                                        pendingTransaction={unwrapPendingTransaction}
                                        onSubmit={handleOnUnwrap}
                                        onSkip={handleOnSkipUnwrap}
                                        onPendingTxClick={openPendingTransaction}
                                    />
                                </Column>
                            ),
                        },
                        complete: {
                            isListItem: false,
                            content: () => (
                                <YieldFlowCompleteWithdraw
                                    input={completedInput}
                                    output={completedOutput}
                                    vaultId={vault.id}
                                />
                            ),
                        },
                    }}
                />
            </Column>
        </Column>
    );
};
