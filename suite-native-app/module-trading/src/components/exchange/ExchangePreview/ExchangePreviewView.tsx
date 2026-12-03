import { type ReactNode, memo } from 'react';
import { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSelector } from 'react-redux';

import type { ExchangeTrade } from 'invity-api';

import {
    type TradingBridgeSpeed,
    type TradingRootState,
    hasEip712SignData,
    selectTradingProviderKycPolicy,
} from '@suite-common/trading';
import { AnimatedVStack, AnimatedView, BannerInline, VStack } from '@suite-native/atoms';
import { Translation, useTranslate } from '@suite-native/intl';
import { KycPolicyWarning, hasKycPolicyWarning } from '@suite-native/trading-provider-utils';

import { BridgeSpeedPicker } from './BridgeSpeed/BridgeSpeedPicker';
import { ExchangeEIP712Info } from './ExchangeEIP712Info';
import { ExchangeFromAccountTradePreviewCard } from './ExchangeFromAccountTradePreviewCard';
import { ExchangeInfo } from './ExchangeInfo';
import { ExchangePreviewIssueBanner } from './ExchangePreviewIssueBanner';
import { ExchangeSlippagePicker } from './ExchangeSlippagePicker';
import { ExchangeToAccountTradePreviewCard } from './ExchangeToAccountTradePreviewCard';
import { LastErrorMessage } from '../../general/Error/LastErrorMessage';

export type ExchangePreviewViewProps = {
    quote: ExchangeTrade | undefined;
    txnErrorString: ReactNode | null;
    onSignTransactionNavigation: () => void;
    onSlippageConfirmed: () => Promise<void>;
    onBridgeSpeedChange: (bridgeSpeed: TradingBridgeSpeed) => void;
    isConfirmingTrade?: boolean;
    isApproved?: boolean;
};

export const ExchangePreviewView = memo(
    ({
        quote,
        txnErrorString,
        onSignTransactionNavigation,
        onSlippageConfirmed,
        onBridgeSpeedChange,
        isConfirmingTrade = false,
        isApproved,
    }: ExchangePreviewViewProps) => {
        const { translate } = useTranslate();

        const kycPolicy = useSelector((state: TradingRootState) =>
            selectTradingProviderKycPolicy(state, quote?.exchange, 'exchange'),
        );

        const isTxnError = !!txnErrorString;
        const hasEIP712SignData = hasEip712SignData(quote);

        const isExchangeInfoVisible = !hasEIP712SignData && !quote?.error;
        const isErrorBannerVisible = isTxnError && !isExchangeInfoVisible;

        return (
            <VStack spacing="sp16">
                <LastErrorMessage tradingType="exchange" />
                {!!isApproved && (
                    <BannerInline
                        intent="brand"
                        title={
                            <Translation id="moduleTrading.tradingExchangePreviewScreen.approvalSuccessAlert" />
                        }
                    />
                )}
                {isErrorBannerVisible && (
                    <AnimatedView layout={LinearTransition} entering={FadeIn} exiting={FadeOut}>
                        <BannerInline intent="critical" title={txnErrorString} />
                    </AnimatedView>
                )}
                <AnimatedVStack layout={LinearTransition} spacing="sp16">
                    <ExchangeFromAccountTradePreviewCard quote={quote} />
                    <ExchangeToAccountTradePreviewCard quote={quote} />
                    {hasEIP712SignData && (
                        <ExchangeEIP712Info exchange={quote?.exchange}>
                            <BridgeSpeedPicker
                                onBridgeSpeedChange={onBridgeSpeedChange}
                                isLoading={isConfirmingTrade}
                            />
                            <ExchangeSlippagePicker
                                quote={quote}
                                onSlippageConfirmed={onSlippageConfirmed}
                                isLoading={isConfirmingTrade}
                            />
                        </ExchangeEIP712Info>
                    )}
                    {isExchangeInfoVisible && (
                        <ExchangeInfo quote={quote}>
                            <BridgeSpeedPicker
                                onBridgeSpeedChange={onBridgeSpeedChange}
                                isLoading={isConfirmingTrade}
                            />
                            <ExchangeSlippagePicker
                                quote={quote}
                                onSlippageConfirmed={onSlippageConfirmed}
                                isLoading={isConfirmingTrade}
                            />
                        </ExchangeInfo>
                    )}

                    {!isTxnError && (
                        <ExchangePreviewIssueBanner
                            onSignTransactionNavigation={onSignTransactionNavigation}
                        />
                    )}

                    {hasKycPolicyWarning(kycPolicy) && (
                        <BannerInline
                            iconName="identificationCard"
                            title={<KycPolicyWarning kycPolicyType={kycPolicy} />}
                            accessibilityHint={translate('generic.warning')}
                        />
                    )}
                </AnimatedVStack>
            </VStack>
        );
    },
);
