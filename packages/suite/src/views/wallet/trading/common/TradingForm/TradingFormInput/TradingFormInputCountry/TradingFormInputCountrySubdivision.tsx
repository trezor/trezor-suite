import { useMemo, useState } from 'react';
import { useWatch } from 'react-hook-form';

import { Translation } from '@suite/intl';
import {
    TRADING_FORM_COUNTRY_SUBDIVISION_SELECT,
    type TradingCountryOption,
} from '@suite-common/trading';
import { GhostContainer, Icon, Row, Text } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';

import { CountrySubdivisionSelectModal } from './CountrySubdivisionSelectModal';

interface TradingFormInputCountrySubdivisionProps {
    country: TradingCountryOption;
}

export const TradingFormInputCountrySubdivision = ({
    country,
}: TradingFormInputCountrySubdivisionProps) => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    const subdivisionValue = useWatch({ name: TRADING_FORM_COUNTRY_SUBDIVISION_SELECT });

    const subdivisionLabel = useMemo(
        () =>
            subdivisionValue?.label ?? (
                <Translation id="TR_TRADING_COUNTRY_SUBDIVISION_NOT_SELECTED" />
            ),
        [subdivisionValue],
    );

    return (
        <>
            <GhostContainer
                onClick={() => setIsModalOpen(true)}
                borderRadius={0}
                data-testid="@trading/form/country-subdivision-select"
            >
                <Row justifyContent="space-between" padding={{ vertical: 20, horizontal: 16 }}>
                    <Text
                        typographyStyle="body-sm"
                        align="start"
                        intent="neutral"
                        priority="secondary"
                    >
                        <Translation id="TR_TRADING_COUNTRY_SUBDIVISION" />
                    </Text>
                    <Row gap={16}>
                        <Text
                            typographyStyle="body-sm"
                            data-testid="@trading/form/country-subdivision-select/value"
                            intent="neutral"
                            priority="secondary"
                        >
                            {subdivisionLabel}
                        </Text>
                        <Icon as={CaretRightIcon} size={16} intent="neutral" priority="secondary" />
                    </Row>
                </Row>
            </GhostContainer>
            {isModalOpen && (
                <CountrySubdivisionSelectModal
                    onClose={() => setIsModalOpen(false)}
                    country={country}
                />
            )}
        </>
    );
};
