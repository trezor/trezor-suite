import { useSelector } from 'react-redux';

import { useTranslation } from '@suite/intl';
import { selectLanguage } from '@suite/settings';
import {
    getTradingAmountErrorValues,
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
    const locale = useSelector(selectLanguage);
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
                isVisible
                    ? translationString(
                          amountError.key,
                          getTradingAmountErrorValues(amountError, locale),
                      )
                    : undefined
            }
            onClick={canFillAmountLimit ? fillAmountLimit : undefined}
            data-testid={dataTestId}
        />
    );
};
