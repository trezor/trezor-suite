import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import {
    type TradingRootState,
    selectTradingLastErrorMessageByTradeType,
    selectTradingProviderKycPolicy,
} from '@suite-common/trading';
import { BannerInline, VStack } from '@suite-native/atoms';
import { useTranslate } from '@suite-native/intl';
import { KycPolicyWarning, hasKycPolicyWarning } from '@suite-native/trading-provider-utils';

import { useExchangeIssue } from '../../../hooks/exchange/useExchangeIssue';
import { GeneralAlert } from '../../general/GeneralAlert';
import { ExchangePreviewIssueBanner } from '../ExchangePreview/ExchangePreviewIssueBanner';

export type ExchangeFlowSwapStepBannersProps = {
    exchange: string | undefined;
    txnErrorString: ReactNode | null;
    isErrorBannerVisible: boolean;
    onSignTransactionNavigation: () => void;
};

export const ExchangeFlowSwapStepBanners = ({
    exchange,
    txnErrorString,
    isErrorBannerVisible,
    onSignTransactionNavigation,
}: ExchangeFlowSwapStepBannersProps) => {
    const { translate } = useTranslate();
    const lastErrorMessage = useSelector((state: TradingRootState) =>
        selectTradingLastErrorMessageByTradeType(state, 'exchange'),
    );
    const kycPolicy = useSelector((state: TradingRootState) =>
        selectTradingProviderKycPolicy(state, exchange, 'exchange'),
    );
    const { issue } = useExchangeIssue();

    const isIssueBannerVisible = !txnErrorString && !!issue;
    const isKycPolicyWarningVisible = hasKycPolicyWarning(kycPolicy);

    if (
        !lastErrorMessage &&
        !isErrorBannerVisible &&
        !isIssueBannerVisible &&
        !isKycPolicyWarningVisible
    ) {
        return null;
    }

    return (
        <VStack
            spacing="sp16"
            paddingHorizontal="sp16"
            paddingBottom="sp16"
            testID="@exchange-flow/swap/banners"
        >
            <GeneralAlert text={lastErrorMessage} />
            {isErrorBannerVisible && !!txnErrorString && (
                <BannerInline intent="critical" title={txnErrorString} />
            )}
            {isIssueBannerVisible && (
                <ExchangePreviewIssueBanner
                    onSignTransactionNavigation={onSignTransactionNavigation}
                />
            )}
            {isKycPolicyWarningVisible && (
                <BannerInline
                    iconName="identificationCard"
                    title={<KycPolicyWarning kycPolicyType={kycPolicy} />}
                    accessibilityHint={translate('generic.warning')}
                />
            )}
        </VStack>
    );
};
