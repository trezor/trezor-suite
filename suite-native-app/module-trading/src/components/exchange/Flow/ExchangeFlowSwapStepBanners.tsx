import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import {
    type TradingRootState,
    selectTradingLastErrorMessageByTradeType,
} from '@suite-common/trading';
import { BannerInline, VStack } from '@suite-native/atoms';

import { useExchangeIssue } from '../../../hooks/exchange/useExchangeIssue';
import { GeneralAlert } from '../../general/GeneralAlert';
import { ExchangePreviewIssueBanner } from '../ExchangePreview/ExchangePreviewIssueBanner';

export type ExchangeFlowSwapStepBannersProps = {
    txnErrorString: ReactNode | null;
    isErrorBannerVisible: boolean;
    onSignTransactionNavigation: () => void;
};

export const ExchangeFlowSwapStepBanners = ({
    txnErrorString,
    isErrorBannerVisible,
    onSignTransactionNavigation,
}: ExchangeFlowSwapStepBannersProps) => {
    const lastErrorMessage = useSelector((state: TradingRootState) =>
        selectTradingLastErrorMessageByTradeType(state, 'exchange'),
    );
    const { issue } = useExchangeIssue();

    const isIssueBannerVisible = !txnErrorString && !!issue;

    if (!lastErrorMessage && !isErrorBannerVisible && !isIssueBannerVisible) {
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
        </VStack>
    );
};
