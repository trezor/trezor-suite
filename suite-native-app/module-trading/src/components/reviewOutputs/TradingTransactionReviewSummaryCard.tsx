import { type LayoutChangeEvent, View } from 'react-native';
import { useSelector } from 'react-redux';

import { type DeviceKey } from '@suite-common/suite-types';
import { type TokenAddress, toTokenAddress } from '@suite-common/tokens';
import { getNetwork } from '@suite-common/wallet-config';
import { type SendRootState, selectSendPrecomposedTx } from '@suite-common/wallet-core';
import { type AccountKey, type TransactionReviewSummaryOutput } from '@suite-common/wallet-types';
import { VStack } from '@suite-native/atoms';
import { useTranslate } from '@suite-native/intl';
import type { ExchangeFlowType } from '@suite-native/navigation';
import {
    type TransactionReviewOutputsState,
    selectIsClearSignedTradingSwap,
} from '@suite-native/transaction-management';
import {
    TransactionReviewOutputCard,
    TransactionReviewOutputItemValues,
    isNonCardanoNetworkWithTokens,
} from '@suite-native/transaction-review';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

export interface TradingTransactionReviewSummaryCardProps {
    accountKey: AccountKey;
    deviceKey: DeviceKey | undefined;
    symbol: NetworkSymbol;
    onLayout: (event: LayoutChangeEvent) => void;
    tokenContract?: TokenAddress;
    summaryOutput?: TransactionReviewSummaryOutput;
    flowType?: ExchangeFlowType;
}

type BitcoinValuesProps = {
    accountKey: AccountKey;
    totalSpent: string;
    fee: string;
};

type TokenEnabledValuesProps = {
    tokenContract?: TokenAddress;
    flowType?: ExchangeFlowType;
    isClearSignedTradingSwap: boolean;
} & BitcoinValuesProps;

const BitcoinValues = ({ accountKey, totalSpent, fee }: BitcoinValuesProps) => (
    <>
        <TransactionReviewOutputItemValues
            accountKey={accountKey}
            value={totalSpent}
            translationKey="transactionManagement.review.outputs.summary.totalAmount"
        />
        <TransactionReviewOutputItemValues
            accountKey={accountKey}
            value={fee}
            translationKey="transactionManagement.review.outputs.summary.fee"
        />
    </>
);

const TokenEnabledValues = ({
    accountKey,
    totalSpent,
    fee,
    tokenContract,
    flowType,
    isClearSignedTradingSwap,
}: TokenEnabledValuesProps) => {
    let amount: string | undefined;

    if (!flowType || flowType === 'swap') {
        amount = tokenContract ? totalSpent : BigNumber(totalSpent).minus(fee).toString();
    }

    return (
        <>
            {!!amount && !isClearSignedTradingSwap && (
                <TransactionReviewOutputItemValues
                    accountKey={accountKey}
                    value={amount}
                    tokenContract={tokenContract}
                    translationKey="transactionManagement.review.outputs.summary.amount"
                />
            )}
            <TransactionReviewOutputItemValues
                accountKey={accountKey}
                value={fee}
                translationKey="transactionManagement.review.outputs.summary.maxFee"
            />
        </>
    );
};

export const TradingTransactionReviewSummaryCard = ({
    accountKey,
    deviceKey,
    symbol,
    onLayout,
    tokenContract,
    summaryOutput,
    flowType,
}: TradingTransactionReviewSummaryCardProps) => {
    const { translate } = useTranslate();

    const isClearSignedTradingSwap = useSelector((state: TransactionReviewOutputsState) =>
        selectIsClearSignedTradingSwap(state, accountKey, deviceKey),
    );
    const composedTokenContract = useSelector(
        (state: SendRootState) => selectSendPrecomposedTx(state)?.token?.contract,
    );
    const amountTokenContract =
        getNetwork(symbol).networkType === 'ethereum' ? composedTokenContract : tokenContract;

    if (!summaryOutput) {
        return null;
    }
    const { state, totalSpent, fee } = summaryOutput;

    return (
        <View onLayout={onLayout}>
            <TransactionReviewOutputCard
                title={translate('transactionManagement.review.outputs.summary.label')}
                outputState={state}
            >
                <VStack spacing="sp16">
                    {isNonCardanoNetworkWithTokens(symbol) ? (
                        <TokenEnabledValues
                            accountKey={accountKey}
                            totalSpent={totalSpent}
                            fee={fee}
                            tokenContract={
                                amountTokenContract
                                    ? toTokenAddress(amountTokenContract)
                                    : undefined
                            }
                            flowType={flowType}
                            isClearSignedTradingSwap={isClearSignedTradingSwap}
                        />
                    ) : (
                        <BitcoinValues accountKey={accountKey} totalSpent={totalSpent} fee={fee} />
                    )}
                </VStack>
            </TransactionReviewOutputCard>
        </View>
    );
};
