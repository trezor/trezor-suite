import { useTranslation } from '@suite/intl';
import {
    selectBuyFormAmountError,
    selectBuyFormAmountInCrypto,
    selectBuyFormIsFetchingQuotes,
} from '@suite-common/trading';

import { FieldErrorBadge } from '../../../components/FieldErrorBadge/FieldErrorBadge';
import { useBuyFormSelector } from '../hooks/useBuyFormSelector';

type BuyFieldErrorProps = {
    side: 'fiat' | 'crypto';
    'data-testid'?: string;
};

export const BuyFieldError = ({ side, 'data-testid': dataTestId }: BuyFieldErrorProps) => {
    const { translationString } = useTranslation();
    const amountError = useBuyFormSelector(selectBuyFormAmountError);
    const amountInCrypto = useBuyFormSelector(selectBuyFormAmountInCrypto);
    const isFetchingQuotes = useBuyFormSelector(selectBuyFormIsFetchingQuotes);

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
