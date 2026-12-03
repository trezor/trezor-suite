import { useEffect, useMemo, useState } from 'react';

import { Translation } from '@suite/intl';
import { TradingFormSelectRow } from '@suite/trading';
import {
    type OtcProviderType,
    type TradingCountryCode,
    getOtcProvidersByCountry,
    useFetchOtc,
} from '@suite-common/trading';
import { Banner, CardList, Column, Modal, Skeleton, Text } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';

type TradingConciergeProviderInputProps = {
    provider: OtcProviderType | null;
    country: TradingCountryCode;
    onProviderSelect: (provider: OtcProviderType | null) => void;
    isLoading?: boolean;
};

export const TradingConciergeProviderInput = ({
    provider,
    country,
    onProviderSelect,
    isLoading,
}: TradingConciergeProviderInputProps) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const { data: otcData, isSuccess } = useFetchOtc();

    const providers = useMemo(
        () => (isSuccess ? getOtcProvidersByCountry(otcData, country) : []),
        [isSuccess, otcData, country],
    );

    useEffect(() => {
        if (providers?.length) {
            const hasSelectedProvider = providers.some(pvd => pvd.name === provider?.name);
            if (!hasSelectedProvider) {
                const firstProvider = providers[0];
                if (firstProvider) {
                    onProviderSelect(firstProvider);
                }
            }
        }

        setIsModalOpen(false);
    }, [providers, provider, onProviderSelect]);

    if (!provider && !isLoading) {
        return (
            <Column padding={16} hasDivider>
                <Banner
                    intent="warning"
                    icon={WarningIcon}
                    title={<Translation id="TR_TRADING_NO_PROVIDERS_AVAILABLE" />}
                />
            </Column>
        );
    }

    const handleProviderSelect = (provider: OtcProviderType) => {
        onProviderSelect(provider);
        setIsModalOpen(false);
    };

    return (
        <>
            <TradingFormSelectRow
                label={<Translation id="TR_TRADING_PROVIDER" />}
                onClick={() => setIsModalOpen(true)}
                isDisabled={isLoading}
                data-testid="@trading/concierge/provider-select"
            >
                {isLoading ? <Skeleton animate /> : provider?.name}
            </TradingFormSelectRow>
            {isModalOpen && (
                <Modal
                    onCancel={() => setIsModalOpen(false)}
                    width={400}
                    heading={<Translation id="TR_TRADING_PROVIDERS" />}
                >
                    <CardList>
                        {providers?.map(providerOption => (
                            <CardList.Item
                                key={providerOption.name}
                                onClick={() => handleProviderSelect(providerOption)}
                            >
                                <Text>{providerOption.name}</Text>
                            </CardList.Item>
                        ))}
                    </CardList>
                </Modal>
            )}
        </>
    );
};
