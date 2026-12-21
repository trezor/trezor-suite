import { useSelector } from 'react-redux';

import { selectLanguage } from '@suite/settings';
import {
    type BuyFormSelectorState,
    selectBuyFormAmountError,
    selectBuyFormAmountInCrypto,
    selectBuyFormCryptoAmount,
    selectBuyFormFiatAmount,
    selectBuyFormIsAmountQuoted,
} from '@suite-common/trading';

import { AmountInput } from '../../../components/AmountInput/AmountInput';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormQuoteState } from '../hooks/useBuyFormQuoteState';

type BuyAmountFieldProps = {
    side: 'fiat' | 'crypto';
    'data-testid': string;
};

export const BuyAmountField = ({ side, 'data-testid': dataTestId }: BuyAmountFieldProps) => {
    const isCrypto = side === 'crypto';
    const locale = useSelector(selectLanguage);
    const { quote, isLoading: isQuotesLoading } = useBuyFormQuoteState();
    const value = useSelector((state: BuyFormSelectorState) =>
        isCrypto ? selectBuyFormCryptoAmount(state, quote) : selectBuyFormFiatAmount(state, quote),
    );
    const amountInCrypto = useSelector(selectBuyFormAmountInCrypto);
    const amountError = useSelector(selectBuyFormAmountError);
    const isAmountQuoted = useSelector((state: BuyFormSelectorState) =>
        selectBuyFormIsAmountQuoted(state, side),
    );
    const { changeAmount } = useBuyFormActions();

    const isActive = amountInCrypto === isCrypto;

    return (
        <AmountInput
            value={value}
            onChange={amount => changeAmount({ amount, amountInput: side })}
            locale={locale}
            hasError={isActive && !!amountError}
            isLoading={isQuotesLoading && isAmountQuoted}
            data-testid={dataTestId}
        />
    );
};
