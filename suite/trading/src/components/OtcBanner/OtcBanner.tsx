import { useSelector } from 'react-redux';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation, type TranslationKey } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { selectLanguage } from '@suite/settings';
import { type TradingCountryCode, isOtcAvailable, useFetchOtc } from '@suite-common/trading';
import { Banner, Column, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';
import { localizeNumber } from '@trezor/utils';

const DISPLAYED_FIAT_CURRENCY = 'eur';

type OtcBannerProps = {
    description: TranslationKey;
    buttonLabel: TranslationKey;
    fiatAmount: string;
    fiatCurrency: string;
    country: TradingCountryCode;
    networkSymbol: NetworkSymbol | undefined;
    contractAddress: string | undefined;
};

export const OtcBanner = ({
    description,
    buttonLabel,
    fiatAmount,
    fiatCurrency,
    country,
    networkSymbol,
    contractAddress,
}: OtcBannerProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const { data: otcData, isSuccess } = useFetchOtc();
    const locale = useSelector(selectLanguage);

    if (
        !isSuccess ||
        !isOtcAvailable({
            otcData,
            country,
            fiatAmount,
            fiatCurrency,
        })
    ) {
        return null;
    }

    const displayedFiatLimit = otcData?.minFiatLimits[DISPLAYED_FIAT_CURRENCY];

    if (!displayedFiatLimit) {
        return null;
    }

    const handleConciergeClick = () => {
        dispatch(gotoThunk({ routeName: 'wallet-trading-concierge' }));

        analytics.report({
            type: events.tradeNavigateEvent.name,
            payload: {
                action: 'navigate',
                type: 'concierge',
                from: 'otc-banner',
                networkSymbol,
                contractAddress,
            },
        });
    };

    return (
        <Banner
            intent="info"
            description={
                <Column gap={16}>
                    <Text margin={{ bottom: 4 }}>
                        <Translation
                            id={description}
                            values={{
                                minimumFiat: localizeNumber(displayedFiatLimit, locale),
                                fiatSymbol: DISPLAYED_FIAT_CURRENCY.toUpperCase(),
                            }}
                        />
                    </Text>
                    <Banner.Button intent="info" onClick={handleConciergeClick}>
                        <Translation id={buttonLabel} />
                    </Banner.Button>
                </Column>
            }
        />
    );
};
