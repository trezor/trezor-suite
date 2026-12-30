import { useSelector } from 'react-redux';

import { events } from '@suite-common/analytics';
import { selectBaseCurrency, selectIsBaseCurrencyInSats } from '@suite-common/wallet-core';
import { type StakeType } from '@suite-common/wallet-types';
import { getDecimalsForBaseCurrency } from '@suite-common/wallet-utils';
import { injectNativeAnalytics } from '@suite-native/analytics';
import { HStack, Switch, Text } from '@suite-native/atoms';
import { useCryptoFiatConverters } from '@suite-native/formatters';
import { useFormContext } from '@suite-native/forms';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { type EarnFormValues } from '../../utils/earn/earnFormSchema';

export type EarnMaxButtonVariant = Extract<StakeType, 'stake' | 'unstake'>;

type EarnMaxButtonProps = {
    symbol: NetworkSymbol;
    maxAmount: string;
    isChecked: boolean;
    onChange: (value: boolean) => void;
    variant?: EarnMaxButtonVariant;
};

export const EarnMaxButton = ({
    symbol,
    maxAmount,
    isChecked,
    onChange,
    variant = 'stake',
}: EarnMaxButtonProps) => {
    const { setValue } = useFormContext<EarnFormValues>();
    const { analytics } = useServices(injectNativeAnalytics);

    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const isBaseCurrencyInSats = useSelector(selectIsBaseCurrencyInSats);
    const converters = useCryptoFiatConverters({ symbol });

    const baseCurrencyDecimals = getDecimalsForBaseCurrency({
        code: baseCurrencyCode,
        isInSats: isBaseCurrencyInSats,
    });

    const setMaxAmount = () => {
        setValue('amount', maxAmount, { shouldValidate: true });

        const fiatValue = converters?.convertCryptoToFiat?.(new BigNumber(maxAmount));
        if (fiatValue) {
            setValue('fiat', fiatValue.toFixed(baseCurrencyDecimals));
        }
    };

    const handleChange = (value: boolean) => {
        onChange(value);

        if (!value) {
            setValue('amount', '', { shouldValidate: false });
            setValue('fiat', '', { shouldValidate: false });

            return;
        }

        if (variant === 'stake') {
            analytics.report({
                type: events.appFormPercentButtonsEvent.name,
                payload: { type: 'staking', value: 'max' },
            });
        }

        setMaxAmount();
    };

    return (
        <HStack alignItems="center" spacing="sp8">
            <Text variant="body-sm">
                {variant === 'unstake' ? (
                    <Translation id="earn.stakingFormScreen.unstakeMaxButton" />
                ) : (
                    <Translation id="earn.stakingFormScreen.stakeMaxButton" />
                )}
            </Text>
            <Switch isChecked={isChecked} onChange={handleChange} />
        </HStack>
    );
};
