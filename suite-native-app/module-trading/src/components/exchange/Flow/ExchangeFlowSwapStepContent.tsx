import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import type { ExchangeTrade } from 'invity-api';

import { hasEip712SignData } from '@suite-common/trading';
import { Divider, Text } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { CurrentStepCardHeader } from '@suite-native/step-cards';
import { TradingHistoryDetailAssetRow } from '@suite-native/trading-history';
import { selectExchangeSelectedSendAccount } from '@suite-native/trading-state';

import { ExchangeFlowSwapStepBanners } from './ExchangeFlowSwapStepBanners';
import { useExchangeSwapAssets } from '../../../hooks/exchange/useExchangeSwapAssets';
import { ProviderInfoRow } from '../../general/TradeInfo/ProviderInfoRow';
import { TradeFeeInfoRow } from '../../general/TradeInfo/TradeFeeInfoRow';
import { ExchangePreviewSimulationInfo } from '../ExchangePreview/ExchangePreviewSimulationInfo';
import { ExchangeSlippagePicker } from '../ExchangePreview/ExchangeSlippagePicker';

export type ExchangeFlowSwapStepContentProps = {
    quote: ExchangeTrade | undefined;
    txnErrorString: ReactNode | null;
    onSignTransactionNavigation: () => void;
    onSlippageConfirmed: () => Promise<void>;
};

export const ExchangeFlowSwapStepContent = ({
    quote,
    txnErrorString,
    onSignTransactionNavigation,
    onSlippageConfirmed,
}: ExchangeFlowSwapStepContentProps) => {
    const sendAccount = useSelector(selectExchangeSelectedSendAccount);
    const { payAsset, getAsset } = useExchangeSwapAssets(quote);

    // A signed EIP-712 order or an errored quote has no transaction to pay a fee for.
    const isFeeVisible = !hasEip712SignData(quote) && !quote?.error;
    // The fee row shows the transaction error itself.
    const isErrorBannerVisible = !!txnErrorString && !isFeeVisible;

    return (
        <>
            <CurrentStepCardHeader>
                <Text variant="headline-sm">
                    <Translation id="moduleTrading.tradingExchangeFlowScreen.swapStep.title" />
                </Text>
                <ExchangePreviewSimulationInfo />
            </CurrentStepCardHeader>
            {!!payAsset && <TradingHistoryDetailAssetRow asset={payAsset} side="pay" />}
            {!!getAsset && <TradingHistoryDetailAssetRow asset={getAsset} side="get" />}
            <ProviderInfoRow
                exchange={quote?.exchange}
                tradingType="exchange"
                verticalPadding="sp18"
            />
            {isFeeVisible && !!sendAccount && (
                <>
                    {/* The provider row draws its own top border, the fee row does not. */}
                    <Divider testID="@exchange-flow/swap/fee-divider" />
                    <TradeFeeInfoRow
                        trade={quote}
                        accountKey={sendAccount.key}
                        tradingType="exchange"
                        baseValueOnly
                        verticalPadding="sp18"
                    />
                </>
            )}
            <ExchangeSlippagePicker quote={quote} onSlippageConfirmed={onSlippageConfirmed} />
            <ExchangeFlowSwapStepBanners
                exchange={quote?.exchange}
                txnErrorString={txnErrorString}
                isErrorBannerVisible={isErrorBannerVisible}
                onSignTransactionNavigation={onSignTransactionNavigation}
            />
        </>
    );
};
