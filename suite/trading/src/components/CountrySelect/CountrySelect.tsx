import { useState } from 'react';

import { Translation, type TranslationKey } from '@suite/intl';
import { getCountryFlag } from '@suite-common/flags';
import { type TradingCountryCode, getDefaultCountry } from '@suite-common/trading';
import { Flag, Row, Skeleton } from '@trezor/components';

import { CountrySelectModal } from './CountrySelectModal';
import { useGetCountryName } from '../../hooks/useGetCountryName';
import { FormSelectRow } from '../FormSelectRow/FormSelectRow';

export type CountrySelectValue = TradingCountryCode;

type CountrySelectProps = {
    value: CountrySelectValue;
    onChange: (country: CountrySelectValue) => void;
    label: TranslationKey;
    isLoading?: boolean;
};

export const CountrySelect = ({
    value,
    onChange,
    label,
    isLoading = false,
}: CountrySelectProps) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const getCountryName = useGetCountryName();

    const countryOption = getDefaultCountry(value);
    const countryFlag = getCountryFlag(countryOption.value);

    return (
        <>
            <FormSelectRow
                label={<Translation id={label} />}
                onClick={() => setIsModalOpen(true)}
                isDisabled={isLoading}
                data-testid="@trading/form/country-select"
            >
                {isLoading ? (
                    <Skeleton animate />
                ) : (
                    <Row gap={8} alignItems="center">
                        {!!countryFlag && <Flag country={countryFlag} size={20} />}
                        {getCountryName(countryOption)}
                    </Row>
                )}
            </FormSelectRow>
            {isModalOpen && (
                <CountrySelectModal
                    onCountrySelect={onChange}
                    onClose={() => setIsModalOpen(false)}
                    heading={label}
                />
            )}
        </>
    );
};
