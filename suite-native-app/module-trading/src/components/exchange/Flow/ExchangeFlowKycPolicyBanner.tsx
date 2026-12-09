import { useSelector } from 'react-redux';

import { type TradingRootState, selectTradingProviderKycPolicy } from '@suite-common/trading';
import { BannerInline } from '@suite-native/atoms';
import { useTranslate } from '@suite-native/intl';
import { KycPolicyWarning, hasKycPolicyWarning } from '@suite-native/trading-provider-utils';

export type ExchangeFlowKycPolicyBannerProps = {
    exchange: string | undefined;
};

export const ExchangeFlowKycPolicyBanner = ({ exchange }: ExchangeFlowKycPolicyBannerProps) => {
    const { translate } = useTranslate();
    const kycPolicy = useSelector((state: TradingRootState) =>
        selectTradingProviderKycPolicy(state, exchange, 'exchange'),
    );

    if (!hasKycPolicyWarning(kycPolicy)) {
        return null;
    }

    return (
        <BannerInline
            iconName="identificationCard"
            title={<KycPolicyWarning kycPolicyType={kycPolicy} />}
            accessibilityHint={translate('generic.warning')}
        />
    );
};
