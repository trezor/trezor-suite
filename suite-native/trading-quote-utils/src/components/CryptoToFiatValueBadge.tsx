import type { CryptoId } from 'invity-api';

import { useFormatters } from '@suite-common/formatters';
import { Box, Text, type TextProps } from '@suite-native/atoms';

import { useTradingFiatValues } from '../hooks/useTradingFiatValues';

export type CryptoToFiatValueBadgeProps = {
    amount: string | undefined;
    cryptoId: CryptoId | undefined;
} & TextProps;

export const CryptoToFiatValueBadge = ({
    amount,
    cryptoId,
    ...textProps
}: CryptoToFiatValueBadgeProps) => {
    const fiatValue = useTradingFiatValues(amount, cryptoId)?.fiatValue;
    const { BaseCurrencyAmountFormatter } = useFormatters();

    if (!fiatValue) {
        return <Box />;
    }

    return (
        <Text variant="body-sm" {...textProps}>
            <BaseCurrencyAmountFormatter value={fiatValue} />
        </Text>
    );
};
