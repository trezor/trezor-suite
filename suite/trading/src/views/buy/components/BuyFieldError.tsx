import { useTranslation } from '@suite/intl';
import {
    selectBuyFormAmountError,
    selectBuyFormAmountInCrypto,
    selectBuyFormIsFetchingQuotes,
} from '@suite-common/trading';

import { FieldErrorBadge } from '../../../components/FieldErrorBadge/FieldErrorBadge';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormSelector } from '../hooks/useBuyFormSelector';
import { selectBuyFormCanFillAmountLimit } from '../state/buyFormAmountLimitSelectors';

type BuyFieldErrorProps = {
    side: 'fiat' | 'crypto';
    'data-testid'?: string;
};

export const BuyFieldError = ({ side, 'data-testid': dataTestId }: BuyFieldErrorProps) => {
    const { translationString } = useTranslation();
    const amountError = useBuyFormSelector(selectBuyFormAmountError);
    const amountInCrypto = useBuyFormSelector(selectBuyFormAmountInCrypto);
    const isFetchingQuotes = useBuyFormSelector(selectBuyFormIsFetchingQuotes);
    const canFillAmountLimit = useBuyFormSelector(selectBuyFormCanFillAmountLimit);
    const { fillAmountLimit } = useBuyFormActions();

    const isActive = amountInCrypto === (side === 'crypto');
    const isVisible = isActive && !isFetchingQuotes && !!amountError;

    return (
        <FieldErrorBadge
            errorMessage={
                isVisible ? translationString(amountError.key, amountError.values) : undefined
            }
            onClick={canFillAmountLimit ? fillAmountLimit : undefined}
            data-testid={dataTestId}
        />
    );
};
