import { useSelector } from 'react-redux';

import { useTheme } from 'styled-components';

import { selectLanguage } from '@suite/settings';
import { AMOUNT_MAX_LENGTH } from '@suite-common/wallet-core';
import { Skeleton } from '@trezor/components';
import { NumberInputBase, type NumberInputBaseProps } from '@trezor/product-components';

import { AMOUNT_INPUT_HEIGHT, getAmountInputStyle } from './amountInputStyle';

const AMOUNT_PLACEHOLDER = '0.0';
const AMOUNT_SKELETON_WIDTH = 120;

type AmountInputProps = Pick<
    NumberInputBaseProps,
    'value' | 'onChange' | 'hasError' | 'data-testid'
> & {
    isLoading?: boolean;
};

export const AmountInput = ({
    value,
    onChange,
    hasError,
    isLoading = false,
    'data-testid': dataTestId,
}: AmountInputProps) => {
    const theme = useTheme();
    const locale = useSelector(selectLanguage);

    return (
        <NumberInputBase
            isClean
            placeholderColor="contentSecondary"
            flex="1"
            value={value}
            onChange={onChange}
            locale={locale}
            placeholder={AMOUNT_PLACEHOLDER}
            style={displayValue => ({
                ...getAmountInputStyle(displayValue),
                color: hasError ? theme.contentCritical : undefined,
                visibility: isLoading ? 'hidden' : undefined,
            })}
            leftContent={
                isLoading ? (
                    <Skeleton animate width={AMOUNT_SKELETON_WIDTH} height={AMOUNT_INPUT_HEIGHT} />
                ) : undefined
            }
            hasError={hasError}
            isDisabled={isLoading}
            maxLength={AMOUNT_MAX_LENGTH}
            data-testid={dataTestId}
        />
    );
};
