import { useSelector } from 'react-redux';

import { useTheme } from 'styled-components';

import { selectLanguage } from '@suite/settings';
import { getFormattedCurrencySymbol } from '@suite-common/formatters';
import { AMOUNT_MAX_LENGTH } from '@suite-common/wallet-core';
import { Row, Skeleton, Text } from '@trezor/components';
import { NumberInputBase, type NumberInputBaseProps } from '@trezor/product-components';

const BASE_CURRENCY_SKELETON_WIDTH = 60;

type BaseCurrencyAmountInputProps = Pick<
    NumberInputBaseProps,
    'value' | 'onChange' | 'hasError' | 'isDisabled'
> & {
    currency: string;
    isSatsValue: boolean;
    isLoading?: boolean;
};

export const BaseCurrencyAmountInput = ({
    value,
    onChange,
    hasError = false,
    isDisabled,
    currency,
    isSatsValue,
    isLoading = false,
}: BaseCurrencyAmountInputProps) => {
    const theme = useTheme();
    const locale = useSelector(selectLanguage);

    if (isLoading) {
        return <Skeleton animate width={BASE_CURRENCY_SKELETON_WIDTH} />;
    }

    return (
        <Row
            gap={2}
            flex="1"
            minWidth={0}
            alignItems="center"
            data-testid="@trading/form/base-currency-zone"
        >
            <Text
                typographyStyle="body-sm"
                intent={hasError ? 'critical' : 'neutral'}
                priority={hasError || value ? 'primary' : 'secondary'}
                data-testid="@trading/form/base-currency-label"
            >
                {getFormattedCurrencySymbol({ locale, currency, isSatsValue })}
            </Text>
            <NumberInputBase
                isClean
                placeholderColor="contentSecondary"
                size="small"
                flex="1"
                value={value}
                onChange={onChange}
                locale={locale}
                placeholder="0"
                style={{
                    fontFeatureSettings: 'normal',
                    color: hasError ? theme.contentCritical : undefined,
                }}
                isDisabled={isDisabled}
                maxLength={AMOUNT_MAX_LENGTH}
                data-testid="@trading/form/base-currency-input"
            />
        </Row>
    );
};
