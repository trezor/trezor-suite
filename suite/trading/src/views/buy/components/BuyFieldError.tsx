import { useTranslation } from '@suite/intl';

import { FieldErrorBadge } from '../../../components/FieldErrorBadge/FieldErrorBadge';
import { useBuyFormValue } from '../hooks/useBuyFormValue';
import {
    selectBuyFormAmountError,
    selectBuyFormAmountInCrypto,
    selectBuyFormIsFetchingQuotes,
} from '../state/buyFormSelectors';

type BuyFieldErrorProps = {
    side: 'fiat' | 'crypto';
    'data-testid'?: string;
};

export const BuyFieldError = ({ side, 'data-testid': dataTestId }: BuyFieldErrorProps) => {
    const { translationString } = useTranslation();
    const amountError = useBuyFormValue(selectBuyFormAmountError);
    const amountInCrypto = useBuyFormValue(selectBuyFormAmountInCrypto);
    const isFetchingQuotes = useBuyFormValue(selectBuyFormIsFetchingQuotes);

    const isActive = amountInCrypto === (side === 'crypto');
    const isVisible = isActive && !isFetchingQuotes && !!amountError;

    return (
        <FieldErrorBadge
            errorMessage={
                isVisible ? translationString(amountError.key, amountError.values) : undefined
            }
            data-testid={dataTestId}
        />
    );
};
