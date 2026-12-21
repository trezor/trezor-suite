import { useSelector } from 'react-redux';

import { selectLanguage } from '@suite/settings';
import {
    selectBuyFormAmountError,
    selectBuyFormAmountInCrypto,
    selectBuyFormCryptoAmount,
    selectBuyFormFiatAmount,
} from '@suite-common/trading';

import { AmountInput } from '../../../components/AmountInput/AmountInput';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyQuotes } from '../hooks/useBuyQuotes';

type BuyAmountFieldProps = {
    side: 'fiat' | 'crypto';
    'data-testid': string;
};

export const BuyAmountField = ({ side, 'data-testid': dataTestId }: BuyAmountFieldProps) => {
    const isCrypto = side === 'crypto';
    const locale = useSelector(selectLanguage);
    const value = useSelector(isCrypto ? selectBuyFormCryptoAmount : selectBuyFormFiatAmount);
    const amountInCrypto = useSelector(selectBuyFormAmountInCrypto);
    const amountError = useSelector(selectBuyFormAmountError);
    const { isLoading } = useBuyQuotes();
    const { changeAmount } = useBuyFormActions();

    const isActive = amountInCrypto === isCrypto;

    return (
        <AmountInput
            value={value}
            onChange={amount => changeAmount({ amount, amountInput: side })}
            locale={locale}
            hasError={isActive && !!amountError}
            isLoading={!isActive && isLoading}
            data-testid={dataTestId}
        />
    );
};
