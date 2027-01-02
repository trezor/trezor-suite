import { type ReactNode } from 'react';

import { type YieldFlowCompleteRewardItem } from '@suite-common/wallet-core';
import { Box, HStack, Text, VStack } from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import { TokenIcon } from '@suite-native/tokens';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { YieldClaimRewardRow, getYieldClaimRewardFiatAmount } from './YieldClaimRewardRow';
import { YieldFormattedAmount, type YieldFormattedAmountValue } from './YieldFormattedAmount';
import { type EarnCompleteSummaryRow } from '../earn/EarnCompleteScreenContent';

type YieldCompleteAmountValueParams = {
    accountSymbol: NetworkSymbol;
    amount: YieldFormattedAmountValue;
    numberOfLines?: 1 | 2;
    isExactTokenAmount?: boolean;
};

const getYieldCompleteAmountValue = ({
    accountSymbol,
    amount,
    numberOfLines = 2,
    isExactTokenAmount,
}: YieldCompleteAmountValueParams): ReactNode => (
    <HStack spacing="sp4" alignItems="center" flexShrink={1}>
        <TokenIcon
            networkSymbol={accountSymbol}
            contractAddress={amount.tokenContract ?? undefined}
            size="extraSmall"
        />
        <Box flexShrink={1}>
            {amount.value ? (
                <YieldFormattedAmount
                    {...amount}
                    networkSymbol={accountSymbol}
                    isExactTokenAmount={isExactTokenAmount}
                    variant="body-md-strong"
                    color="contentPrimary"
                    adjustsFontSizeToFit={isExactTokenAmount}
                    numberOfLines={numberOfLines}
                    textAlign="right"
                />
            ) : (
                <Text variant="body-md-strong">—</Text>
            )}
        </Box>
    </HStack>
);

type GetYieldDepositCompleteRowsParams = {
    accountSymbol: NetworkSymbol;
    apyValue: ReactNode;
    receivedAmount: YieldFormattedAmountValue;
    sentAmount: YieldFormattedAmountValue;
};

export const getYieldCompleteStatusRow = (): EarnCompleteSummaryRow => ({
    key: 'status',
    label: <Translation id="earn.yieldCompleteScreen.status" />,
    value: (
        <HStack spacing="sp4" alignItems="center">
            <Icon name="checkCircle" size="mediumLarge" color="contentBrand" />
            <Text variant="body-md" color="contentBrand">
                <Translation id="earn.yieldCompleteScreen.completed" />
            </Text>
        </HStack>
    ),
});

export const getYieldDepositCompleteRows = ({
    accountSymbol,
    apyValue,
    receivedAmount,
    sentAmount,
}: GetYieldDepositCompleteRowsParams): EarnCompleteSummaryRow[] => [
    getYieldCompleteStatusRow(),
    ...(apyValue
        ? [
              {
                  key: 'apy',
                  label: <Translation id="earn.yieldCompleteScreen.apy" />,
                  value: apyValue,
              },
          ]
        : []),
    {
        key: 'sent',
        label: <Translation id="earn.yieldCompleteScreen.deposited" />,
        value: getYieldCompleteAmountValue({
            accountSymbol,
            amount: sentAmount,
        }),
    },
    {
        key: 'received',
        label: <Translation id="earn.yieldCompleteScreen.received" />,
        value: getYieldCompleteAmountValue({
            accountSymbol,
            amount: receivedAmount,
        }),
    },
];

type GetYieldWithdrawCompleteRowsParams = {
    accountSymbol: NetworkSymbol;
    receivedAmount: YieldFormattedAmountValue;
    withdrawalAmount: YieldFormattedAmountValue;
};

export const getYieldWithdrawCompleteRows = ({
    accountSymbol,
    receivedAmount,
    withdrawalAmount,
}: GetYieldWithdrawCompleteRowsParams): EarnCompleteSummaryRow[] => [
    getYieldCompleteStatusRow(),
    {
        key: 'sent',
        label: <Translation id="earn.yieldCompleteScreen.sent" />,
        value: getYieldCompleteAmountValue({
            accountSymbol,
            amount: withdrawalAmount,
            numberOfLines: 1,
        }),
    },
    {
        key: 'received',
        label: <Translation id="earn.yieldCompleteScreen.received" />,
        value: getYieldCompleteAmountValue({
            accountSymbol,
            amount: receivedAmount,
            numberOfLines: 1,
            isExactTokenAmount: true,
        }),
    },
];

type GetWrappedNativeCompleteRowsParams = {
    accountSymbol: NetworkSymbol;
    receivedAmount: YieldFormattedAmountValue;
    sentAmount: YieldFormattedAmountValue;
};

export const getWrappedNativeCompleteRows = ({
    accountSymbol,
    receivedAmount,
    sentAmount,
}: GetWrappedNativeCompleteRowsParams): EarnCompleteSummaryRow[] => [
    getYieldCompleteStatusRow(),
    {
        key: 'sent',
        label: <Translation id="earn.yieldCompleteScreen.sent" />,
        value: getYieldCompleteAmountValue({
            accountSymbol,
            amount: sentAmount,
        }),
    },
    {
        key: 'received',
        label: <Translation id="earn.yieldCompleteScreen.received" />,
        value: getYieldCompleteAmountValue({
            accountSymbol,
            amount: receivedAmount,
        }),
    },
];

export const getYieldClaimCompleteRows = (
    rewards: YieldFlowCompleteRewardItem[],
): EarnCompleteSummaryRow[] => [
    getYieldCompleteStatusRow(),
    {
        key: 'rewards',
        label: <Translation id="earn.yieldCompleteScreen.rewards" />,
        content: (
            <VStack spacing="sp12">
                {rewards.map((reward, index) => (
                    <YieldClaimRewardRow
                        key={`${reward.token.contractAddress ?? reward.token.symbol}:${index}`}
                        amount={reward.value}
                        fiatAmount={getYieldClaimRewardFiatAmount(reward.fiatValue)}
                        networkSymbol={reward.token.networkSymbol}
                        tokenContractAddress={reward.token.contractAddress ?? undefined}
                    />
                ))}
            </VStack>
        ),
    },
];
