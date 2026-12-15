import { useSelector } from 'react-redux';

import { useTranslation } from '@suite/intl';
import {
    selectBuyFormAmountError,
    selectBuyFormAmountInCrypto,
    selectBuyFormIsFetchingQuotes,
} from '@suite-common/trading';

import { FieldErrorBadge } from '../../../components/FieldErrorBadge/FieldErrorBadge';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { selectBuyFormCanFillAmountLimit } from '../state/buyFormAmountLimitSelectors';

type BuyFieldErrorProps = {
    side: 'fiat' | 'crypto';
    'data-testid'?: string;
};

export const BuyFieldError = ({ side, 'data-testid': dataTestId }: BuyFieldErrorProps) => {
    const { translationString } = useTranslation();
    const amountError = useSelector(selectBuyFormAmountError);
    const amountInCrypto = useSelector(selectBuyFormAmountInCrypto);
    const isFetchingQuotes = useSelector(selectBuyFormIsFetchingQuotes);
    const canFillAmountLimit = useSelector(selectBuyFormCanFillAmountLimit);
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
