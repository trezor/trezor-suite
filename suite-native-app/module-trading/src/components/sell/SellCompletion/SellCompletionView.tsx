import { type ReactNode } from 'react';
import { LinearTransition } from 'react-native-reanimated';
import { useSelector } from 'react-redux';

import type { SellFiatTrade } from 'invity-api';

import { AnimatedVStack, AnimatedView, BannerInline } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { selectTradingProviderConfirmationStatus } from '@suite-native/trading-state';

import { TradingPreviewInfoCard } from '../../general/TradingPreview/TradingPreviewInfoCard';
import { SellFromAccountCard } from '../SellFromAccountCard';
import { SellCompletionFeeInfo } from './SellCompletionFeeInfo';

export type SellCompletionViewProps = {
    quote: SellFiatTrade;
    txnErrorString: ReactNode;
    shouldShowFee: boolean;
};

export const SellCompletionView = ({
    quote,
    txnErrorString,
    shouldShowFee,
}: SellCompletionViewProps) => {
    const providerConfirmationStatus = useSelector(selectTradingProviderConfirmationStatus);
    const isTxnError = !!txnErrorString;

    const isFeeInfoVisible =
        shouldShowFee && !quote.error && providerConfirmationStatus === 'confirmation_success';
    const isErrorBannerVisible = isTxnError && !isFeeInfoVisible;

    return (
        <AnimatedVStack spacing="sp16" layout={LinearTransition}>
            {isErrorBannerVisible && (
                <AnimatedView>
                    <BannerInline intent="critical" title={txnErrorString} />
                </AnimatedView>
            )}
            <SellFromAccountCard quote={quote} />
            <TradingPreviewInfoCard
                quote={quote}
                tradingType="sell"
                fiatAmountLabel={<Translation id="moduleTrading.tradingSellPreviewScreen.youGet" />}
                feeRow={isFeeInfoVisible ? <SellCompletionFeeInfo quote={quote} /> : undefined}
            />
        </AnimatedVStack>
    );
};
