import { useSelector } from 'react-redux';

import {
    selectBuyFormAmountError,
    selectBuyFormAmountInCrypto,
    selectBuyFormCryptoId,
    selectBuyFormFiatCurrency,
    selectBuyFormIsAmountInSats,
    selectBuyFormNetworkSymbol,
} from '@suite-common/trading';

import { FieldErrorBadge } from '../../../components/FieldErrorBadge/FieldErrorBadge';
import { useAmountErrorMessage } from '../../../hooks/useAmountErrorMessage';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormQuoteState } from '../hooks/useBuyFormQuoteState';
import { selectBuyFormCanFillAmountLimit } from '../state/buyFormAmountLimitSelectors';

type BuyFieldErrorProps = {
    side: 'fiat' | 'crypto';
    'data-testid'?: string;
};

export const BuyFieldError = ({ side, 'data-testid': dataTestId }: BuyFieldErrorProps) => {
    const amountError = useSelector(selectBuyFormAmountError);
    const fiatCurrency = useSelector(selectBuyFormFiatCurrency);
    const cryptoId = useSelector(selectBuyFormCryptoId);
    const networkSymbol = useSelector(selectBuyFormNetworkSymbol);
    const isAmountInSats = useSelector(selectBuyFormIsAmountInSats);
    const amountInCrypto = useSelector(selectBuyFormAmountInCrypto);
    const { isLoading: isQuotesLoading } = useBuyFormQuoteState();
    const canFillAmountLimit = useSelector(selectBuyFormCanFillAmountLimit);
    const amountErrorMessage = useAmountErrorMessage({
        amountError,
        fiatCurrency,
        cryptoId,
        networkSymbol,
        isAmountInSats,
    });
    const { fillAmountLimit } = useBuyFormActions();

    const isActive = amountInCrypto === (side === 'crypto');
    const isVisible = isActive && !isQuotesLoading;

    return (
        <FieldErrorBadge
            errorMessage={isVisible ? amountErrorMessage : undefined}
            onClick={canFillAmountLimit ? fillAmountLimit : undefined}
            data-testid={dataTestId}
        />
    );
};
