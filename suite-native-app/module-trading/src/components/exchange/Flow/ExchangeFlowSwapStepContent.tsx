import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import type { ExchangeTrade } from 'invity-api';

import { type DeviceKey } from '@suite-common/suite-types';
import { hasEip712SignData } from '@suite-common/trading';
import { Divider, Text } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { CurrentStepCardHeader } from '@suite-native/step-cards';
import { TradingHistoryDetailAssetRow } from '@suite-native/trading-history';
import { selectExchangeSelectedSendAccount } from '@suite-native/trading-state';

import { ExchangeEIP712Info } from './ExchangeEIP712Info';
import { ExchangeFlowSwapStepBanners } from './ExchangeFlowSwapStepBanners';
import { useExchangeSwapAssets } from '../../../hooks/exchange/useExchangeSwapAssets';
import { ProviderInfoRow } from '../../general/TradeInfo/ProviderInfoRow';
import { TradeFeeInfoRow } from '../../general/TradeInfo/TradeFeeInfoRow';
import { ExchangePreviewSimulationInfo } from '../ExchangePreview/ExchangePreviewSimulationInfo';
import { ExchangeSlippagePicker } from '../ExchangePreview/ExchangeSlippagePicker';

export type ExchangeFlowSwapStepContentProps = {
    deviceKey: DeviceKey | undefined;
    quote: ExchangeTrade | undefined;
    txnErrorString: ReactNode | null;
    onSignTransactionNavigation: () => void;
    onSlippageConfirmed: () => Promise<void>;
};

export const ExchangeFlowSwapStepContent = ({
    deviceKey,
    quote,
    txnErrorString,
    onSignTransactionNavigation,
    onSlippageConfirmed,
}: ExchangeFlowSwapStepContentProps) => {
    const sendAccount = useSelector(selectExchangeSelectedSendAccount);
    const { payAsset, getAsset } = useExchangeSwapAssets(quote, deviceKey);

    const isEip712Order = hasEip712SignData(quote);
    // A signed EIP-712 order or an errored quote has no transaction to pay a fee for.
    const isFeeVisible = !isEip712Order && !quote?.error;
    const isFeeRowVisible = isFeeVisible && !!sendAccount;
    // The fee row shows the transaction error itself.
    const isErrorBannerVisible = !!txnErrorString && !isFeeRowVisible;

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
            {isEip712Order && <ExchangeEIP712Info />}
            {isFeeRowVisible && (
                <>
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
                txnErrorString={txnErrorString}
                isErrorBannerVisible={isErrorBannerVisible}
                onSignTransactionNavigation={onSignTransactionNavigation}
            />
        </>
    );
};
