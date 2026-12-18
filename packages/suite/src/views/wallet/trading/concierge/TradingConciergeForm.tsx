import { useEffect, useState } from 'react';

import { Translation } from '@suite/intl';
import { TradingCountrySelect } from '@suite/trading';
import { isCountryCode } from '@suite-common/geolocation';
import {
    type OtcProviderType,
    type TradingCountryCode,
    getDefaultCountry,
    useFetchOtc,
} from '@suite-common/trading';
import { Button, Card, Column } from '@trezor/components';

import { TradingConciergeProviderInput } from './TradingConciergeProviderInput';

export const TradingConciergeForm = () => {
    const { data: otcData, isLoading } = useFetchOtc();
    const [country, setCountry] = useState<TradingCountryCode>(getDefaultCountry().value);
    const [provider, setProvider] = useState<OtcProviderType | null>(null);

    const handleCountryChange = (newCountry: TradingCountryCode) => {
        setCountry(newCountry);
        setProvider(null);
    };

    useEffect(() => {
        if (otcData?.country && isCountryCode(otcData.country)) {
            setCountry(otcData.country);
        }
    }, [otcData]);

    return (
        <>
            <Card paddingType="none">
                <Column hasDivider>
                    <TradingCountrySelect
                        label="TR_TRADING_COUNTRY"
                        value={country}
                        onChange={handleCountryChange}
                        isLoading={isLoading}
                    />
                    <TradingConciergeProviderInput
                        provider={provider}
                        country={country}
                        onProviderSelect={setProvider}
                        isLoading={isLoading}
                    />
                </Column>
            </Card>
            <Button width="100%" isDisabled={!provider} href={provider?.url} size="large">
                <Translation id="TR_CONTINUE" />
            </Button>
        </>
    );
};
